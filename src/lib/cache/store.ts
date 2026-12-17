import { createCache, type CacheEngine } from "./engines";
import type { CacheAlgorithmId } from "./types";

const globalCache = globalThis as unknown as {
  __cacheEngines?: Map<string, CacheEngine>;
};

const store = globalCache.__cacheEngines ?? new Map<string, CacheEngine>();
if (!globalCache.__cacheEngines) {
  globalCache.__cacheEngines = store;
}

export function getCache(
  algorithm: CacheAlgorithmId,
  clientKey = "playground"
): CacheEngine {
  const key = `${algorithm}:${clientKey}`;
  let engine = store.get(key);
  if (!engine) {
    engine = createCache(algorithm, 5);
    store.set(key, engine);
  }
  return engine;
}

export function isValidCacheAlgorithm(value: string): value is CacheAlgorithmId {
  return (
    value === "lru" ||
    value === "lfu" ||
    value === "fifo" ||
    value === "clock" ||
    value === "arc"
  );
}
