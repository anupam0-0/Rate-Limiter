import { NextRequest, NextResponse } from "next/server";
import { getLoadBalancer, isValidLoadBalancer } from "@/lib/load-balancers/store";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ algorithm: string }> }
) {
  const { algorithm } = await context.params;
  if (!isValidLoadBalancer(algorithm)) {
    return NextResponse.json({ error: "Unknown load balancer" }, { status: 404 });
  }

  const key = request.nextUrl.searchParams.get("key") ?? "playground";
  const lb = getLoadBalancer(algorithm, key);
  return NextResponse.json(lb.snapshot());
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ algorithm: string }> }
) {
  const { algorithm } = await context.params;
  if (!isValidLoadBalancer(algorithm)) {
    return NextResponse.json({ error: "Unknown load balancer" }, { status: 404 });
  }

  const body = await request.json().catch(() => ({}));
  const key = typeof body.key === "string" ? body.key : "playground";
  const count = Math.min(20, Math.max(1, Number(body.count ?? 1)));
  const clientIp =
    typeof body.clientIp === "string" && body.clientIp.trim()
      ? body.clientIp.trim()
      : "192.168.1.42";

  const lb = getLoadBalancer(algorithm, key);
  const decisions = [];
  for (let i = 0; i < count; i++) {
    decisions.push(lb.route(clientIp));
  }

  const last = decisions[decisions.length - 1];
  return NextResponse.json(
    {
      decision: last,
      decisions,
      ...lb.snapshot(),
    },
    { status: last.allowed ? 200 : 503 }
  );
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ algorithm: string }> }
) {
  const { algorithm } = await context.params;
  if (!isValidLoadBalancer(algorithm)) {
    return NextResponse.json({ error: "Unknown load balancer" }, { status: 404 });
  }

  const body = await request.json().catch(() => ({}));
  const key = typeof body.key === "string" ? body.key : "playground";
  const lb = getLoadBalancer(algorithm, key);

  if (typeof body.toggleHealth === "string") {
    lb.toggleServerHealth(body.toggleHealth);
  }
  if (
    body.setWeight &&
    typeof body.setWeight.serverId === "string" &&
    typeof body.setWeight.weight === "number"
  ) {
    lb.setServerWeight(body.setWeight.serverId, body.setWeight.weight);
  }
  if (typeof body.powerOfTwo === "boolean") {
    lb.setPowerOfTwo(body.powerOfTwo);
  }
  if (body.reset === true) {
    lb.reset();
  }

  return NextResponse.json(lb.snapshot());
}
