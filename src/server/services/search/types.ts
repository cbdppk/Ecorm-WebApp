export type SearchSort = "relevance" | "price_asc" | "price_desc" | "newest";

export type SearchParams = {
  q?: string;
  status?: "ACTIVE" | "DRAFT" | "ARCHIVED";
  currency?: string;
  minPriceCents?: number;
  maxPriceCents?: number;
  sort: SearchSort;
  page: number;
  pageSize: number;
};

export type SearchProductHit = {
  objectID: string;
  id: string;
  slug: string;
  title: string;
  description: string | null;
  status: string;
  minPriceCents: number;
  maxPriceCents: number;
  currency: string;
  inStock: boolean;
  createdAt: string;
  updatedAt: string;
};

export type SearchFacetCounts = {
  status: Record<string, number>;
  currency: Record<string, number>;
};

export type SearchResponse = {
  hits: SearchProductHit[];
  page: number;
  pageSize: number;
  totalHits: number;
  totalPages: number;
  facets: SearchFacetCounts;
  source: "algolia" | "database";
};

export type IndexableProduct = {
  objectID: string;
  id: string;
  slug: string;
  title: string;
  description: string | null;
  status: string;
  minPriceCents: number;
  maxPriceCents: number;
  currency: string;
  inStock: boolean;
  createdAt: string;
  updatedAt: string;
};
