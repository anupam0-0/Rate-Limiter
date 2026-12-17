import { NextRequest, NextResponse } from "next/server";
import { createLimiter, type RateLimiter } from "@/lib/rate-limiters/engines";
import type { AlgorithmId } from "@/lib/rate-limiters/types";
import { LoadBalancerEngine } from "@/lib/load-balancers/engines";
import type { LoadBalancerId } from "@/lib/load-balancers/types";
import { createCache, type CacheEngine } from "@/lib/cache/engines";
import type {
  CacheAlgorithmId,
  CacheInvalidationMode,
  CachePatternMode,
  StampedeMode,
} from "@/lib/cache/types";
import { CircuitBreakerEngine } from "@/lib/resilience/circuit-breaker";
import type { JitterStrategy } from "@/lib/resilience/retry-jitter";

interface PipelineState {
  rateAlgo: AlgorithmId;
  lbAlgo: LoadBalancerId;
  cacheAlgo: CacheAlgorithmId;
  cachePattern: CachePatternMode;
  cacheInvalidation: CacheInvalidationMode;
  stampedeMode: StampedeMode;
  retryStrategy: JitterStrategy;
  limiter: RateLimiter;
  lb: LoadBalancerEngine;
  cache: CacheEngine;
  cb: CircuitBreakerEngine;
  rateLimiterEnabled: boolean;
  cacheEnabled: boolean;
  lbEnabled: boolean;
  resilienceEnabled: boolean;
  cacheKey: string;
  cacheVersion: number;
  cacheExpiresAt: number;
  cacheTtlMs: number;
  bulkheadMax: number;
  bulkheadCompletions: number[];
  dbQueries: number;
  dbErrors: number;
  dbLatencyMs: number;
  dbVersion: number;
  retriesUsed: number;
}

const globalPipeline = globalThis as unknown as {
  __fullTrafficPipeline?: PipelineState;
};

function getPipeline(): PipelineState {
  if (
    !globalPipeline.__fullTrafficPipeline ||
    !globalPipeline.__fullTrafficPipeline.cache ||
    !globalPipeline.__fullTrafficPipeline.cachePattern
  ) {
    globalPipeline.__fullTrafficPipeline = {
      rateAlgo: "token-bucket",
      lbAlgo: "round-robin",
      cacheAlgo: "lru",
      cachePattern: "cache-aside",
      cacheInvalidation: "ttl",
      stampedeMode: "singleflight",
      retryStrategy: "full-jitter",
      limiter: createLimiter("token-bucket", { capacity: 12, refillRate: 3 }),
      lb: new LoadBalancerEngine("round-robin"),
      cache: createCache("lru", 4),
      cb: new CircuitBreakerEngine(),
      rateLimiterEnabled: true,
      cacheEnabled: true,
      lbEnabled: true,
      resilienceEnabled: true,
      cacheKey: "item:A",
      cacheVersion: 1,
      cacheExpiresAt: 0,
      cacheTtlMs: 8000,
      bulkheadMax: 6,
      bulkheadCompletions: [],
      dbQueries: 0,
      dbErrors: 0,
      dbLatencyMs: 45,
      dbVersion: 1,
      retriesUsed: 0,
    };
  }
  if (typeof globalPipeline.__fullTrafficPipeline.rateLimiterEnabled !== "boolean") {
    globalPipeline.__fullTrafficPipeline.rateLimiterEnabled = true;
  }
  if (typeof globalPipeline.__fullTrafficPipeline.lbEnabled !== "boolean") {
    globalPipeline.__fullTrafficPipeline.lbEnabled = true;
  }
  if (typeof globalPipeline.__fullTrafficPipeline.resilienceEnabled !== "boolean") {
    globalPipeline.__fullTrafficPipeline.resilienceEnabled = true;
  }
  return globalPipeline.__fullTrafficPipeline;
}

function buildSnapshot(p: PipelineState, now = Date.now()) {
  p.bulkheadCompletions = p.bulkheadCompletions.filter((t) => t > now);
  const remainingTtlMs = Math.max(0, p.cacheExpiresAt - now);
  const cacheSnap = p.cache.snapshot();
  return {
    rateLimiterEnabled: p.rateLimiterEnabled,
    lbEnabled: p.lbEnabled,
    resilienceEnabled: p.resilienceEnabled,
    rateAlgo: p.rateAlgo,
    lbAlgo: p.lbAlgo,
    cacheAlgo: p.cacheAlgo,
    cachePattern: p.cachePattern,
    cacheInvalidation: p.cacheInvalidation,
    stampedeMode: p.stampedeMode,
    retryStrategy: p.retryStrategy,
    cacheKey: p.cacheKey,
    rateLimit: p.limiter.snapshot(now),
    loadBalancer: p.lb.snapshot(now),
    circuitBreaker: p.cb.snapshot(now),
    cache: {
      enabled: p.cacheEnabled,
      algo: p.cacheAlgo,
      value: remainingTtlMs > 0 ? `v${p.cacheVersion}` : null,
      remainingTtlMs,
      ttlMs: p.cacheTtlMs,
      hits: cacheSnap.hits,
      misses: cacheSnap.misses,
      hitRate: cacheSnap.hitRate,
      slots: cacheSnap.slots,
      stale: remainingTtlMs > 0 && p.cacheVersion !== p.dbVersion,
    },
    bulkhead: {
      active: p.bulkheadCompletions.length,
      max: p.bulkheadMax,
    },
    database: {
      queries: p.dbQueries,
      errors: p.dbErrors,
      latencyMs: p.dbLatencyMs,
      version: p.dbVersion,
    },
    retriesUsed: p.retriesUsed,
  };
}

export async function GET() {
  return NextResponse.json(buildSnapshot(getPipeline()));
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}));
  const count = Math.min(12, Math.max(1, Number(body.count ?? 1)));
  const operation = body.operation === "write" ? "write" : "read";
  const p = getPipeline();
  if (typeof body.cacheKey === "string" && body.cacheKey.trim()) {
    p.cacheKey = body.cacheKey.trim();
  }
  const now = Date.now();
  p.bulkheadCompletions = p.bulkheadCompletions.filter((t) => t > now);

  if (operation === "write") {
    p.dbVersion += 1;
    p.dbQueries += 1;
    let msg = `Write DB→v${p.dbVersion}`;

    if (p.cachePattern === "write-through" || p.cacheInvalidation === "write-through") {
      p.cacheVersion = p.dbVersion;
      p.cacheExpiresAt = now + p.cacheTtlMs;
      p.cache.access(p.cacheKey, now);
      msg += ` + Cache updated (${p.cachePattern})`;
    } else if (p.cachePattern === "write-behind") {
      p.cacheVersion = p.dbVersion;
      p.cacheExpiresAt = now + p.cacheTtlMs;
      msg = `Write Cache→v${p.dbVersion} (Write-Behind async DB flush)`;
    } else if (
      p.cacheInvalidation === "purge" ||
      p.cacheInvalidation === "surrogate-tag" ||
      p.cachePattern === "cache-aside"
    ) {
      p.cache.reset();
      p.cacheExpiresAt = 0;
      msg += ` + Cache purged (${p.cacheInvalidation})`;
    } else {
      msg += ` (Cache left at v${p.cacheVersion} until TTL)`;
    }

    return NextResponse.json({
      traces: [
        {
          finalStatus: 200,
          stoppedAt: "write",
          cacheHit: false,
          serverId: null,
          serverName: null,
          dbHit: true,
          message: msg,
        },
      ],
      ...buildSnapshot(p, now),
    });
  }

  const traces = [];
  let singleflightCoalesced = false;

  for (let i = 0; i < count; i++) {
    // 1. Edge Rate Limiter
    if (p.rateLimiterEnabled) {
      const rl = p.limiter.consume(now);
      if (!rl.allowed) {
        traces.push({
          finalStatus: 429,
          stoppedAt: "rate-limiter",
          cacheHit: false,
          serverId: null,
          serverName: null,
          dbHit: false,
          message: `429 Blocked by ${p.rateAlgo}`,
        });
        continue;
      }
    }

    // 2. Cache Layer + Stampede Protection
    if (p.cacheEnabled) {
      if (p.cacheExpiresAt > 0 && p.cacheExpiresAt <= now) {
        p.cache.reset();
        p.cacheExpiresAt = 0;
      }

      const rem = Math.max(0, p.cacheExpiresAt - now);
      if (
        p.stampedeMode === "singleflight-xfetch" &&
        rem > 0 &&
        rem < p.cacheTtlMs * 0.25 &&
        !singleflightCoalesced
      ) {
        singleflightCoalesced = true;
        p.cacheExpiresAt = now + p.cacheTtlMs;
      }

      const cacheRes = p.cache.access(p.cacheKey, now);
      if (cacheRes.hit && p.cacheExpiresAt > now) {
        traces.push({
          finalStatus: 200,
          stoppedAt: "cache",
          cacheHit: true,
          serverId: null,
          serverName: null,
          dbHit: false,
          message: `200 ${p.cacheAlgo.toUpperCase()} HIT (v${p.cacheVersion}) — DB shielded`,
        });
        continue;
      }

      if (p.stampedeMode !== "unprotected" && singleflightCoalesced) {
        traces.push({
          finalStatus: 200,
          stoppedAt: "cache",
          cacheHit: true,
          serverId: null,
          serverName: null,
          dbHit: false,
          message: `200 Singleflight coalesced (${p.cacheKey})`,
        });
        continue;
      }
      if (p.stampedeMode !== "unprotected") {
        singleflightCoalesced = true;
      }
    }

    // 3. Load Balancer -> App Server
    let serverId: string | null = null;
    let serverName = "Direct";
    if (p.lbEnabled) {
      const lbRes = p.lb.route("192.168.1.42", now);
      if (!lbRes.allowed || !lbRes.serverId) {
        traces.push({
          finalStatus: 503,
          stoppedAt: "load-balancer",
          cacheHit: false,
          serverId: null,
          serverName: null,
          dbHit: false,
          message: "503 No healthy App Servers available",
        });
        continue;
      }
      serverId = lbRes.serverId;
      serverName = lbRes.serverName ?? lbRes.serverId;
    }

    // 4. Bulkhead Concurrency Check + 5. Circuit Breaker + Retry/Jitter
    let upstreamSuccess = true;
    if (p.resilienceEnabled) {
      p.bulkheadCompletions = p.bulkheadCompletions.filter((t) => t > now);
      if (p.bulkheadCompletions.length >= p.bulkheadMax) {
        traces.push({
          finalStatus: 429,
          stoppedAt: "bulkhead",
          cacheHit: false,
          serverId,
          serverName,
          dbHit: false,
          message: `429 Bulkhead full (${p.bulkheadMax}/${p.bulkheadMax}) at ${serverName}`,
        });
        continue;
      }
      p.bulkheadCompletions.push(now + 900);

      let cbRes = p.cb.execute(undefined, now);
      if (cbRes.allowed && !cbRes.upstreamSuccess && p.retryStrategy !== "none") {
        p.retriesUsed += 1;
        cbRes = p.cb.execute(undefined, now);
      }

      if (!cbRes.allowed) {
        traces.push({
          finalStatus: 503,
          stoppedAt: "circuit-breaker",
          cacheHit: false,
          serverId,
          serverName,
          dbHit: false,
          message: `503 Circuit OPEN — ${serverName} fast-failed`,
        });
        continue;
      }
      upstreamSuccess = cbRes.upstreamSuccess;
    } else {
      const failRate = p.cb.snapshot(now).simulatedFailureRate;
      upstreamSuccess = Math.random() * 100 >= failRate;
    }

    // 6. Database Query
    p.dbQueries += 1;
    if (!upstreamSuccess) {
      p.dbErrors += 1;
      traces.push({
        finalStatus: 502,
        stoppedAt: "database",
        cacheHit: false,
        serverId,
        serverName,
        dbHit: true,
        message: `502 DB error via ${serverName} (${p.resilienceEnabled ? p.retryStrategy : "no-resilience"})`,
      });
      continue;
    }

    if (p.cacheEnabled) {
      p.cacheVersion = p.dbVersion;
      p.cacheExpiresAt = now + p.cacheTtlMs;
    }

    traces.push({
      finalStatus: 200,
      stoppedAt: "database",
      cacheHit: false,
      serverId,
      serverName,
      dbHit: true,
      message: `200 OK → ${serverName} → DB v${p.dbVersion}${p.cacheEnabled ? ` (${p.cachePattern})` : ""}`,
    });
  }

  const last = traces[traces.length - 1];
  return NextResponse.json(
    {
      traces,
      ...buildSnapshot(p),
    },
    { status: last.finalStatus }
  );
}

export async function PATCH(request: NextRequest) {
  const body = await request.json().catch(() => ({}));
  const p = getPipeline();

  if (body.rateAlgo && body.rateAlgo !== p.rateAlgo) {
    p.rateAlgo = body.rateAlgo as AlgorithmId;
    p.limiter = createLimiter(p.rateAlgo, { capacity: 12, refillRate: 3 });
  }
  if (body.lbAlgo && body.lbAlgo !== p.lbAlgo) {
    p.lbAlgo = body.lbAlgo as LoadBalancerId;
    p.lb = new LoadBalancerEngine(p.lbAlgo);
  }
  if (body.cacheAlgo && body.cacheAlgo !== p.cacheAlgo) {
    p.cacheAlgo = body.cacheAlgo as CacheAlgorithmId;
    p.cache = createCache(p.cacheAlgo, 4);
    p.cacheExpiresAt = 0;
  }
  if (body.cachePattern) p.cachePattern = body.cachePattern as CachePatternMode;
  if (body.cacheInvalidation) p.cacheInvalidation = body.cacheInvalidation as CacheInvalidationMode;
  if (body.stampedeMode) p.stampedeMode = body.stampedeMode as StampedeMode;
  if (body.retryStrategy) p.retryStrategy = body.retryStrategy as JitterStrategy;
  if (typeof body.cacheKey === "string") p.cacheKey = body.cacheKey;
  if (typeof body.toggleHealth === "string") p.lb.toggleServerHealth(body.toggleHealth);
  if (typeof body.failureRate === "number") p.cb.configure({ simulatedFailureRate: body.failureRate });
  if (typeof body.rateLimiterEnabled === "boolean") p.rateLimiterEnabled = body.rateLimiterEnabled;
  if (typeof body.cacheEnabled === "boolean") p.cacheEnabled = body.cacheEnabled;
  if (typeof body.lbEnabled === "boolean") p.lbEnabled = body.lbEnabled;
  if (typeof body.resilienceEnabled === "boolean") p.resilienceEnabled = body.resilienceEnabled;
  if (body.expireCache) {
    p.cache.reset();
    p.cacheExpiresAt = 0;
  }
  if (typeof body.bulkheadMax === "number") {
    p.bulkheadMax = Math.max(1, Math.min(12, body.bulkheadMax));
  }
  if (body.reset) {
    p.rateLimiterEnabled = true;
    p.cacheEnabled = true;
    p.lbEnabled = true;
    p.resilienceEnabled = true;
    p.limiter.reset();
    p.lb.reset();
    p.cache.reset();
    p.cb.reset();
    p.cacheExpiresAt = 0;
    p.cacheVersion = 1;
    p.dbVersion = 1;
    p.bulkheadCompletions = [];
    p.dbQueries = 0;
    p.dbErrors = 0;
    p.retriesUsed = 0;
  }

  return NextResponse.json(buildSnapshot(p));
}
