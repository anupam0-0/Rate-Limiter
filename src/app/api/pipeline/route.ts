import { NextRequest, NextResponse } from "next/server";
import { createLimiter, type RateLimiter } from "@/lib/rate-limiters/engines";
import type { AlgorithmId } from "@/lib/rate-limiters/types";
import { LoadBalancerEngine } from "@/lib/load-balancers/engines";
import type { LoadBalancerId } from "@/lib/load-balancers/types";
import { CircuitBreakerEngine } from "@/lib/resilience/circuit-breaker";

interface PipelineState {
  rateAlgo: AlgorithmId;
  lbAlgo: LoadBalancerId;
  limiter: RateLimiter;
  lb: LoadBalancerEngine;
  cb: CircuitBreakerEngine;
  // Cache layer
  cacheEnabled: boolean;
  cacheValue: string | null;
  cacheExpiresAt: number;
  cacheTtlMs: number;
  cacheHits: number;
  cacheMisses: number;
  // Bulkhead
  bulkheadMax: number;
  bulkheadCompletions: number[];
  // Database
  dbQueries: number;
  dbErrors: number;
  dbLatencyMs: number;
}

const globalPipeline = globalThis as unknown as {
  __fullTrafficPipeline?: PipelineState;
};

function getPipeline(): PipelineState {
  if (!globalPipeline.__fullTrafficPipeline) {
    globalPipeline.__fullTrafficPipeline = {
      rateAlgo: "token-bucket",
      lbAlgo: "round-robin",
      limiter: createLimiter("token-bucket", { capacity: 12, refillRate: 3 }),
      lb: new LoadBalancerEngine("round-robin"),
      cb: new CircuitBreakerEngine(),
      cacheEnabled: true,
      cacheValue: null,
      cacheExpiresAt: 0,
      cacheTtlMs: 8000,
      cacheHits: 0,
      cacheMisses: 0,
      bulkheadMax: 6,
      bulkheadCompletions: [],
      dbQueries: 0,
      dbErrors: 0,
      dbLatencyMs: 45,
    };
  }
  return globalPipeline.__fullTrafficPipeline;
}

function buildSnapshot(p: PipelineState, now = Date.now()) {
  p.bulkheadCompletions = p.bulkheadCompletions.filter((t) => t > now);
  const remainingTtlMs = Math.max(0, p.cacheExpiresAt - now);
  return {
    rateAlgo: p.rateAlgo,
    lbAlgo: p.lbAlgo,
    rateLimit: p.limiter.snapshot(now),
    loadBalancer: p.lb.snapshot(now),
    circuitBreaker: p.cb.snapshot(now),
    cache: {
      enabled: p.cacheEnabled,
      value: remainingTtlMs > 0 ? p.cacheValue : null,
      remainingTtlMs,
      ttlMs: p.cacheTtlMs,
      hits: p.cacheHits,
      misses: p.cacheMisses,
    },
    bulkhead: {
      active: p.bulkheadCompletions.length,
      max: p.bulkheadMax,
    },
    database: {
      queries: p.dbQueries,
      errors: p.dbErrors,
      latencyMs: p.dbLatencyMs,
    },
  };
}

export async function GET() {
  return NextResponse.json(buildSnapshot(getPipeline()));
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}));
  const count = Math.min(12, Math.max(1, Number(body.count ?? 1)));
  const p = getPipeline();
  const now = Date.now();
  p.bulkheadCompletions = p.bulkheadCompletions.filter((t) => t > now);

  const traces = [];
  for (let i = 0; i < count; i++) {
    // 1. Edge Rate Limiter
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

    // 2. Cache Layer
    const cacheFresh = p.cacheEnabled && p.cacheExpiresAt > now && p.cacheValue;
    if (cacheFresh) {
      p.cacheHits += 1;
      traces.push({
        finalStatus: 200,
        stoppedAt: "cache",
        cacheHit: true,
        serverId: null,
        serverName: null,
        dbHit: false,
        message: `200 Cache HIT (${p.cacheValue}) — DB shielded`,
      });
      continue;
    }
    if (p.cacheEnabled) {
      p.cacheMisses += 1;
    }

    // 3. Load Balancer -> App Server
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

    // 4. Bulkhead Concurrency Check
    p.bulkheadCompletions = p.bulkheadCompletions.filter((t) => t > now);
    if (p.bulkheadCompletions.length >= p.bulkheadMax) {
      traces.push({
        finalStatus: 429,
        stoppedAt: "bulkhead",
        cacheHit: false,
        serverId: lbRes.serverId,
        serverName: lbRes.serverName,
        dbHit: false,
        message: `429 Bulkhead full (${p.bulkheadMax}/${p.bulkheadMax}) at ${lbRes.serverName}`,
      });
      continue;
    }
    p.bulkheadCompletions.push(now + 900);

    // 5. Circuit Breaker -> Database
    const cbRes = p.cb.execute(undefined, now);
    if (!cbRes.allowed) {
      traces.push({
        finalStatus: 503,
        stoppedAt: "circuit-breaker",
        cacheHit: false,
        serverId: lbRes.serverId,
        serverName: lbRes.serverName,
        dbHit: false,
        message: `503 Circuit OPEN — ${lbRes.serverName} fast-failed`,
      });
      continue;
    }

    // 6. Database Query
    p.dbQueries += 1;
    if (!cbRes.upstreamSuccess) {
      p.dbErrors += 1;
      traces.push({
        finalStatus: 502,
        stoppedAt: "database",
        cacheHit: false,
        serverId: lbRes.serverId,
        serverName: lbRes.serverName,
        dbHit: true,
        message: `502 DB error via ${lbRes.serverName} (${cbRes.stateAfter})`,
      });
      continue;
    }

    if (p.cacheEnabled) {
      p.cacheValue = `v${p.dbQueries}`;
      p.cacheExpiresAt = now + p.cacheTtlMs;
    }

    traces.push({
      finalStatus: 200,
      stoppedAt: "database",
      cacheHit: false,
      serverId: lbRes.serverId,
      serverName: lbRes.serverName,
      dbHit: true,
      message: `200 OK → ${lbRes.serverName} → DB (${p.dbLatencyMs}ms)`,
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
  if (typeof body.toggleHealth === "string") {
    p.lb.toggleServerHealth(body.toggleHealth);
  }
  if (typeof body.failureRate === "number") {
    p.cb.configure({ simulatedFailureRate: body.failureRate });
  }
  if (typeof body.cacheEnabled === "boolean") {
    p.cacheEnabled = body.cacheEnabled;
  }
  if (body.expireCache) {
    p.cacheExpiresAt = 0;
    p.cacheValue = null;
  }
  if (typeof body.bulkheadMax === "number") {
    p.bulkheadMax = Math.max(1, Math.min(12, body.bulkheadMax));
  }
  if (body.reset) {
    p.limiter.reset();
    p.lb.reset();
    p.cb.reset();
    p.cacheValue = null;
    p.cacheExpiresAt = 0;
    p.cacheHits = 0;
    p.cacheMisses = 0;
    p.bulkheadCompletions = [];
    p.dbQueries = 0;
    p.dbErrors = 0;
  }

  return NextResponse.json(buildSnapshot(p));
}
