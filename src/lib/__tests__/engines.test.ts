import { describe, expect, test } from "bun:test";
import { createLimiter } from "../rate-limiters/engines";
import { LoadBalancerEngine } from "../load-balancers/engines";
import { createCache } from "../cache/engines";
import { CircuitBreakerEngine } from "../resilience/circuit-breaker";
import { ConsistentHashRing } from "../resilience/consistent-hash";

describe("Rate Limiters", () => {
  test("all 5 algorithms enforce capacity/limit of 3", () => {
    const ids = [
      "token-bucket",
      "leaky-bucket",
      "fixed-window",
      "sliding-window-log",
      "sliding-window-counter",
    ] as const;

    for (const id of ids) {
      const limiter = createLimiter(id, {
        capacity: 3,
        limit: 3,
        refillRate: 1,
        leakRate: 1,
        windowMs: 10000,
      });
      const results = [1, 2, 3, 4].map(() => limiter.consume(100_000).allowed);
      expect(results).toEqual([true, true, true, false]);
    }
  });
});

describe("Load Balancers", () => {
  test("round-robin cycles through all 4 healthy servers", () => {
    const lb = new LoadBalancerEngine("round-robin");
    const picked = [1, 2, 3, 4, 5].map(() => lb.route("10.0.0.1", 1000).serverId);
    expect(picked).toEqual(["srv-1", "srv-2", "srv-3", "srv-4", "srv-1"]);
  });

  test("returns 503 when all servers are down", () => {
    const lb = new LoadBalancerEngine("least-connections");
    ["srv-1", "srv-2", "srv-3", "srv-4"].forEach((id) => lb.toggleServerHealth(id, false));
    const decision = lb.route("10.0.0.1", 1000);
    expect(decision.allowed).toBe(false);
    expect(decision.serverId).toBeNull();
  });
});

describe("Cache Algorithms", () => {
  test("all 5 cache algorithms track hits, misses, and evictions", () => {
    const ids = ["lru", "lfu", "fifo", "clock", "arc"] as const;
    for (const id of ids) {
      const cache = createCache(id, 2);
      expect(cache.access("A", 1).hit).toBe(false);
      expect(cache.access("A", 2).hit).toBe(true);
      expect(cache.access("B", 3).hit).toBe(false);
      expect(cache.access("C", 4).evictedKey).not.toBeNull();
    }
  });
});

describe("Resilience Engines", () => {
  test("circuit breaker trips OPEN after reaching failure threshold", () => {
    const cb = new CircuitBreakerEngine();
    cb.configure({ failureThreshold: 2 });
    cb.execute(true, 1000);
    const second = cb.execute(true, 1001);
    expect(second.stateAfter).toBe("OPEN");
    const rejected = cb.execute(false, 1002);
    expect(rejected.status).toBe(503);
  });

  test("consistent hash ring maps keys deterministically", () => {
    const ring = new ConsistentHashRing();
    const first = ring.lookup("user:101");
    const second = ring.lookup("user:101");
    expect(first?.nodeId).toBe(second?.nodeId);

    const beforeRing = ring.snapshot().ring.map((p) => p.hash);
    ring.shuffle();
    const shuffledRing = ring.snapshot().ring.map((p) => p.hash);
    expect(shuffledRing).not.toEqual(beforeRing);

    ring.reset();
    expect(ring.snapshot().ring.map((p) => p.hash)).toEqual(beforeRing);
  });
});
