import { NextRequest, NextResponse } from "next/server";
import { getCache, isValidCacheAlgorithm } from "@/lib/cache/store";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ algorithm: string }> }
) {
  const { algorithm } = await context.params;
  if (!isValidCacheAlgorithm(algorithm)) {
    return NextResponse.json({ error: "Unknown cache algorithm" }, { status: 404 });
  }

  const key = request.nextUrl.searchParams.get("key") ?? "playground";
  const cache = getCache(algorithm, key);
  return NextResponse.json({ snapshot: cache.snapshot() });
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ algorithm: string }> }
) {
  const { algorithm } = await context.params;
  if (!isValidCacheAlgorithm(algorithm)) {
    return NextResponse.json({ error: "Unknown cache algorithm" }, { status: 404 });
  }

  const body = await request.json().catch(() => ({}));
  const clientKey = typeof body.key === "string" ? body.key : "playground";
  const cache = getCache(algorithm, clientKey);

  const items: string[] = Array.isArray(body.keys)
    ? body.keys.map((k: unknown) => String(k))
    : [String(body.cacheKey ?? "A")];

  const results = items.map((k) => cache.access(k));
  const last = results[results.length - 1];

  return NextResponse.json({
    result: last,
    results,
    snapshot: last.snapshot,
  });
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ algorithm: string }> }
) {
  const { algorithm } = await context.params;
  if (!isValidCacheAlgorithm(algorithm)) {
    return NextResponse.json({ error: "Unknown cache algorithm" }, { status: 404 });
  }

  const body = await request.json().catch(() => ({}));
  const clientKey = typeof body.key === "string" ? body.key : "playground";
  const cache = getCache(algorithm, clientKey);

  if (typeof body.capacity === "number") {
    cache.setCapacity(body.capacity);
  }
  if (body.reset === true) {
    cache.reset();
  }

  return NextResponse.json({ snapshot: cache.snapshot() });
}
