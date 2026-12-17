"use client";

import * as React from "react";

import { AnimatedBeam } from "@/components/ui/animated-beam";
import type { BackendServer } from "@/lib/load-balancers/types";
import type { CircuitState } from "@/lib/resilience/circuit-breaker";

export interface LastPipelineTrace {
  finalStatus: number;
  stoppedAt: string;
  cacheHit: boolean;
  serverId: string | null;
  dbHit: boolean;
}

interface PipelineDiagramProps {
  rateLimiterEnabled: boolean;
  rateRemaining: number;
  rateLimit: number;
  cacheEnabled: boolean;
  cacheValue: string | null;
  lbEnabled: boolean;
  resilienceEnabled: boolean;
  circuitState: CircuitState;
  bulkheadActive: number;
  bulkheadMax: number;
  servers: BackendServer[];
  dbQueries: number;
  dbErrors: number;
  lastTrace: LastPipelineTrace | null;
  pulseKey: number;
}

type StageKey =
  | "client"
  | "rl"
  | "cache"
  | "lb"
  | "backend"
  | "servers"
  | "db";

const NODE_WIDTH: Record<StageKey, number> = {
  client: 84,
  rl: 112,
  cache: 104,
  lb: 132,
  backend: 120,
  servers: 112,
  db: 120,
};

export function PipelineDiagram({
  rateLimiterEnabled,
  rateRemaining,
  rateLimit,
  cacheEnabled,
  cacheValue,
  lbEnabled,
  resilienceEnabled,
  circuitState,
  bulkheadActive,
  bulkheadMax,
  servers,
  dbQueries,
  dbErrors,
  lastTrace,
  pulseKey,
}: PipelineDiagramProps) {
  const blockedAtRL = lastTrace?.stoppedAt === "rate-limiter";
  const cacheHit = lastTrace?.stoppedAt === "cache";
  const reachedLB =
    lastTrace !== null &&
    !blockedAtRL &&
    !cacheHit &&
    (lbEnabled || resilienceEnabled || lastTrace.dbHit);
  const reachedDB = lastTrace?.dbHit ?? false;
  const isError =
    lastTrace !== null &&
    (lastTrace.finalStatus === 429 ||
      lastTrace.finalStatus === 502 ||
      lastTrace.finalStatus === 503);

  const containerRef = React.useRef<HTMLDivElement>(null);
  const clientRef = React.useRef<SVGRectElement>(null);
  const rlRef = React.useRef<SVGRectElement>(null);
  const cacheRef = React.useRef<SVGRectElement>(null);
  const lbRef = React.useRef<SVGRectElement>(null);
  const backendRef = React.useRef<SVGRectElement>(null);
  const serverRefs = React.useRef<(SVGRectElement | null)[]>([]);
  const dbRef = React.useRef<SVGRectElement>(null);

  const targetServerIdx = lastTrace?.serverId
    ? servers.findIndex((s) => s.id === lastTrace.serverId)
    : -1;
  const targetServerRef = React.useMemo(
    () => ({
      get current() {
        return targetServerIdx >= 0
          ? (serverRefs.current[targetServerIdx] ?? null)
          : null;
      },
    }),
    [targetServerIdx]
  );

  // Build active stage sequence dynamically
  const stages: StageKey[] = ["client"];
  if (rateLimiterEnabled) stages.push("rl");
  if (cacheEnabled) stages.push("cache");
  if (lbEnabled) {
    stages.push("lb", "servers");
  } else {
    stages.push("backend");
  }
  stages.push("db");

  const totalWidth = stages.reduce((sum, s) => sum + NODE_WIDTH[s], 0);
  const marginX = 16;
  const usableWidth = 940 - marginX * 2;
  const gap = stages.length > 1 ? (usableWidth - totalWidth) / (stages.length - 1) : 0;

  const xPos: Partial<Record<StageKey, number>> = {};
  let cursor = marginX;
  for (const s of stages) {
    xPos[s] = cursor;
    cursor += NODE_WIDTH[s] + gap;
  }

  // Sequential step timer
  const [stepState, setStepState] = React.useState({ key: 0, value: 0 });
  const step =
    pulseKey === 0 || !lastTrace
      ? 0
      : stepState.key === pulseKey
      ? stepState.value
      : 1;

  React.useEffect(() => {
    if (pulseKey === 0 || !lastTrace) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    for (let i = 2; i <= stages.length; i++) {
      timers.push(
        setTimeout(() => setStepState({ key: pulseKey, value: i }), (i - 1) * 1400)
      );
    }
    return () => {
      timers.forEach(clearTimeout);
    };
  }, [pulseKey, lastTrace, stages.length]);

  const refFor = (key: StageKey): React.RefObject<Element | null> => {
    switch (key) {
      case "client":
        return clientRef;
      case "rl":
        return rlRef;
      case "cache":
        return cacheRef;
      case "lb":
        return lbRef;
      case "backend":
        return backendRef;
      case "servers":
        return targetServerRef;
      case "db":
        return dbRef;
    }
  };

  // Determine how far the request progressed along `stages`
  const stopIdx = (() => {
    if (!lastTrace) return -1;
    if (blockedAtRL) return stages.indexOf("rl");
    if (cacheHit) return stages.indexOf("cache");
    if (lastTrace.stoppedAt === "load-balancer") return stages.indexOf("lb");
    if (
      (lastTrace.stoppedAt === "circuit-breaker" ||
        lastTrace.stoppedAt === "bulkhead") &&
      !lbEnabled
    ) {
      return stages.indexOf("backend");
    }
    if (
      lastTrace.stoppedAt === "circuit-breaker" ||
      lastTrace.stoppedAt === "bulkhead"
    ) {
      return stages.indexOf("servers");
    }
    return stages.length - 1;
  })();

  const serverY = [32, 86, 140, 194];
  const centerY = 121;

  const clientX = xPos.client ?? 16;
  const cacheX = xPos.cache ?? 0;

  return (
    <div
      ref={containerRef}
      className="relative w-full rounded-xl border bg-muted/15 p-3 overflow-x-auto"
    >
      <svg
        viewBox="0 0 940 250"
        className="w-full min-w-[700px] h-auto overflow-visible"
        role="img"
        aria-label="End-to-End Traffic Pipeline Architecture"
      >
        <defs>
          <marker
            id="p-arrow-ok"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="4.5"
            markerHeight="4.5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#10b981" />
          </marker>
          <marker
            id="p-arrow-err"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="4.5"
            markerHeight="4.5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#ef4444" />
          </marker>
          <marker
            id="p-arrow-sky"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="4.5"
            markerHeight="4.5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#38bdf8" />
          </marker>
          <marker
            id="p-arrow-muted"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="4.5"
            markerHeight="4.5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="currentColor" opacity="0.3" />
          </marker>
        </defs>

        {/* Connecting Edges between sequential non-server nodes */}
        {stages.map((fromKey, idx) => {
          const toKey = stages[idx + 1];
          if (!toKey || fromKey === "lb" || fromKey === "servers") return null;

          const x1 = (xPos[fromKey] ?? 0) + NODE_WIDTH[fromKey];
          const x2 = (xPos[toKey] ?? 0) - 4;
          const reachedEdge = lastTrace !== null && stopIdx >= idx + 1;
          const active = reachedEdge && step >= idx + 1;
          const edgeIsErr =
            active &&
            ((toKey === "rl" && blockedAtRL) ||
              (toKey === "db" && isError) ||
              (toKey === "backend" && isError));
          const edgeIsOk =
            active && !edgeIsErr && (toKey === "cache" && cacheHit ? true : toKey === "db" && !isError);

          return (
            <line
              key={`edge-${fromKey}-${toKey}`}
              x1={x1}
              y1={centerY}
              x2={x2}
              y2={centerY}
              stroke={
                edgeIsErr
                  ? "#ef4444"
                  : edgeIsOk
                  ? "#10b981"
                  : active
                  ? "#38bdf8"
                  : "currentColor"
              }
              strokeOpacity={active ? 1 : 0.25}
              strokeWidth={active ? 1.5 : 1}
              markerEnd={
                edgeIsErr
                  ? "url(#p-arrow-err)"
                  : edgeIsOk
                  ? "url(#p-arrow-ok)"
                  : active
                  ? "url(#p-arrow-sky)"
                  : "url(#p-arrow-muted)"
              }
            />
          );
        })}

        {/* 1. Client */}
        <g transform={`translate(${clientX}, 85)`}>
          <rect
            ref={clientRef}
            width={NODE_WIDTH.client}
            height="72"
            rx="10"
            fill="var(--card)"
            stroke="var(--border)"
            strokeWidth="1.5"
          />
          <text x="42" y="32" textAnchor="middle" className="fill-foreground text-[12px] font-semibold">
            Client
          </text>
          <text x="42" y="50" textAnchor="middle" className="fill-muted-foreground text-[10px] font-mono">
            HTTP Req
          </text>
        </g>

        {/* 2. Rate Limiter */}
        {rateLimiterEnabled && xPos.rl !== undefined && (
          <g transform={`translate(${xPos.rl}, 85)`}>
            <rect
              ref={rlRef}
              width={NODE_WIDTH.rl}
              height="72"
              rx="10"
              fill="var(--card)"
              stroke={blockedAtRL ? "#ef4444" : "var(--border)"}
              strokeWidth={blockedAtRL ? "2" : "1.5"}
            />
            <text x="56" y="28" textAnchor="middle" className="fill-foreground text-[11px] font-semibold">
              Rate Limiter
            </text>
            <text x="56" y="46" textAnchor="middle" className="fill-emerald-500 text-[11px] font-mono font-bold">
              {rateRemaining}/{rateLimit}
            </text>
            <text x="56" y="61" textAnchor="middle" className="fill-muted-foreground text-[9px] font-mono">
              {blockedAtRL ? "429 BLOCKED" : "Edge Gate"}
            </text>
          </g>
        )}

        {/* 3. Cache */}
        {cacheEnabled && xPos.cache !== undefined && (
          <>
            <g transform={`translate(${cacheX}, 85)`}>
              <rect
                ref={cacheRef}
                width={NODE_WIDTH.cache}
                height="72"
                rx="10"
                fill="var(--card)"
                stroke={cacheHit ? "#10b981" : "var(--border)"}
                strokeWidth={cacheHit ? "2" : "1.5"}
              />
              <text x="52" y="28" textAnchor="middle" className="fill-foreground text-[11px] font-semibold">
                Cache
              </text>
              <text x="52" y="46" textAnchor="middle" className="fill-emerald-400 text-[11px] font-mono font-bold">
                {cacheValue ?? "MISS"}
              </text>
              <text x="52" y="61" textAnchor="middle" className="fill-muted-foreground text-[9px] font-mono">
                {cacheHit ? "200 HIT" : "TTL Layer"}
              </text>
            </g>

            {/* Cache HIT short-circuit arc back to Client */}
            {(() => {
              const cacheIdx = stages.indexOf("cache");
              const hitActive = cacheHit && step >= cacheIdx + 1;
              const startX = cacheX + NODE_WIDTH.cache / 2;
              const endX = clientX + NODE_WIDTH.client / 2;
              const midX = (startX + endX) / 2;
              return (
                <>
                  <path
                    d={`M ${startX} 85 Q ${midX} 16 ${endX} 85`}
                    fill="none"
                    stroke={hitActive ? "#10b981" : "currentColor"}
                    strokeOpacity={hitActive ? 0.95 : 0.14}
                    strokeWidth={hitActive ? 1.5 : 1}
                    strokeDasharray="4 3"
                    markerEnd={hitActive ? "url(#p-arrow-ok)" : "url(#p-arrow-muted)"}
                  />
                  <text
                    x={midX}
                    y="26"
                    textAnchor="middle"
                    className={`text-[9px] font-mono ${
                      hitActive ? "fill-emerald-500 font-bold" : "fill-muted-foreground"
                    }`}
                  >
                    Cache HIT (fast return)
                  </text>
                </>
              );
            })()}
          </>
        )}

        {/* 4. Load Balancer (+ optional CB & Bulkhead) */}
        {lbEnabled && xPos.lb !== undefined && xPos.servers !== undefined && (
          <>
            <g transform={`translate(${xPos.lb}, ${resilienceEnabled ? 72 : 85})`}>
              <rect
                ref={lbRef}
                width={NODE_WIDTH.lb}
                height={resilienceEnabled ? 98 : 72}
                rx="10"
                fill="var(--card)"
                stroke={
                  lastTrace?.stoppedAt === "circuit-breaker" ||
                  lastTrace?.stoppedAt === "bulkhead" ||
                  lastTrace?.stoppedAt === "load-balancer"
                    ? "#ef4444"
                    : "var(--border)"
                }
                strokeWidth="1.5"
              />
              <text x="66" y="24" textAnchor="middle" className="fill-foreground text-[11px] font-semibold">
                Load Balancer
              </text>
              {resilienceEnabled ? (
                <>
                  <text x="66" y="44" textAnchor="middle" className="fill-sky-400 text-[10px] font-mono">
                    CB: {circuitState}
                  </text>
                  <text x="66" y="62" textAnchor="middle" className="fill-amber-400 text-[10px] font-mono">
                    Bulkhead: {bulkheadActive}/{bulkheadMax}
                  </text>
                  <text x="66" y="82" textAnchor="middle" className="fill-muted-foreground text-[9px] font-mono">
                    {servers.filter((s) => s.healthy).length}/{servers.length} healthy
                  </text>
                </>
              ) : (
                <text x="66" y="48" textAnchor="middle" className="fill-muted-foreground text-[10px] font-mono">
                  {servers.filter((s) => s.healthy).length}/{servers.length} healthy
                </text>
              )}
            </g>

            {/* 5. App Servers (S1..S4) */}
            {servers.map((srv, idx) => {
              const y = serverY[idx] ?? 32 + idx * 54;
              const isTarget = lastTrace?.serverId === srv.id;
              const srvIdx = stages.indexOf("servers");
              const edgeSrvActive = reachedLB && step >= srvIdx;
              const edgeDbActive = reachedDB && step >= srvIdx + 1;
              const lbRight = (xPos.lb ?? 0) + NODE_WIDTH.lb;
              const srvLeft = xPos.servers ?? 0;
              const srvRight = srvLeft + NODE_WIDTH.servers;
              const dbLeft = xPos.db ?? 804;

              return (
                <g key={srv.id}>
                  <line
                    x1={lbRight}
                    y1={centerY}
                    x2={srvLeft - 4}
                    y2={y + 20}
                    stroke={
                      !srv.healthy
                        ? "#ef4444"
                        : isTarget && edgeSrvActive
                        ? "#38bdf8"
                        : "currentColor"
                    }
                    strokeOpacity={!srv.healthy ? 0.35 : isTarget && edgeSrvActive ? 1 : 0.2}
                    strokeWidth={isTarget && edgeSrvActive ? 1.5 : 1}
                    strokeDasharray={!srv.healthy ? "3 3" : undefined}
                  />

                  <g transform={`translate(${srvLeft}, ${y})`}>
                    <rect
                      ref={(el) => {
                        serverRefs.current[idx] = el;
                      }}
                      width={NODE_WIDTH.servers}
                      height="40"
                      rx="8"
                      fill="var(--card)"
                      stroke={
                        !srv.healthy
                          ? "#ef4444"
                          : isTarget
                          ? "#38bdf8"
                          : "var(--border)"
                      }
                      strokeWidth={isTarget ? "2" : "1.2"}
                      opacity={srv.healthy ? 1 : 0.55}
                    />
                    <text x="12" y="17" className="fill-foreground text-[10px] font-semibold">
                      {srv.name}
                    </text>
                    <text x="12" y="31" className="fill-muted-foreground text-[9px] font-mono">
                      {srv.healthy ? `${srv.totalRequests} req` : "DOWN"}
                    </text>
                  </g>

                  <line
                    x1={srvRight}
                    y1={y + 20}
                    x2={dbLeft - 4}
                    y2={centerY}
                    stroke={
                      isTarget && edgeDbActive
                        ? isError
                          ? "#ef4444"
                          : "#10b981"
                        : "currentColor"
                    }
                    strokeOpacity={isTarget && edgeDbActive ? 1 : 0.18}
                    strokeWidth={isTarget && edgeDbActive ? 1.5 : 1}
                  />
                </g>
              );
            })}
          </>
        )}

        {/* Single Backend / App Server (when LB is OFF) */}
        {!lbEnabled && xPos.backend !== undefined && (
          <g transform={`translate(${xPos.backend}, ${resilienceEnabled ? 72 : 85})`}>
            <rect
              ref={backendRef}
              width={NODE_WIDTH.backend}
              height={resilienceEnabled ? 98 : 72}
              rx="10"
              fill="var(--card)"
              stroke={
                lastTrace?.stoppedAt === "circuit-breaker" ||
                lastTrace?.stoppedAt === "bulkhead"
                  ? "#ef4444"
                  : "var(--border)"
              }
              strokeWidth="1.5"
            />
            <text x="60" y="24" textAnchor="middle" className="fill-foreground text-[11px] font-semibold">
              Backend Server
            </text>
            {resilienceEnabled ? (
              <>
                <text x="60" y="44" textAnchor="middle" className="fill-sky-400 text-[10px] font-mono">
                  CB: {circuitState}
                </text>
                <text x="60" y="62" textAnchor="middle" className="fill-amber-400 text-[10px] font-mono">
                  Bulkhead: {bulkheadActive}/{bulkheadMax}
                </text>
                <text x="60" y="82" textAnchor="middle" className="fill-muted-foreground text-[9px] font-mono">
                  Direct Instance
                </text>
              </>
            ) : (
              <text x="60" y="48" textAnchor="middle" className="fill-muted-foreground text-[10px] font-mono">
                Direct Instance
              </text>
            )}
          </g>
        )}

        {/* 6. Database */}
        <g transform={`translate(${xPos.db ?? 804}, 80)`}>
          <rect
            ref={dbRef}
            width={NODE_WIDTH.db}
            height="82"
            rx="12"
            fill="var(--card)"
            stroke={reachedDB ? (isError ? "#ef4444" : "#10b981") : "#38bdf8"}
            strokeWidth={reachedDB ? "2" : "1.5"}
          />
          <text x="60" y="28" textAnchor="middle" className="fill-foreground text-[12px] font-semibold">
            Database
          </text>
          <text x="60" y="48" textAnchor="middle" className="fill-sky-400 text-[11px] font-mono font-bold">
            {dbQueries} queries
          </text>
          <text x="60" y="66" textAnchor="middle" className="fill-destructive text-[9px] font-mono">
            {dbErrors} errors
          </text>
        </g>
      </svg>

      {/* Sequential Animated Request Beams across active stages */}
      {lastTrace &&
        stages.map((fromKey, idx) => {
          const toKey = stages[idx + 1];
          if (!toKey || idx + 1 > stopIdx) return null;
          if (toKey === "servers" && targetServerIdx < 0) return null;
          if (fromKey === "servers" && (!reachedDB || targetServerIdx < 0)) {
            return null;
          }

          return (
            <AnimatedBeam
              key={`beam-${fromKey}-${toKey}-${pulseKey}`}
              containerRef={containerRef}
              fromRef={refFor(fromKey)}
              toRef={refFor(toKey)}
              pathWidth={1.5}
              pathOpacity={0}
              duration={1.4}
              delay={idx * 1.4}
              repeat={0}
              gradientStartColor={
                (toKey === "rl" && blockedAtRL) ||
                (toKey === "db" && isError) ||
                (toKey === "backend" && isError)
                  ? "#ef4444"
                  : toKey === "cache" && cacheHit
                  ? "#10b981"
                  : "#38bdf8"
              }
              gradientStopColor={
                (toKey === "rl" && blockedAtRL) || (toKey === "db" && isError)
                  ? "#f97316"
                  : "#10b981"
              }
            />
          );
        })}

      {lastTrace && cacheEnabled && cacheHit && (
        <AnimatedBeam
          key={`hit-return-${pulseKey}`}
          containerRef={containerRef}
          fromRef={clientRef}
          toRef={cacheRef}
          curvature={55}
          reverse
          pathWidth={1.5}
          pathOpacity={0}
          duration={1.8}
          delay={stages.indexOf("cache") * 1.4}
          repeat={0}
          gradientStartColor="#10b981"
          gradientStopColor="#34d399"
        />
      )}
    </div>
  );
}
