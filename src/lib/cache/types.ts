export type CacheAlgorithmId = "lru" | "lfu" | "fifo" | "clock" | "arc";

export type StampedeMode = "unprotected" | "singleflight" | "singleflight-xfetch";

export type CachePatternMode =
  | "cache-aside"
  | "read-through"
  | "write-through"
  | "write-behind"
  | "write-around";

export type CacheInvalidationMode =
  | "ttl"
  | "purge"
  | "write-through"
  | "surrogate-tag";

export interface CacheSlot {
  key: string;
  value: string;
  hits: number;
  refBit?: 0 | 1;
  tier?: "T1" | "T2";
  insertedAt: number;
  lastAccessedAt: number;
}

export interface CacheSnapshot {
  algorithm: CacheAlgorithmId;
  capacity: number;
  slots: CacheSlot[];
  clockHand?: number;
  p?: number; // ARC target T1 size
  ghostB1?: string[];
  ghostB2?: string[];
  hits: number;
  misses: number;
  evictions: number;
  hitRate: number;
}

export interface CacheAccessResult {
  key: string;
  hit: boolean;
  evictedKey: string | null;
  reason: string;
  snapshot: CacheSnapshot;
}

export interface CacheMeta {
  id: CacheAlgorithmId;
  name: string;
  shortName: string;
  href: string;
  tagline: string;
  timeComplexity: string;
  evictionRule: string;
  usedBy: string;
}

export const CACHE_ALGORITHMS: CacheMeta[] = [
  {
    id: "lru",
    name: "LRU (Least Recently Used)",
    shortName: "LRU",
    href: "/cache/lru",
    tagline:
      "Evicts the entry that has gone untouched the longest, keeping recently accessed keys hot.",
    timeComplexity: "O(1)",
    evictionRule: "Oldest last-access timestamp",
    usedBy: "Redis, Memcached, CPU L1/L2",
  },
  {
    id: "lfu",
    name: "LFU (Least Frequently Used)",
    shortName: "LFU",
    href: "/cache/lfu",
    tagline:
      "Tracks access counts and evicts the least-frequently-used key (tie-broken by recency).",
    timeComplexity: "O(1)",
    evictionRule: "Lowest access count",
    usedBy: "Redis allkeys-lfu, CDN edge caches",
  },
  {
    id: "fifo",
    name: "FIFO (First-In, First-Out)",
    shortName: "FIFO",
    href: "/cache/fifo",
    tagline:
      "Evicts the earliest inserted key regardless of how often it was hit afterward.",
    timeComplexity: "O(1)",
    evictionRule: "Oldest insertion order",
    usedBy: "Simple ring buffers, hardware queues",
  },
  {
    id: "clock",
    name: "Clock (Second-Chance)",
    shortName: "Clock",
    href: "/cache/clock",
    tagline:
      "Scans a circular buffer with a clock hand, giving keys with ref=1 a second chance before evicting.",
    timeComplexity: "O(1) amortized",
    evictionRule: "First slot with ref bit = 0",
    usedBy: "Linux page cache, PostgreSQL buffer pool",
  },
  {
    id: "arc",
    name: "ARC (Adaptive Replacement)",
    shortName: "ARC",
    href: "/cache/arc",
    tagline:
      "Dynamically balances recency (T1) and frequency (T2) using ghost lists B1/B2 to adapt to workloads.",
    timeComplexity: "O(1)",
    evictionRule: "Adaptive T1/T2 split via ghost hits",
    usedBy: "ZFS ARC, IBM storage controllers",
  },
];
