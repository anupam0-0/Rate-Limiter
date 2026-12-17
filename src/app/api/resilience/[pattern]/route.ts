import { NextRequest, NextResponse } from "next/server";
import { CircuitBreakerEngine } from "@/lib/resilience/circuit-breaker";
import { ConsistentHashRing } from "@/lib/resilience/consistent-hash";
import { simulateRetryJitter, type JitterStrategy } from "@/lib/resilience/retry-jitter";
import { BulkheadEngine, type BulkheadPoolId } from "@/lib/resilience/bulkhead";

const globalResilience = globalThis as unknown as {
  __circuitBreaker?: CircuitBreakerEngine;
  __consistentHash?: ConsistentHashRing;
  __bulkhead?: BulkheadEngine;
};

function getCircuit() {
  if (!globalResilience.__circuitBreaker) {
    globalResilience.__circuitBreaker = new CircuitBreakerEngine();
  }
  return globalResilience.__circuitBreaker;
}

function getRing() {
  if (!globalResilience.__consistentHash) {
    globalResilience.__consistentHash = new ConsistentHashRing();
  }
  return globalResilience.__consistentHash;
}

function getBulkhead() {
  if (!globalResilience.__bulkhead) {
    globalResilience.__bulkhead = new BulkheadEngine();
  }
  return globalResilience.__bulkhead;
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ pattern: string }> }
) {
  const { pattern } = await context.params;
  switch (pattern) {
    case "circuit-breaker":
      return NextResponse.json({ snapshot: getCircuit().snapshot() });
    case "consistent-hash": {
      const key = request.nextUrl.searchParams.get("key") ?? undefined;
      return NextResponse.json(getRing().snapshot(key));
    }
    case "bulkhead":
      return NextResponse.json({ pools: getBulkhead().snapshot() });
    case "retry-jitter":
      return NextResponse.json(
        simulateRetryJitter({ strategy: "full-jitter" })
      );
    default:
      return NextResponse.json({ error: "Unknown pattern" }, { status: 404 });
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ pattern: string }> }
) {
  const { pattern } = await context.params;
  const body = await request.json().catch(() => ({}));

  switch (pattern) {
    case "circuit-breaker": {
      const count = Math.min(10, Math.max(1, Number(body.count ?? 1)));
      const forceFail =
        typeof body.forceFail === "boolean" ? body.forceFail : undefined;
      const cb = getCircuit();
      const decisions = [];
      for (let i = 0; i < count; i++) {
        decisions.push(cb.execute(forceFail));
      }
      const last = decisions[decisions.length - 1];
      return NextResponse.json(
        { decision: last, decisions, snapshot: last.snapshot },
        { status: last.status }
      );
    }
    case "consistent-hash": {
      const key = typeof body.key === "string" ? body.key : "user:101";
      const ring = getRing();
      const snap = ring.snapshot(key);
      const placement = ring.lookup(key, snap.ring);
      return NextResponse.json({ ...snap, placement });
    }
    case "retry-jitter": {
      const strategy = (body.strategy as JitterStrategy) ?? "full-jitter";
      const result = simulateRetryJitter({
        strategy,
        clients: Number(body.clients ?? 12),
        maxRetries: Number(body.maxRetries ?? 4),
        baseDelayMs: Number(body.baseDelayMs ?? 150),
        capDelayMs: Number(body.capDelayMs ?? 3000),
      });
      return NextResponse.json(result);
    }
    case "bulkhead": {
      const poolId = (body.poolId as BulkheadPoolId) ?? "auth";
      const count = Math.min(10, Math.max(1, Number(body.count ?? 1)));
      const bh = getBulkhead();
      const results = [];
      for (let i = 0; i < count; i++) {
        results.push(bh.acquire(poolId));
      }
      const last = results[results.length - 1];
      return NextResponse.json(
        { ...last, results },
        { status: last.allowed ? 200 : 429 }
      );
    }
    default:
      return NextResponse.json({ error: "Unknown pattern" }, { status: 404 });
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ pattern: string }> }
) {
  const { pattern } = await context.params;
  const body = await request.json().catch(() => ({}));

  switch (pattern) {
    case "circuit-breaker": {
      const cb = getCircuit();
      if (body.reset) cb.reset();
      if (body.config) cb.configure(body.config);
      return NextResponse.json({ snapshot: cb.snapshot() });
    }
    case "consistent-hash": {
      const ring = getRing();
      if (body.reset) ring.reset();
      if (body.shuffle) ring.shuffle();
      if (typeof body.toggleNode === "string") ring.toggleNode(body.toggleNode);
      if (typeof body.vnodes === "number") ring.setVnodes(body.vnodes);
      return NextResponse.json(ring.snapshot(body.key));
    }
    case "bulkhead": {
      const bh = getBulkhead();
      if (body.reset) bh.reset();
      if (body.poolId && body.config) {
        bh.configurePool(body.poolId as BulkheadPoolId, body.config);
      }
      return NextResponse.json({ pools: bh.snapshot() });
    }
    default:
      return NextResponse.json({ error: "Unknown pattern" }, { status: 404 });
  }
}
