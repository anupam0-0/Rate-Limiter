import type {
  CacheAccessResult,
  CacheAlgorithmId,
  CacheSlot,
  CacheSnapshot,
} from "./types";

export interface CacheEngine {
  access(key: string, now?: number): CacheAccessResult;
  snapshot(): CacheSnapshot;
  setCapacity(cap: number): void;
  reset(): void;
}

function makeHitRate(hits: number, misses: number): number {
  const total = hits + misses;
  return total === 0 ? 0 : Math.round((hits / total) * 100);
}

/**
 * 1. LRU (Least Recently Used)
 * Array ordered from MRU (index 0) to LRU (last index).
 */
export class LRUCache implements CacheEngine {
  private capacity: number;
  private items: CacheSlot[] = [];
  private hits = 0;
  private misses = 0;
  private evictions = 0;

  constructor(capacity = 5) {
    this.capacity = Math.max(2, capacity);
  }

  access(key: string, now = Date.now()): CacheAccessResult {
    const idx = this.items.findIndex((i) => i.key === key);
    if (idx !== -1) {
      this.hits += 1;
      const [item] = this.items.splice(idx, 1);
      item.hits += 1;
      item.lastAccessedAt = now;
      this.items.unshift(item);
      return {
        key,
        hit: true,
        evictedKey: null,
        reason: `Cache HIT — moved "${key}" to MRU front`,
        snapshot: this.snapshot(),
      };
    }

    this.misses += 1;
    let evictedKey: string | null = null;
    if (this.items.length >= this.capacity) {
      const removed = this.items.pop()!;
      evictedKey = removed.key;
      this.evictions += 1;
    }

    this.items.unshift({
      key,
      value: `val(${key})`,
      hits: 1,
      insertedAt: now,
      lastAccessedAt: now,
    });

    return {
      key,
      hit: false,
      evictedKey,
      reason: evictedKey
        ? `Cache MISS — evicted LRU "${evictedKey}", inserted "${key}"`
        : `Cache MISS — inserted "${key}"`,
      snapshot: this.snapshot(),
    };
  }

  snapshot(): CacheSnapshot {
    return {
      algorithm: "lru",
      capacity: this.capacity,
      slots: this.items.map((s) => ({ ...s })),
      hits: this.hits,
      misses: this.misses,
      evictions: this.evictions,
      hitRate: makeHitRate(this.hits, this.misses),
    };
  }

  setCapacity(cap: number) {
    this.capacity = Math.max(2, Math.min(10, Math.round(cap)));
    while (this.items.length > this.capacity) {
      this.items.pop();
    }
  }

  reset() {
    this.items = [];
    this.hits = 0;
    this.misses = 0;
    this.evictions = 0;
  }
}

/**
 * 2. LFU (Least Frequently Used, tie-broken by LRU)
 */
export class LFUCache implements CacheEngine {
  private capacity: number;
  private items: CacheSlot[] = [];
  private hits = 0;
  private misses = 0;
  private evictions = 0;

  constructor(capacity = 5) {
    this.capacity = Math.max(2, capacity);
  }

  private sortItems() {
    this.items.sort((a, b) => {
      if (b.hits !== a.hits) return b.hits - a.hits;
      return b.lastAccessedAt - a.lastAccessedAt;
    });
  }

  access(key: string, now = Date.now()): CacheAccessResult {
    const existing = this.items.find((i) => i.key === key);
    if (existing) {
      this.hits += 1;
      existing.hits += 1;
      existing.lastAccessedAt = now;
      this.sortItems();
      return {
        key,
        hit: true,
        evictedKey: null,
        reason: `Cache HIT — "${key}" frequency incremented to ${existing.hits}`,
        snapshot: this.snapshot(),
      };
    }

    this.misses += 1;
    let evictedKey: string | null = null;
    if (this.items.length >= this.capacity) {
      this.sortItems();
      const removed = this.items.pop()!;
      evictedKey = removed.key;
      this.evictions += 1;
    }

    this.items.push({
      key,
      value: `val(${key})`,
      hits: 1,
      insertedAt: now,
      lastAccessedAt: now,
    });
    this.sortItems();

    return {
      key,
      hit: false,
      evictedKey,
      reason: evictedKey
        ? `Cache MISS — evicted LFU "${evictedKey}", inserted "${key}"`
        : `Cache MISS — inserted "${key}" (freq=1)`,
      snapshot: this.snapshot(),
    };
  }

  snapshot(): CacheSnapshot {
    return {
      algorithm: "lfu",
      capacity: this.capacity,
      slots: this.items.map((s) => ({ ...s })),
      hits: this.hits,
      misses: this.misses,
      evictions: this.evictions,
      hitRate: makeHitRate(this.hits, this.misses),
    };
  }

  setCapacity(cap: number) {
    this.capacity = Math.max(2, Math.min(10, Math.round(cap)));
    while (this.items.length > this.capacity) {
      this.items.pop();
    }
  }

  reset() {
    this.items = [];
    this.hits = 0;
    this.misses = 0;
    this.evictions = 0;
  }
}

/**
 * 3. FIFO (First-In, First-Out)
 */
export class FIFOCache implements CacheEngine {
  private capacity: number;
  private items: CacheSlot[] = [];
  private hits = 0;
  private misses = 0;
  private evictions = 0;

  constructor(capacity = 5) {
    this.capacity = Math.max(2, capacity);
  }

  access(key: string, now = Date.now()): CacheAccessResult {
    const existing = this.items.find((i) => i.key === key);
    if (existing) {
      this.hits += 1;
      existing.hits += 1;
      existing.lastAccessedAt = now;
      return {
        key,
        hit: true,
        evictedKey: null,
        reason: `Cache HIT — "${key}" stays in original insertion position`,
        snapshot: this.snapshot(),
      };
    }

    this.misses += 1;
    let evictedKey: string | null = null;
    if (this.items.length >= this.capacity) {
      const removed = this.items.shift()!;
      evictedKey = removed.key;
      this.evictions += 1;
    }

    this.items.push({
      key,
      value: `val(${key})`,
      hits: 1,
      insertedAt: now,
      lastAccessedAt: now,
    });

    return {
      key,
      hit: false,
      evictedKey,
      reason: evictedKey
        ? `Cache MISS — evicted oldest "${evictedKey}", queued "${key}"`
        : `Cache MISS — queued "${key}"`,
      snapshot: this.snapshot(),
    };
  }

  snapshot(): CacheSnapshot {
    return {
      algorithm: "fifo",
      capacity: this.capacity,
      slots: this.items.map((s) => ({ ...s })),
      hits: this.hits,
      misses: this.misses,
      evictions: this.evictions,
      hitRate: makeHitRate(this.hits, this.misses),
    };
  }

  setCapacity(cap: number) {
    this.capacity = Math.max(2, Math.min(10, Math.round(cap)));
    while (this.items.length > this.capacity) {
      this.items.shift();
    }
  }

  reset() {
    this.items = [];
    this.hits = 0;
    this.misses = 0;
    this.evictions = 0;
  }
}

/**
 * 4. Clock (Second-Chance)
 */
export class ClockCache implements CacheEngine {
  private capacity: number;
  private items: CacheSlot[] = [];
  private hand = 0;
  private hits = 0;
  private misses = 0;
  private evictions = 0;

  constructor(capacity = 5) {
    this.capacity = Math.max(2, capacity);
  }

  access(key: string, now = Date.now()): CacheAccessResult {
    const existing = this.items.find((i) => i.key === key);
    if (existing) {
      this.hits += 1;
      existing.hits += 1;
      existing.refBit = 1;
      existing.lastAccessedAt = now;
      return {
        key,
        hit: true,
        evictedKey: null,
        reason: `Cache HIT — set "${key}" refBit = 1 (second chance)`,
        snapshot: this.snapshot(),
      };
    }

    this.misses += 1;
    if (this.items.length < this.capacity) {
      this.items.push({
        key,
        value: `val(${key})`,
        hits: 1,
        refBit: 1,
        insertedAt: now,
        lastAccessedAt: now,
      });
      return {
        key,
        hit: false,
        evictedKey: null,
        reason: `Cache MISS — placed "${key}" with refBit = 1`,
        snapshot: this.snapshot(),
      };
    }

    let evictedKey: string | null = null;
    while (true) {
      this.hand = this.hand % this.items.length;
      const slot = this.items[this.hand];
      if (slot.refBit === 1) {
        slot.refBit = 0;
        this.hand = (this.hand + 1) % this.items.length;
      } else {
        evictedKey = slot.key;
        this.evictions += 1;
        this.items[this.hand] = {
          key,
          value: `val(${key})`,
          hits: 1,
          refBit: 1,
          insertedAt: now,
          lastAccessedAt: now,
        };
        this.hand = (this.hand + 1) % this.items.length;
        break;
      }
    }

    return {
      key,
      hit: false,
      evictedKey,
      reason: `Cache MISS — clock hand evicted "${evictedKey}", inserted "${key}"`,
      snapshot: this.snapshot(),
    };
  }

  snapshot(): CacheSnapshot {
    return {
      algorithm: "clock",
      capacity: this.capacity,
      slots: this.items.map((s) => ({ ...s })),
      clockHand: this.items.length > 0 ? this.hand % this.items.length : 0,
      hits: this.hits,
      misses: this.misses,
      evictions: this.evictions,
      hitRate: makeHitRate(this.hits, this.misses),
    };
  }

  setCapacity(cap: number) {
    this.capacity = Math.max(2, Math.min(10, Math.round(cap)));
    while (this.items.length > this.capacity) {
      this.items.pop();
    }
    this.hand = 0;
  }

  reset() {
    this.items = [];
    this.hand = 0;
    this.hits = 0;
    this.misses = 0;
    this.evictions = 0;
  }
}

/**
 * 5. ARC (Adaptive Replacement Cache)
 * Balances T1 (recency) and T2 (frequency) with ghost lists B1 and B2.
 */
export class ARCCache implements CacheEngine {
  private capacity: number;
  private p = 0;
  private t1: CacheSlot[] = [];
  private t2: CacheSlot[] = [];
  private b1: string[] = [];
  private b2: string[] = [];
  private hits = 0;
  private misses = 0;
  private evictions = 0;

  constructor(capacity = 5) {
    this.capacity = Math.max(2, capacity);
    this.p = Math.floor(this.capacity / 2);
  }

  private replace(inB2: boolean): string | null {
    if (
      this.t1.length > 0 &&
      (this.t1.length > this.p || (inB2 && this.t1.length === this.p))
    ) {
      const old = this.t1.pop()!;
      this.b1.unshift(old.key);
      if (this.b1.length > this.capacity) this.b1.pop();
      this.evictions += 1;
      return old.key;
    } else if (this.t2.length > 0) {
      const old = this.t2.pop()!;
      this.b2.unshift(old.key);
      if (this.b2.length > this.capacity) this.b2.pop();
      this.evictions += 1;
      return old.key;
    }
    return null;
  }

  access(key: string, now = Date.now()): CacheAccessResult {
    // Hit in T1 -> promote to T2
    const idx1 = this.t1.findIndex((i) => i.key === key);
    if (idx1 !== -1) {
      this.hits += 1;
      const [item] = this.t1.splice(idx1, 1);
      item.hits += 1;
      item.tier = "T2";
      item.lastAccessedAt = now;
      this.t2.unshift(item);
      return {
        key,
        hit: true,
        evictedKey: null,
        reason: `Cache HIT in T1 — promoted "${key}" to T2 (frequent)`,
        snapshot: this.snapshot(),
      };
    }

    // Hit in T2 -> move to MRU of T2
    const idx2 = this.t2.findIndex((i) => i.key === key);
    if (idx2 !== -1) {
      this.hits += 1;
      const [item] = this.t2.splice(idx2, 1);
      item.hits += 1;
      item.lastAccessedAt = now;
      this.t2.unshift(item);
      return {
        key,
        hit: true,
        evictedKey: null,
        reason: `Cache HIT in T2 — refreshed "${key}" in frequent tier`,
        snapshot: this.snapshot(),
      };
    }

    this.misses += 1;
    let evictedKey: string | null = null;

    // Ghost hit in B1 -> favor recency (increase p)
    const b1Idx = this.b1.indexOf(key);
    if (b1Idx !== -1) {
      const delta = Math.max(1, Math.floor(this.b2.length / Math.max(1, this.b1.length)));
      this.p = Math.min(this.capacity, this.p + delta);
      evictedKey = this.replace(false);
      this.b1.splice(b1Idx, 1);
      this.t2.unshift({
        key,
        value: `val(${key})`,
        hits: 1,
        tier: "T2",
        insertedAt: now,
        lastAccessedAt: now,
      });
      return {
        key,
        hit: false,
        evictedKey,
        reason: `Ghost HIT in B1 — adapted p=${this.p}, placed "${key}" in T2`,
        snapshot: this.snapshot(),
      };
    }

    // Ghost hit in B2 -> favor frequency (decrease p)
    const b2Idx = this.b2.indexOf(key);
    if (b2Idx !== -1) {
      const delta = Math.max(1, Math.floor(this.b1.length / Math.max(1, this.b2.length)));
      this.p = Math.max(0, this.p - delta);
      evictedKey = this.replace(true);
      this.b2.splice(b2Idx, 1);
      this.t2.unshift({
        key,
        value: `val(${key})`,
        hits: 1,
        tier: "T2",
        insertedAt: now,
        lastAccessedAt: now,
      });
      return {
        key,
        hit: false,
        evictedKey,
        reason: `Ghost HIT in B2 — adapted p=${this.p}, placed "${key}" in T2`,
        snapshot: this.snapshot(),
      };
    }

    // Complete miss
    if (this.t1.length + this.t2.length >= this.capacity) {
      evictedKey = this.replace(false);
    }

    this.t1.unshift({
      key,
      value: `val(${key})`,
      hits: 1,
      tier: "T1",
      insertedAt: now,
      lastAccessedAt: now,
    });

    return {
      key,
      hit: false,
      evictedKey,
      reason: evictedKey
        ? `Cache MISS — evicted "${evictedKey}", inserted "${key}" into T1`
        : `Cache MISS — inserted "${key}" into T1`,
      snapshot: this.snapshot(),
    };
  }

  snapshot(): CacheSnapshot {
    return {
      algorithm: "arc",
      capacity: this.capacity,
      slots: [...this.t1, ...this.t2].map((s) => ({ ...s })),
      p: this.p,
      ghostB1: [...this.b1],
      ghostB2: [...this.b2],
      hits: this.hits,
      misses: this.misses,
      evictions: this.evictions,
      hitRate: makeHitRate(this.hits, this.misses),
    };
  }

  setCapacity(cap: number) {
    this.capacity = Math.max(2, Math.min(10, Math.round(cap)));
    this.p = Math.min(this.capacity, this.p);
    while (this.t1.length + this.t2.length > this.capacity) {
      this.replace(false);
    }
  }

  reset() {
    this.t1 = [];
    this.t2 = [];
    this.b1 = [];
    this.b2 = [];
    this.p = Math.floor(this.capacity / 2);
    this.hits = 0;
    this.misses = 0;
    this.evictions = 0;
  }
}

export function createCache(algorithm: CacheAlgorithmId, capacity = 5): CacheEngine {
  switch (algorithm) {
    case "lru":
      return new LRUCache(capacity);
    case "lfu":
      return new LFUCache(capacity);
    case "fifo":
      return new FIFOCache(capacity);
    case "clock":
      return new ClockCache(capacity);
    case "arc":
      return new ARCCache(capacity);
  }
}
