import { createHmac } from "node:crypto";
import type { IndexableProduct, SearchParams, SearchResponse } from "./types";

function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing env var: ${name}`);
  }

  return value;
}

function queryFilter(params: SearchParams): string {
  const filters: string[] = [];

  if (params.status) filters.push(`status:${params.status}`);
  if (params.currency) filters.push(`currency:${params.currency}`);
  if (typeof params.minPriceCents === "number") filters.push(`minPriceCents >= ${params.minPriceCents}`);
  if (typeof params.maxPriceCents === "number") filters.push(`maxPriceCents <= ${params.maxPriceCents}`);

  return filters.join(" AND ");
}

function algoliaHost(appId: string) {
  return `https://${appId}.algolia.net`;
}

function dsnHost(appId: string) {
  return `https://${appId}-dsn.algolia.net`;
}

function getSortReplicaName(indexName: string, sort: SearchParams["sort"]): string {
  if (sort === "price_asc") return `${indexName}_price_asc`;
  if (sort === "price_desc") return `${indexName}_price_desc`;
  if (sort === "newest") return `${indexName}_newest`;
  return indexName;
}

async function algoliaRequest<T>(
  method: "GET" | "POST" | "PUT",
  url: string,
  appId: string,
  apiKey: string,
  body?: unknown
): Promise<T> {
  const response = await fetch(url, {
    method,
    headers: {
      "Content-Type": "application/json",
      "X-Algolia-Application-Id": appId,
      "X-Algolia-API-Key": apiKey
    },
    body: body ? JSON.stringify(body) : undefined
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Algolia request failed (${response.status}): ${text}`);
  }

  return (await response.json()) as T;
}

export function isAlgoliaConfigured() {
  return Boolean(
    process.env.ALGOLIA_APP_ID &&
      process.env.ALGOLIA_ADMIN_API_KEY &&
      process.env.ALGOLIA_SEARCH_API_KEY &&
      process.env.ALGOLIA_INDEX_NAME
  );
}

export async function upsertIndexObjects(objects: IndexableProduct[]) {
  if (!isAlgoliaConfigured() || objects.length === 0) return;

  const appId = requiredEnv("ALGOLIA_APP_ID");
  const adminKey = requiredEnv("ALGOLIA_ADMIN_API_KEY");
  const indexName = requiredEnv("ALGOLIA_INDEX_NAME");

  const actions = objects.map((body) => ({ action: "upsertObject", body }));

  await algoliaRequest<{ taskID: number }>(
    "POST",
    `${algoliaHost(appId)}/1/indexes/${encodeURIComponent(indexName)}/batch`,
    appId,
    adminKey,
    { requests: actions }
  );
}

export async function queryAlgolia(params: SearchParams): Promise<SearchResponse> {
  const appId = requiredEnv("ALGOLIA_APP_ID");
  const searchKey = requiredEnv("ALGOLIA_SEARCH_API_KEY");
  const indexName = requiredEnv("ALGOLIA_INDEX_NAME");

  const indexToSearch = getSortReplicaName(indexName, params.sort);

  const payload = {
    query: params.q ?? "",
    page: params.page,
    hitsPerPage: params.pageSize,
    facets: ["status", "currency"],
    filters: queryFilter(params)
  };

  const result = await algoliaRequest<{
    hits: IndexableProduct[];
    page: number;
    nbPages: number;
    nbHits: number;
    facets?: {
      status?: Record<string, number>;
      currency?: Record<string, number>;
    };
  }>(
    "POST",
    `${dsnHost(appId)}/1/indexes/${encodeURIComponent(indexToSearch)}/query`,
    appId,
    searchKey,
    payload
  );

  return {
    hits: result.hits,
    page: result.page,
    pageSize: params.pageSize,
    totalHits: result.nbHits,
    totalPages: result.nbPages,
    facets: {
      status: result.facets?.status ?? {},
      currency: result.facets?.currency ?? {}
    },
    source: "algolia"
  };
}

export function generateScopedSearchKey(userToken: string) {
  const rawSearchKey = requiredEnv("ALGOLIA_SEARCH_API_KEY");
  const filters = "status:ACTIVE";
  const validUntil = Math.floor(Date.now() / 1000) + 900;

  const params = new URLSearchParams({
    filters,
    userToken,
    validUntil: String(validUntil)
  }).toString();

  const digest = createHmac("sha256", rawSearchKey).update(params).digest("hex");
  const key = Buffer.from(`${digest}${params}`).toString("base64");

  return {
    key,
    validUntil,
    filters
  };
}

export async function ensureAlgoliaIndexSettings() {
  if (!isAlgoliaConfigured()) return;

  const appId = requiredEnv("ALGOLIA_APP_ID");
  const adminKey = requiredEnv("ALGOLIA_ADMIN_API_KEY");
  const indexName = requiredEnv("ALGOLIA_INDEX_NAME");

  await algoliaRequest<{ taskID: number }>(
    "PUT",
    `${algoliaHost(appId)}/1/indexes/${encodeURIComponent(indexName)}/settings`,
    appId,
    adminKey,
    {
      searchableAttributes: ["title", "unordered(description)", "slug"],
      attributesForFaceting: ["filterOnly(status)", "filterOnly(currency)"],
      customRanking: ["desc(inStock)", "asc(minPriceCents)", "desc(createdAt)"],
      replicas: [`${indexName}_price_asc`, `${indexName}_price_desc`, `${indexName}_newest`]
    }
  );

  await Promise.all([
    algoliaRequest<{ taskID: number }>(
      "PUT",
      `${algoliaHost(appId)}/1/indexes/${encodeURIComponent(`${indexName}_price_asc`)}/settings`,
      appId,
      adminKey,
      { ranking: ["asc(minPriceCents)", "typo", "geo", "words", "filters", "proximity", "attribute", "exact", "custom"] }
    ),
    algoliaRequest<{ taskID: number }>(
      "PUT",
      `${algoliaHost(appId)}/1/indexes/${encodeURIComponent(`${indexName}_price_desc`)}/settings`,
      appId,
      adminKey,
      { ranking: ["desc(maxPriceCents)", "typo", "geo", "words", "filters", "proximity", "attribute", "exact", "custom"] }
    ),
    algoliaRequest<{ taskID: number }>(
      "PUT",
      `${algoliaHost(appId)}/1/indexes/${encodeURIComponent(`${indexName}_newest`)}/settings`,
      appId,
      adminKey,
      { ranking: ["desc(createdAt)", "typo", "geo", "words", "filters", "proximity", "attribute", "exact", "custom"] }
    )
  ]);
}
