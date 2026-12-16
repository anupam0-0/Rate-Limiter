import { createLimiter, type RateLimiter } from "./engines";
import type { AlgorithmId } from "./types";

const globalForRateLimit = globalThis as unknown as {
  __rateLimiters?: Map<string, RateLimiter>;
};

const store = globalForRateLimit.__rateLimiters ?? new Map<string, RateLimiter>();
if (!globalForRateLimit.__rateLimiters) {
  globalForRateLimit.__rateLimiters = store;
}

export function getLimiter(algorithm: AlgorithmId, clientKey = "default"): RateLimiter {
  const key = `${algorithm}:${clientKey}`;
  let limiter = store.get(key);
  if (!limiter) {
    limiter = createLimiter(algorithm);
    store.set(key, limiter);
  }
  return limiter;
}

export function isValidAlgorithm(value: string): value is AlgorithmId {
  return (
    value === "token-bucket" ||
    value === "leaky-bucket" ||
    value === "fixed-window" ||
    value === "sliding-window-log" ||
    value === "sliding-window-counter"
  );
}
