export type BulkheadPoolId = "auth" | "search" | "checkout";

export interface BulkheadPoolState {
  id: BulkheadPoolId;
  name: string;
  maxConcurrent: number;
  active: number;
  latencyMs: number;
  accepted: number;
  rejected: number;
}

interface InternalPool {
  id: BulkheadPoolId;
  name: string;
  maxConcurrent: number;
  latencyMs: number;
  completionTimes: number[];
  accepted: number;
  rejected: number;
}

export class BulkheadEngine {
  private pools: Map<BulkheadPoolId, InternalPool>;

  constructor() {
    this.pools = new Map([
      [
        "auth",
        {
          id: "auth",
          name: "Auth Service",
          maxConcurrent: 4,
          latencyMs: 500,
          completionTimes: [],
          accepted: 0,
          rejected: 0,
        },
      ],
      [
        "search",
        {
          id: "search",
          name: "Search Service",
          maxConcurrent: 5,
          latencyMs: 2200,
          completionTimes: [],
          accepted: 0,
          rejected: 0,
        },
      ],
      [
        "checkout",
        {
          id: "checkout",
          name: "Checkout Service",
          maxConcurrent: 4,
          latencyMs: 700,
          completionTimes: [],
          accepted: 0,
          rejected: 0,
        },
      ],
    ]);
  }

  private prune(now: number) {
    for (const pool of this.pools.values()) {
      pool.completionTimes = pool.completionTimes.filter((t) => t > now);
    }
  }

  snapshot(now = Date.now()): BulkheadPoolState[] {
    this.prune(now);
    return Array.from(this.pools.values()).map((p) => ({
      id: p.id,
      name: p.name,
      maxConcurrent: p.maxConcurrent,
      active: p.completionTimes.length,
      latencyMs: p.latencyMs,
      accepted: p.accepted,
      rejected: p.rejected,
    }));
  }

  acquire(poolId: BulkheadPoolId, now = Date.now()) {
    this.prune(now);
    const pool = this.pools.get(poolId);
    if (!pool) {
      return { allowed: false, poolId, pools: this.snapshot(now) };
    }

    if (pool.completionTimes.length < pool.maxConcurrent) {
      pool.completionTimes.push(now + pool.latencyMs);
      pool.accepted += 1;
      return { allowed: true, poolId, pools: this.snapshot(now) };
    }

    pool.rejected += 1;
    return { allowed: false, poolId, pools: this.snapshot(now) };
  }

  configurePool(
    poolId: BulkheadPoolId,
    patch: { maxConcurrent?: number; latencyMs?: number }
  ) {
    const pool = this.pools.get(poolId);
    if (!pool) return;
    if (patch.maxConcurrent !== undefined)
      pool.maxConcurrent = Math.max(1, Math.min(10, patch.maxConcurrent));
    if (patch.latencyMs !== undefined)
      pool.latencyMs = Math.max(200, Math.min(5000, patch.latencyMs));
  }

  reset() {
    const fresh = new BulkheadEngine();
    this.pools = fresh.pools;
  }
}
