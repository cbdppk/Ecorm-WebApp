import { fetchIndexableProductsFromDb } from "./db-fallback";
import { ensureAlgoliaIndexSettings, upsertIndexObjects } from "./algolia";
import { captureSearchException } from "./observability";
import { logger } from "./logger";

export async function indexProductsFromDatabase(productId?: string) {
  const startedAt = Date.now();

  try {
    await ensureAlgoliaIndexSettings();
    const records = await fetchIndexableProductsFromDb(productId);
    await upsertIndexObjects(records);

    logger.info("search_index_upsert_complete", {
      count: records.length,
      productId,
      durationMs: Date.now() - startedAt
    });

    return {
      indexed: records.length,
      productId: productId ?? null
    };
  } catch (error) {
    logger.error("search_index_upsert_failed", {
      productId,
      durationMs: Date.now() - startedAt,
      error: error instanceof Error ? error.message : "unknown"
    });
    await captureSearchException(error, { operation: "indexProductsFromDatabase", productId });
    throw error;
  }
}
