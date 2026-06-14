import { isAlgoliaConfigured, queryAlgolia } from "./algolia";
import { searchProductsFromDb } from "./db-fallback";
import { captureSearchException } from "./observability";
import { logger } from "./logger";
import type { SearchParams, SearchResponse } from "./types";

export async function searchProducts(params: SearchParams): Promise<SearchResponse> {
  const startedAt = Date.now();

  try {
    if (isAlgoliaConfigured()) {
      const response = await queryAlgolia(params);
      logger.info("search_query_complete", {
        source: response.source,
        durationMs: Date.now() - startedAt,
        page: params.page,
        pageSize: params.pageSize,
        queryLength: params.q?.length ?? 0
      });
      return response;
    }

    const fallback = await searchProductsFromDb(params);
    logger.warn("search_using_database_fallback", {
      durationMs: Date.now() - startedAt,
      page: params.page,
      pageSize: params.pageSize,
      queryLength: params.q?.length ?? 0
    });
    return fallback;
  } catch (error) {
    logger.error("search_query_failed", {
      durationMs: Date.now() - startedAt,
      page: params.page,
      pageSize: params.pageSize,
      error: error instanceof Error ? error.message : "unknown"
    });

    await captureSearchException(error, {
      operation: "searchProducts",
      page: params.page,
      pageSize: params.pageSize
    });

    throw error;
  }
}
