export type AlgorithmId =
  | "token-bucket"
  | "leaky-bucket"
  | "fixed-window"
  | "sliding-window-log"
  | "sliding-window-counter";

export interface RateLimitConfig {
  // Token Bucket
  capacity?: number;
  refillRate?: number; // tokens per second
  // Leaky Bucket
  leakRate?: number; // requests per second
  // Window-based
  limit?: number;
  windowMs?: number;
}

export interface RateLimitDecision {
  allowed: boolean;
  algorithm: AlgorithmId;
  limit: number;
  remaining: number;
  resetAt: number; // epoch ms
  retryAfterMs: number;
  timestamp: number;
  headers: Record<string, string>;
  state: Record<string, unknown>;
}

export interface AlgorithmMeta {
  id: AlgorithmId;
  name: string;
  shortName: string;
  href: string;
  tagline: string;
  timeComplexity: string;
  spaceComplexity: string;
  burstHandling: string;
  accuracy: string;
  usedBy: string;
}

export const ALGORITHMS: AlgorithmMeta[] = [
  {
    id: "token-bucket",
    name: "Token Bucket",
    shortName: "Token Bucket",
    href: "/token-bucket",
    tagline: "Allows controlled bursts up to bucket capacity while enforcing a steady average refill rate.",
    timeComplexity: "O(1)",
    spaceComplexity: "O(1) per key",
    burstHandling: "Allows bursts up to capacity",
    accuracy: "High (smooth refill)",
    usedBy: "AWS API Gateway, Stripe, Envoy",
  },
  {
    id: "leaky-bucket",
    name: "Leaky Bucket",
    shortName: "Leaky Bucket",
    href: "/leaky-bucket",
    tagline: "Smooths traffic into a constant outflow rate, dropping requests when the queue overflows.",
    timeComplexity: "O(1)",
    spaceComplexity: "O(1) per key",
    burstHandling: "Absorbs up to queue capacity, smooths output",
    accuracy: "High (constant drain)",
    usedBy: "NGINX (limit_req), Shopify, Network shapers",
  },
  {
    id: "fixed-window",
    name: "Fixed Window Counter",
    shortName: "Fixed Window",
    href: "/fixed-window",
    tagline: "Counts requests in discrete time buckets; simple and fast, but vulnerable to boundary spikes.",
    timeComplexity: "O(1)",
    spaceComplexity: "O(1) per key",
    burstHandling: "Up to 2x limit across window boundaries",
    accuracy: "Moderate (edge burst)",
    usedBy: "Simple Redis INCR/EXPIRE limiters",
  },
  {
    id: "sliding-window-log",
    name: "Sliding Window Log",
    shortName: "Sliding Log",
    href: "/sliding-window-log",
    tagline: "Stores every request timestamp in a sorted log for exact rolling-window enforcement.",
    timeComplexity: "O(k) prune",
    spaceComplexity: "O(limit) per key",
    burstHandling: "Strict — zero boundary spikes",
    accuracy: "Exact",
    usedBy: "Redis ZSET limiters, strict auth endpoints",
  },
  {
    id: "sliding-window-counter",
    name: "Sliding Window Counter",
    shortName: "Sliding Counter",
    href: "/sliding-window-counter",
    tagline: "Blends previous and current fixed-window counts by overlap ratio for near-exact O(1) limiting.",
    timeComplexity: "O(1)",
    spaceComplexity: "O(1) per key",
    burstHandling: "Smooth — prevents boundary doubling",
    accuracy: "Very High (~99.9%)",
    usedBy: "Cloudflare, Figma, GitHub",
  },
];
