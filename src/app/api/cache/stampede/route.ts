import { NextRequest, NextResponse } from "next/server";

export type StampedeMode = "unprotected" | "singleflight" | "singleflight-xfetch";

interface StampedeState {
  cacheValue: string | null;
  expiresAt: number;
  ttlMs: number;
  dbQueries: number;
  coalescedHits: number;
  cacheHits: number;
  earlyRefreshes: number;
}

const globalStampede = globalThis as unknown as {
  __stampedeState?: StampedeState;
};

function getState(): StampedeState {
  if (!globalStampede.__stampedeState) {
    globalStampede.__stampedeState = {
      cacheValue: null,
      expiresAt: 0,
      ttlMs: 8000,
      dbQueries: 0,
      coalescedHits: 0,
      cacheHits: 0,
      earlyRefreshes: 0,
    };
  }
  return globalStampede.__stampedeState;
}

export async function GET() {
  const s = getState();
  const now = Date.now();
  const remainingTtlMs = Math.max(0, s.expiresAt - now);
  return NextResponse.json({
    ...s,
    remainingTtlMs,
    isExpired: remainingTtlMs === 0,
  });
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}));
  const mode = (body.mode as StampedeMode) ?? "singleflight";
  const callers = Math.min(30, Math.max(1, Number(body.callers ?? 20)));
  const s = getState();
  const now = Date.now();
  const remainingTtlMs = Math.max(0, s.expiresAt - now);
  const expired = remainingTtlMs === 0;

  let dbQueriesThisWave = 0;
  let coalescedThisWave = 0;
  let cacheHitsThisWave = 0;
  let earlyRefreshTriggered = false;

  const outcomes: Array<{
    callerId: number;
    path: "cache-hit" | "coalesced" | "db-query" | "xfetch-refresh";
    latencyMs: number;
  }> = [];

  if (!expired && mode === "singleflight-xfetch" && remainingTtlMs < s.ttlMs * 0.25) {
    // Probabilistic early expiration (XFetch): 1 caller refreshes in background before expiry
    earlyRefreshTriggered = true;
    s.earlyRefreshes += 1;
    s.dbQueries += 1;
    dbQueriesThisWave = 1;
    s.cacheValue = `v${s.dbQueries}`;
    s.expiresAt = now + s.ttlMs;

    for (let i = 1; i <= callers; i++) {
      if (i === 1) {
        outcomes.push({ callerId: i, path: "xfetch-refresh", latencyMs: 180 });
      } else {
        s.cacheHits += 1;
        cacheHitsThisWave += 1;
        outcomes.push({ callerId: i, path: "cache-hit", latencyMs: 2 });
      }
    }
  } else if (!expired) {
    for (let i = 1; i <= callers; i++) {
      s.cacheHits += 1;
      cacheHitsThisWave += 1;
      outcomes.push({ callerId: i, path: "cache-hit", latencyMs: 2 });
    }
  } else if (mode === "unprotected") {
    // Cache stampede: all concurrent callers miss and hit the DB simultaneously
    for (let i = 1; i <= callers; i++) {
      s.dbQueries += 1;
      dbQueriesThisWave += 1;
      outcomes.push({ callerId: i, path: "db-query", latencyMs: 220 + i * 8 });
    }
    s.cacheValue = `v${s.dbQueries}`;
    s.expiresAt = now + s.ttlMs;
  } else {
    // Singleflight: 1 caller hits DB, remaining callers coalesce onto the in-flight promise
    s.dbQueries += 1;
    dbQueriesThisWave = 1;
    outcomes.push({ callerId: 1, path: "db-query", latencyMs: 190 });
    for (let i = 2; i <= callers; i++) {
      s.coalescedHits += 1;
      coalescedThisWave += 1;
      outcomes.push({ callerId: i, path: "coalesced", latencyMs: 192 });
    }
    s.cacheValue = `v${s.dbQueries}`;
    s.expiresAt = now + s.ttlMs;
  }

  return NextResponse.json({
    mode,
    callers,
    dbQueriesThisWave,
    coalescedThisWave,
    cacheHitsThisWave,
    earlyRefreshTriggered,
    outcomes,
    state: {
      ...s,
      remainingTtlMs: Math.max(0, s.expiresAt - Date.now()),
      isExpired: false,
    },
  });
}

export async function PATCH(request: NextRequest) {
  const body = await request.json().catch(() => ({}));
  const s = getState();

  if (body.expireNow) {
    s.expiresAt = 0;
    s.cacheValue = null;
  }
  if (typeof body.ttlMs === "number") {
    s.ttlMs = Math.max(3000, Math.min(20000, body.ttlMs));
  }
  if (body.reset) {
    s.cacheValue = null;
    s.expiresAt = 0;
    s.dbQueries = 0;
    s.coalescedHits = 0;
    s.cacheHits = 0;
    s.earlyRefreshes = 0;
  }

  const remainingTtlMs = Math.max(0, s.expiresAt - Date.now());
  return NextResponse.json({
    ...s,
    remainingTtlMs,
    isExpired: remainingTtlMs === 0,
  });
}
