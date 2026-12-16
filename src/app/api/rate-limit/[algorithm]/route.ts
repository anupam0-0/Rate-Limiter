import { NextRequest, NextResponse } from "next/server";
import { getLimiter, isValidAlgorithm } from "@/lib/rate-limiters/store";
import type { RateLimitConfig } from "@/lib/rate-limiters/types";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ algorithm: string }> }
) {
  const { algorithm } = await context.params;
  if (!isValidAlgorithm(algorithm)) {
    return NextResponse.json({ error: "Unknown algorithm" }, { status: 404 });
  }

  const clientKey = request.nextUrl.searchParams.get("key") ?? "playground";
  const limiter = getLimiter(algorithm, clientKey);
  const decision = limiter.snapshot();

  return NextResponse.json({
    decision,
    config: limiter.getConfig(),
  });
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ algorithm: string }> }
) {
  const { algorithm } = await context.params;
  if (!isValidAlgorithm(algorithm)) {
    return NextResponse.json({ error: "Unknown algorithm" }, { status: 404 });
  }

  const body = await request.json().catch(() => ({}));
  const clientKey = typeof body.key === "string" ? body.key : "playground";
  const count = Math.min(20, Math.max(1, Number(body.count ?? 1)));
  const limiter = getLimiter(algorithm, clientKey);

  const decisions = [];
  for (let i = 0; i < count; i++) {
    decisions.push(limiter.consume());
  }

  const last = decisions[decisions.length - 1];
  const anyAllowed = decisions.some((d) => d.allowed);
  const status = count === 1 ? (last.allowed ? 200 : 429) : anyAllowed ? 200 : 429;

  return NextResponse.json(
    {
      decision: last,
      decisions,
      config: limiter.getConfig(),
    },
    {
      status,
      headers: last.headers,
    }
  );
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ algorithm: string }> }
) {
  const { algorithm } = await context.params;
  if (!isValidAlgorithm(algorithm)) {
    return NextResponse.json({ error: "Unknown algorithm" }, { status: 404 });
  }

  const body = await request.json().catch(() => ({}));
  const clientKey = typeof body.key === "string" ? body.key : "playground";
  const limiter = getLimiter(algorithm, clientKey);

  if (body.config && typeof body.config === "object") {
    limiter.updateConfig(body.config as RateLimitConfig);
  }
  if (body.reset === true) {
    limiter.reset();
  }

  return NextResponse.json({
    decision: limiter.snapshot(),
    config: limiter.getConfig(),
  });
}
