import type { AlgorithmId, RateLimitConfig, RateLimitDecision } from "./types";

function buildHeaders(
  limit: number,
  remaining: number,
  resetAt: number,
  retryAfterMs: number,
  allowed: boolean
): Record<string, string> {
  const headers: Record<string, string> = {
    "X-RateLimit-Limit": String(limit),
    "X-RateLimit-Remaining": String(Math.max(0, Math.floor(remaining))),
    "X-RateLimit-Reset": String(Math.ceil(resetAt / 1000)),
  };
  if (!allowed) {
    headers["Retry-After"] = String(Math.max(1, Math.ceil(retryAfterMs / 1000)));
  }
  return headers;
}

export interface RateLimiter {
  consume(now?: number): RateLimitDecision;
  snapshot(now?: number): RateLimitDecision;
  updateConfig(config: RateLimitConfig): void;
  reset(now?: number): void;
  getConfig(): Required<RateLimitConfig>;
}

/**
 * 1. Token Bucket
 * Tokens refill continuously at `refillRate` tokens/sec up to `capacity`.
 */
export class TokenBucketLimiter implements RateLimiter {
  private capacity: number;
  private refillRate: number;
  private tokens: number;
  private lastRefill: number;

  constructor(config: RateLimitConfig = {}, now = Date.now()) {
    this.capacity = Math.max(1, config.capacity ?? 10);
    this.refillRate = Math.max(0.1, config.refillRate ?? 2);
    this.tokens = this.capacity;
    this.lastRefill = now;
  }

  private refill(now: number) {
    const elapsedSec = Math.max(0, (now - this.lastRefill) / 1000);
    const added = elapsedSec * this.refillRate;
    this.tokens = Math.min(this.capacity, this.tokens + added);
    this.lastRefill = now;
  }

  private makeDecision(allowed: boolean, now: number): RateLimitDecision {
    const tokensNeeded = Math.max(0, 1 - this.tokens);
    const retryAfterMs = allowed
      ? 0
      : Math.ceil((tokensNeeded / this.refillRate) * 1000);
    const msToFull = ((this.capacity - this.tokens) / this.refillRate) * 1000;
    const resetAt = now + Math.ceil(msToFull);

    return {
      allowed,
      algorithm: "token-bucket",
      limit: this.capacity,
      remaining: Math.floor(this.tokens),
      resetAt,
      retryAfterMs,
      timestamp: now,
      headers: buildHeaders(this.capacity, this.tokens, resetAt, retryAfterMs, allowed),
      state: {
        tokens: Number(this.tokens.toFixed(2)),
        capacity: this.capacity,
        refillRate: this.refillRate,
      },
    };
  }

  consume(now = Date.now()): RateLimitDecision {
    this.refill(now);
    if (this.tokens >= 1) {
      this.tokens -= 1;
      return this.makeDecision(true, now);
    }
    return this.makeDecision(false, now);
  }

  snapshot(now = Date.now()): RateLimitDecision {
    this.refill(now);
    return this.makeDecision(this.tokens >= 1, now);
  }

  updateConfig(config: RateLimitConfig) {
    if (config.capacity !== undefined) {
      this.capacity = Math.max(1, config.capacity);
      this.tokens = Math.min(this.tokens, this.capacity);
    }
    if (config.refillRate !== undefined) {
      this.refillRate = Math.max(0.1, config.refillRate);
    }
  }

  reset(now = Date.now()) {
    this.tokens = this.capacity;
    this.lastRefill = now;
  }

  getConfig(): Required<RateLimitConfig> {
    return {
      capacity: this.capacity,
      refillRate: this.refillRate,
      leakRate: 0,
      limit: this.capacity,
      windowMs: 0,
    };
  }
}

/**
 * 2. Leaky Bucket
 * Water (queued requests) drains at a constant `leakRate` req/sec.
 */
export class LeakyBucketLimiter implements RateLimiter {
  private capacity: number;
  private leakRate: number;
  private water: number;
  private lastLeak: number;

  constructor(config: RateLimitConfig = {}, now = Date.now()) {
    this.capacity = Math.max(1, config.capacity ?? 10);
    this.leakRate = Math.max(0.1, config.leakRate ?? 2);
    this.water = 0;
    this.lastLeak = now;
  }

  private leak(now: number) {
    const elapsedSec = Math.max(0, (now - this.lastLeak) / 1000);
    const leaked = elapsedSec * this.leakRate;
    this.water = Math.max(0, this.water - leaked);
    this.lastLeak = now;
  }

  private makeDecision(allowed: boolean, now: number): RateLimitDecision {
    const remaining = Math.max(0, this.capacity - Math.ceil(this.water));
    const retryAfterMs = allowed
      ? 0
      : Math.ceil(((this.water + 1 - this.capacity) / this.leakRate) * 1000);
    const resetAt = now + Math.ceil((this.water / this.leakRate) * 1000);

    return {
      allowed,
      algorithm: "leaky-bucket",
      limit: this.capacity,
      remaining,
      resetAt,
      retryAfterMs,
      timestamp: now,
      headers: buildHeaders(this.capacity, remaining, resetAt, retryAfterMs, allowed),
      state: {
        water: Number(this.water.toFixed(2)),
        capacity: this.capacity,
        leakRate: this.leakRate,
      },
    };
  }

  consume(now = Date.now()): RateLimitDecision {
    this.leak(now);
    if (this.water + 1 <= this.capacity) {
      this.water += 1;
      return this.makeDecision(true, now);
    }
    return this.makeDecision(false, now);
  }

  snapshot(now = Date.now()): RateLimitDecision {
    this.leak(now);
    return this.makeDecision(this.water + 1 <= this.capacity, now);
  }

  updateConfig(config: RateLimitConfig) {
    if (config.capacity !== undefined) {
      this.capacity = Math.max(1, config.capacity);
      this.water = Math.min(this.water, this.capacity);
    }
    if (config.leakRate !== undefined) {
      this.leakRate = Math.max(0.1, config.leakRate);
    }
  }

  reset(now = Date.now()) {
    this.water = 0;
    this.lastLeak = now;
  }

  getConfig(): Required<RateLimitConfig> {
    return {
      capacity: this.capacity,
      refillRate: 0,
      leakRate: this.leakRate,
      limit: this.capacity,
      windowMs: 0,
    };
  }
}

/**
 * 3. Fixed Window Counter
 * Resets counter on discrete `windowMs` boundaries.
 */
export class FixedWindowLimiter implements RateLimiter {
  private limit: number;
  private windowMs: number;
  private windowStart: number;
  private count: number;

  constructor(config: RateLimitConfig = {}, now = Date.now()) {
    this.limit = Math.max(1, config.limit ?? 8);
    this.windowMs = Math.max(1000, config.windowMs ?? 10000);
    this.windowStart = Math.floor(now / this.windowMs) * this.windowMs;
    this.count = 0;
  }

  private syncWindow(now: number) {
    const currentStart = Math.floor(now / this.windowMs) * this.windowMs;
    if (currentStart > this.windowStart) {
      this.windowStart = currentStart;
      this.count = 0;
    }
  }

  private makeDecision(allowed: boolean, now: number): RateLimitDecision {
    const resetAt = this.windowStart + this.windowMs;
    const remaining = Math.max(0, this.limit - this.count);
    const retryAfterMs = allowed ? 0 : Math.max(0, resetAt - now);

    return {
      allowed,
      algorithm: "fixed-window",
      limit: this.limit,
      remaining,
      resetAt,
      retryAfterMs,
      timestamp: now,
      headers: buildHeaders(this.limit, remaining, resetAt, retryAfterMs, allowed),
      state: {
        count: this.count,
        limit: this.limit,
        windowStart: this.windowStart,
        windowMs: this.windowMs,
        elapsedMs: Math.max(0, now - this.windowStart),
      },
    };
  }

  consume(now = Date.now()): RateLimitDecision {
    this.syncWindow(now);
    if (this.count < this.limit) {
      this.count += 1;
      return this.makeDecision(true, now);
    }
    return this.makeDecision(false, now);
  }

  snapshot(now = Date.now()): RateLimitDecision {
    this.syncWindow(now);
    return this.makeDecision(this.count < this.limit, now);
  }

  updateConfig(config: RateLimitConfig) {
    if (config.limit !== undefined) {
      this.limit = Math.max(1, config.limit);
    }
    if (config.windowMs !== undefined) {
      this.windowMs = Math.max(1000, config.windowMs);
      this.windowStart = Math.floor(Date.now() / this.windowMs) * this.windowMs;
    }
  }

  reset(now = Date.now()) {
    this.windowStart = Math.floor(now / this.windowMs) * this.windowMs;
    this.count = 0;
  }

  getConfig(): Required<RateLimitConfig> {
    return {
      capacity: this.limit,
      refillRate: 0,
      leakRate: 0,
      limit: this.limit,
      windowMs: this.windowMs,
    };
  }
}

/**
 * 4. Sliding Window Log
 * Keeps exact request timestamps within [now - windowMs, now].
 */
export class SlidingWindowLogLimiter implements RateLimiter {
  private limit: number;
  private windowMs: number;
  private logs: number[];

  constructor(config: RateLimitConfig = {}) {
    this.limit = Math.max(1, config.limit ?? 8);
    this.windowMs = Math.max(1000, config.windowMs ?? 10000);
    this.logs = [];
  }

  private prune(now: number) {
    const cutoff = now - this.windowMs;
    while (this.logs.length > 0 && this.logs[0] <= cutoff) {
      this.logs.shift();
    }
  }

  private makeDecision(allowed: boolean, now: number): RateLimitDecision {
    const remaining = Math.max(0, this.limit - this.logs.length);
    const oldest = this.logs[0];
    const resetAt = oldest ? oldest + this.windowMs : now + this.windowMs;
    const retryAfterMs = allowed ? 0 : Math.max(0, resetAt - now);

    return {
      allowed,
      algorithm: "sliding-window-log",
      limit: this.limit,
      remaining,
      resetAt,
      retryAfterMs,
      timestamp: now,
      headers: buildHeaders(this.limit, remaining, resetAt, retryAfterMs, allowed),
      state: {
        logs: [...this.logs],
        count: this.logs.length,
        limit: this.limit,
        windowMs: this.windowMs,
      },
    };
  }

  consume(now = Date.now()): RateLimitDecision {
    this.prune(now);
    if (this.logs.length < this.limit) {
      this.logs.push(now);
      return this.makeDecision(true, now);
    }
    return this.makeDecision(false, now);
  }

  snapshot(now = Date.now()): RateLimitDecision {
    this.prune(now);
    return this.makeDecision(this.logs.length < this.limit, now);
  }

  updateConfig(config: RateLimitConfig) {
    if (config.limit !== undefined) {
      this.limit = Math.max(1, config.limit);
    }
    if (config.windowMs !== undefined) {
      this.windowMs = Math.max(1000, config.windowMs);
    }
  }

  reset() {
    this.logs = [];
  }

  getConfig(): Required<RateLimitConfig> {
    return {
      capacity: this.limit,
      refillRate: 0,
      leakRate: 0,
      limit: this.limit,
      windowMs: this.windowMs,
    };
  }
}

/**
 * 5. Sliding Window Counter
 * Estimates rolling count by weighting the previous window's count.
 */
export class SlidingWindowCounterLimiter implements RateLimiter {
  private limit: number;
  private windowMs: number;
  private currentWindowStart: number;
  private currentCount: number;
  private previousCount: number;

  constructor(config: RateLimitConfig = {}, now = Date.now()) {
    this.limit = Math.max(1, config.limit ?? 8);
    this.windowMs = Math.max(1000, config.windowMs ?? 10000);
    this.currentWindowStart = Math.floor(now / this.windowMs) * this.windowMs;
    this.currentCount = 0;
    this.previousCount = 0;
  }

  private syncWindows(now: number) {
    const newStart = Math.floor(now / this.windowMs) * this.windowMs;
    if (newStart === this.currentWindowStart) return;

    const windowsPassed = Math.floor((newStart - this.currentWindowStart) / this.windowMs);
    if (windowsPassed === 1) {
      this.previousCount = this.currentCount;
      this.currentCount = 0;
    } else {
      this.previousCount = 0;
      this.currentCount = 0;
    }
    this.currentWindowStart = newStart;
  }

  private estimate(now: number) {
    const elapsedMs = Math.max(0, now - this.currentWindowStart);
    const elapsedRatio = Math.min(1, elapsedMs / this.windowMs);
    const prevWeight = 1 - elapsedRatio;
    const weightedCount = this.previousCount * prevWeight + this.currentCount;
    return { elapsedMs, elapsedRatio, prevWeight, weightedCount };
  }

  private makeDecision(allowed: boolean, now: number): RateLimitDecision {
    const { elapsedMs, prevWeight, weightedCount } = this.estimate(now);
    const remaining = Math.max(0, Math.floor(this.limit - weightedCount));
    const resetAt = this.currentWindowStart + this.windowMs;
    const retryAfterMs = allowed
      ? 0
      : Math.max(
          50,
          this.previousCount > 0
            ? Math.ceil(((weightedCount + 1 - this.limit) / this.previousCount) * this.windowMs)
            : resetAt - now
        );

    return {
      allowed,
      algorithm: "sliding-window-counter",
      limit: this.limit,
      remaining,
      resetAt,
      retryAfterMs,
      timestamp: now,
      headers: buildHeaders(this.limit, remaining, resetAt, retryAfterMs, allowed),
      state: {
        currentCount: this.currentCount,
        previousCount: this.previousCount,
        prevWeight: Number(prevWeight.toFixed(3)),
        weightedCount: Number(weightedCount.toFixed(2)),
        limit: this.limit,
        windowStart: this.currentWindowStart,
        windowMs: this.windowMs,
        elapsedMs,
      },
    };
  }

  consume(now = Date.now()): RateLimitDecision {
    this.syncWindows(now);
    const { weightedCount } = this.estimate(now);
    if (weightedCount + 1 <= this.limit) {
      this.currentCount += 1;
      return this.makeDecision(true, now);
    }
    return this.makeDecision(false, now);
  }

  snapshot(now = Date.now()): RateLimitDecision {
    this.syncWindows(now);
    const { weightedCount } = this.estimate(now);
    return this.makeDecision(weightedCount + 1 <= this.limit, now);
  }

  updateConfig(config: RateLimitConfig) {
    if (config.limit !== undefined) {
      this.limit = Math.max(1, config.limit);
    }
    if (config.windowMs !== undefined) {
      this.windowMs = Math.max(1000, config.windowMs);
      this.currentWindowStart = Math.floor(Date.now() / this.windowMs) * this.windowMs;
    }
  }

  reset(now = Date.now()) {
    this.currentWindowStart = Math.floor(now / this.windowMs) * this.windowMs;
    this.currentCount = 0;
    this.previousCount = 0;
  }

  getConfig(): Required<RateLimitConfig> {
    return {
      capacity: this.limit,
      refillRate: 0,
      leakRate: 0,
      limit: this.limit,
      windowMs: this.windowMs,
    };
  }
}

export function createLimiter(algorithm: AlgorithmId, config?: RateLimitConfig): RateLimiter {
  switch (algorithm) {
    case "token-bucket":
      return new TokenBucketLimiter(config);
    case "leaky-bucket":
      return new LeakyBucketLimiter(config);
    case "fixed-window":
      return new FixedWindowLimiter(config);
    case "sliding-window-log":
      return new SlidingWindowLogLimiter(config);
    case "sliding-window-counter":
      return new SlidingWindowCounterLimiter(config);
  }
}
