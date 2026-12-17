import type { LearnGuide } from "./types";

export const CACHE_GUIDES: Record<string, LearnGuide> = {
  "/cache": {
    heading: "What are Cache Eviction Algorithms?",
    paragraphs: [
      "Caches have limited memory. When the cache is full and a new key arrives, the eviction algorithm decides which existing key to throw out.",
      "Choosing the right policy depends on your workload: recency-heavy, frequency-heavy, or scan-heavy.",
    ],
    tableHeading: "The 5 Eviction Policies (Compared)",
    table: {
      headers: ["Algorithm", "Evicts", "Strength", "Weakness"],
      rows: [
        ["LRU", "Least Recently Used item", "Great for recency / hot working sets", "Sequential scans flush hot items"],
        ["LFU", "Least Frequently Used item", "Keeps evergreen popular items", "Old popular items linger forever"],
        ["FIFO", "Oldest inserted item", "Dead simple queue", "Evicts hot items just for being old"],
        ["Clock", "First item with ref bit = 0", "Fast O(1) LRU approximation", "Slightly less exact than true LRU"],
        ["ARC", "Adapts between recency & frequency", "Scan-resistant, self-tuning", "More complex state (4 lists)"],
      ],
    },
    howToRead: [
      { label: "Access / Trace", detail: "Send key accesses and compare Hit Rate % across all 5 algorithms." },
    ],
  },
  "/cache/types": {
    heading: "What are the Types of Caches?",
    paragraphs: [
      "Caching isn't just Redis—it exists as a hierarchy of layers from the user's browser all the way down to the database buffer pool.",
      "Each layer trades capacity and freshness for lower latency.",
    ],
    tableHeading: "The 5 Caching Tiers",
    table: {
      headers: ["Tier", "Location", "Typical Latency", "Shared Across Users?"],
      rows: [
        ["Browser Cache", "User's device", "~0–1 ms", "No (per-user)"],
        ["CDN Edge", "Global edge PoPs", "~5–20 ms", "Yes (public/region)"],
        ["In-Process / L1", "App server RAM", "< 0.1 ms", "No (per-instance)"],
        ["Distributed / L2", "Redis / Memcached", "~1–3 ms", "Yes (all instances)"],
        ["DB Buffer Pool", "Database engine", "~0.5–5 ms", "Yes (DB level)"],
      ],
    },
    howToRead: [
      { label: "Tier Cards", detail: "Trace a request from Browser -> CDN -> App L1 -> Redis L2 -> DB." },
    ],
  },
  "/cache/patterns": {
    heading: "What are Cache Read & Write Patterns?",
    paragraphs: [
      "Cache patterns define who talks to the database and in what order when reading or writing data.",
    ],
    flowHeading: "Read & Write Flows",
    flowItems: [
      {
        title: "Cache-Aside (Lazy Loading)",
        body: "   App checks Cache ──► MISS ──► App reads DB ──► App writes Cache",
      },
      {
        title: "Read-Through",
        body: "   App asks Cache ──► Cache itself fetches DB on MISS and returns value",
      },
      {
        title: "Write-Through",
        body: "   App writes Cache + DB synchronously ──► Always consistent, slower writes",
      },
      {
        title: "Write-Behind (Write-Back)",
        body: "   App writes Cache (fast!) ──► Cache flushes to DB asynchronously in batches",
      },
      {
        title: "Write-Around",
        body: "   App writes directly to DB (skips Cache) ──► Avoids polluting cache on bulk writes",
      },
    ],
    howToRead: [
      { label: "Read / Write Buttons", detail: "Switch patterns and trigger reads/writes to see which boxes light up and when DB queries happen." },
    ],
  },
  "/cache/invalidation": {
    heading: "What is Cache Invalidation?",
    paragraphs: [
      "When you cache data, you store a copy of something from your database in a faster layer (like Redis or a CDN) so future reads don't hit the database.",
      "The problem: when the database changes (v1 -> v2), the cached copy doesn't automatically know. Until you delete (purge) or update that cached copy, users see stale data.",
    ],
    bullets: [
      { label: "api:product:42", detail: "JSON API response" },
      { label: "html:product:42", detail: "rendered product page" },
      { label: "rec:product:42", detail: "recommendations widget" },
    ],
    flowHeading: "The 4 Strategies (Compared)",
    flowIntro: "Database updates: Product #42 (v1 -> v2)",
    flowItems: [
      {
        title: "1. TTL Expiry (Wait it out)",
        body: "   DB (v2) --[no signal]--> api/html/rec (v1: STALE) --[after 6s]--> PURGED (MISS)",
      },
      {
        title: "2. Active Purge (Delete 1 key)",
        body: "   DB (v2) --[DELETE api]--> api (PURGED) | html & rec stay v1 (STALE!)",
      },
      {
        title: "3. Write-Through Update (Overwrite 1 key)",
        body: "   DB (v2) --[SET api=v2]--> api (v2: FRESH) | html & rec stay v1 (STALE!)",
      },
      {
        title: "4. Surrogate-Key / Tag Purge (Delete all keys sharing a tag)",
        body: "   DB (v2) --[PURGE tag:'product:42']--> api + html + rec all PURGED together",
      },
    ],
    howToRead: [
      { label: "FRESH / STALE / PURGED", detail: "FRESH matches DB; STALE is old v1 while DB is v2; PURGED (MISS) means deleted." },
      { label: "TTL Expiry tip", detail: "Click Warm Cache first to start the 6.0s countdown, then Update DB." },
    ],
  },
  "/caching/stampede": {
    heading: "What is a Cache Stampede (Thundering Herd)?",
    paragraphs: [
      "When a hot cache key expires, hundreds of concurrent requests see a MISS at the exact same millisecond and all slam the database simultaneously to recompute the same value.",
    ],
    flowHeading: "Protection Strategies",
    flowItems: [
      {
        title: "1. Unprotected",
        body: "   50 concurrent misses ──► 50 identical DB queries (DB overload!)",
      },
      {
        title: "2. Singleflight (Request Coalescing)",
        body: "   50 concurrent misses ──► 1 leader queries DB, 49 wait and share the result",
      },
      {
        title: "3. XFetch (Probabilistic Early Refresh)",
        body: "   Refreshes slightly BEFORE expiry in the background ──► zero stampede at TTL=0",
      },
    ],
    howToRead: [
      { label: "Simulate Stampede", detail: "Fire a concurrent burst when the key expires and compare DB query counts." },
    ],
  },
  "/cache/lru": {
    heading: "What is LRU (Least Recently Used)?",
    paragraphs: [
      "LRU tracks the order in which keys were last accessed (usually a HashMap + Doubly Linked List for O(1) operations). On a hit, the item moves to the front; when full, the tail (oldest accessed) is evicted.",
    ],
    howToRead: [
      { label: "Head -> Tail", detail: "Leftmost/top is most recently used; rightmost/bottom is next to be evicted." },
    ],
  },
  "/cache/lfu": {
    heading: "What is LFU (Least Frequently Used)?",
    paragraphs: [
      "LFU counts how many times each key has been accessed. When full, it evicts the key with the lowest access frequency (breaking ties by recency).",
    ],
    howToRead: [
      { label: "Frequency Badges", detail: "Watch hit counts grow; low-frequency items get evicted first." },
    ],
  },
  "/cache/fifo": {
    heading: "What is FIFO (First-In, First-Out)?",
    paragraphs: [
      "FIFO acts like a simple queue: items are evicted in the exact order they were inserted, regardless of how often or recently they were accessed.",
    ],
    howToRead: [
      { label: "Insertion Order", detail: "Notice that cache hits do not move items to the back of the queue." },
    ],
  },
  "/cache/clock": {
    heading: "What is Clock (Second-Chance)?",
    paragraphs: [
      "Clock arranges entries in a circular ring with a 1-bit reference flag and a rotating hand. On a hit, the bit is set to 1. When evicting, the hand sweeps: if bit=1, it clears it to 0 (giving a second chance) and advances; if bit=0, it evicts.",
    ],
    howToRead: [
      { label: "Clock Hand & Ref Bits", detail: "Watch the hand sweep and clear 1 -> 0 before evicting a 0." },
    ],
  },
  "/cache/arc": {
    heading: "What is ARC (Adaptive Replacement Cache)?",
    paragraphs: [
      "ARC dynamically balances between recency (T1) and frequency (T2) using two ghost lists (B1, B2) that remember recently evicted keys. Used in ZFS.",
    ],
    howToRead: [
      { label: "T1 / T2 & Ghost Lists", detail: "T1 holds one-time items; T2 holds items accessed multiple times." },
    ],
  },
};
