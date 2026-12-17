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
  rateRemaining: number;
  rateLimit: number;
  cacheEnabled: boolean;
  cacheValue: string | null;
  circuitState: CircuitState;
  bulkheadActive: number;
  bulkheadMax: number;
  servers: BackendServer[];
  dbQueries: number;
  dbErrors: number;
  lastTrace: LastPipelineTrace | null;
  pulseKey: number;
}

export function PipelineDiagram({
  rateRemaining,
  rateLimit,
  cacheEnabled,
  cacheValue,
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
    lastTrace !== null && !blockedAtRL && !cacheHit;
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

  const serverY = [32, 86, 140, 194];
  const [stepState, setStepState] = React.useState({ key: 0, value: 0 });
  const step =
    pulseKey === 0 || !lastTrace
      ? 0
      : stepState.key === pulseKey
      ? stepState.value
      : 1;

  React.useEffect(() => {
    if (pulseKey === 0 || !lastTrace) return;
    const timers: ReturnType<typeof setTimeout>[] = [
      setTimeout(() => setStepState({ key: pulseKey, value: 2 }), 1400),
      setTimeout(() => setStepState({ key: pulseKey, value: 3 }), 2800),
      setTimeout(() => setStepState({ key: pulseKey, value: 4 }), 4200),
      setTimeout(() => setStepState({ key: pulseKey, value: 5 }), 5600),
    ];
    return () => {
      timers.forEach(clearTimeout);
    };
  }, [pulseKey, lastTrace]);

  const edgeRlActive = lastTrace !== null && step >= 1;
  const edgeCacheActive = !blockedAtRL && lastTrace !== null && step >= 2;
  const edgeHitReturnActive = cacheHit && step >= 3;
  const edgeLbActive = reachedLB && step >= 3;
  const edgeServerActive = reachedLB && step >= 4;
  const edgeDbActive = reachedDB && step >= 5;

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

        {/* 1. Client */}
        <g transform="translate(12, 85)">
          <rect ref={clientRef} width="84" height="72" rx="10" fill="var(--card)" stroke="var(--border)" strokeWidth="1.5" />
          <text x="42" y="32" textAnchor="middle" className="fill-foreground text-[12px] font-semibold">Client</text>
          <text x="42" y="50" textAnchor="middle" className="fill-muted-foreground text-[10px] font-mono">HTTP Req</text>
        </g>

        {/* Edge: Client -> Rate Limiter */}
        <line
          x1="96"
          y1="121"
          x2="134"
          y2="121"
          stroke={blockedAtRL && edgeRlActive ? "#ef4444" : edgeRlActive ? "#10b981" : "currentColor"}
          strokeOpacity={edgeRlActive ? 1 : 0.25}
          strokeWidth={edgeRlActive ? 1.5 : 1}
          markerEnd={blockedAtRL && edgeRlActive ? "url(#p-arrow-err)" : edgeRlActive ? "url(#p-arrow-ok)" : "url(#p-arrow-muted)"}
        />

        {/* 2. Rate Limiter */}
        <g transform="translate(138, 85)">
          <rect
            ref={rlRef}
            width="112"
            height="72"
            rx="10"
            fill="var(--card)"
            stroke={blockedAtRL ? "#ef4444" : "var(--border)"}
            strokeWidth={blockedAtRL ? "2" : "1.5"}
          />
          <text x="56" y="28" textAnchor="middle" className="fill-foreground text-[11px] font-semibold">Rate Limiter</text>
          <text x="56" y="46" textAnchor="middle" className="fill-emerald-500 text-[11px] font-mono font-bold">
            {rateRemaining}/{rateLimit}
          </text>
          <text x="56" y="61" textAnchor="middle" className="fill-muted-foreground text-[9px] font-mono">
            {blockedAtRL ? "429 BLOCKED" : "Edge Gate"}
          </text>
        </g>

        {/* Edge: RL -> Cache */}
        <line
          x1="250"
          y1="121"
          x2="288"
          y2="121"
          stroke={cacheHit && edgeCacheActive ? "#10b981" : reachedLB && edgeCacheActive ? "#38bdf8" : "currentColor"}
          strokeOpacity={edgeCacheActive ? 1 : 0.25}
          strokeWidth={edgeCacheActive ? 1.5 : 1}
          markerEnd={cacheHit && edgeCacheActive ? "url(#p-arrow-ok)" : reachedLB && edgeCacheActive ? "url(#p-arrow-sky)" : "url(#p-arrow-muted)"}
        />

        {/* 3. Cache */}
        <g transform="translate(292, 85)">
          <rect
            ref={cacheRef}
            width="104"
            height="72"
            rx="10"
            fill="var(--card)"
            stroke={cacheHit ? "#10b981" : "var(--border)"}
            strokeWidth={cacheHit ? "2" : "1.5"}
          />
          <text x="52" y="28" textAnchor="middle" className="fill-foreground text-[11px] font-semibold">Cache</text>
          <text x="52" y="46" textAnchor="middle" className="fill-emerald-400 text-[11px] font-mono font-bold">
            {!cacheEnabled ? "OFF" : cacheValue ?? "MISS"}
          </text>
          <text x="52" y="61" textAnchor="middle" className="fill-muted-foreground text-[9px] font-mono">
            {cacheHit ? "200 HIT" : "TTL Layer"}
          </text>
        </g>

        {/* Cache HIT short-circuit arc back to Client */}
        <path
          d="M 344 85 Q 198 16 54 85"
          fill="none"
          stroke={edgeHitReturnActive ? "#10b981" : "currentColor"}
          strokeOpacity={edgeHitReturnActive ? 0.95 : 0.14}
          strokeWidth={edgeHitReturnActive ? 1.5 : 1}
          strokeDasharray="4 3"
          markerEnd={edgeHitReturnActive ? "url(#p-arrow-ok)" : "url(#p-arrow-muted)"}
        />
        <text x="198" y="26" textAnchor="middle" className={`text-[9px] font-mono ${edgeHitReturnActive ? "fill-emerald-500 font-bold" : "fill-muted-foreground"}`}>
          Cache HIT (fast return)
        </text>

        {/* Edge: Cache -> LB + Guard */}
        <line
          x1="396"
          y1="121"
          x2="434"
          y2="121"
          stroke={edgeLbActive ? "#38bdf8" : "currentColor"}
          strokeOpacity={edgeLbActive ? 1 : 0.25}
          strokeWidth={edgeLbActive ? 1.5 : 1}
          markerEnd={edgeLbActive ? "url(#p-arrow-sky)" : "url(#p-arrow-muted)"}
        />

        {/* 4. LB + CB + Bulkhead */}
        <g transform="translate(438, 72)">
          <rect
            ref={lbRef}
            width="132"
            height="98"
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
          <text x="66" y="24" textAnchor="middle" className="fill-foreground text-[11px] font-semibold">
            Load Balancer
          </text>
          <text x="66" y="44" textAnchor="middle" className="fill-sky-400 text-[10px] font-mono">
            CB: {circuitState}
          </text>
          <text x="66" y="62" textAnchor="middle" className="fill-amber-400 text-[10px] font-mono">
            Bulkhead: {bulkheadActive}/{bulkheadMax}
          </text>
          <text x="66" y="82" textAnchor="middle" className="fill-muted-foreground text-[9px] font-mono">
            {servers.filter((s) => s.healthy).length}/{servers.length} healthy
          </text>
        </g>

        {/* 5. App Servers (S1..S4) */}
        {servers.map((srv, idx) => {
          const y = serverY[idx] ?? 32 + idx * 54;
          const isTarget = lastTrace?.serverId === srv.id;
          return (
            <g key={srv.id}>
              {/* LB -> Server */}
              <line
                x1="570"
                y1="121"
                x2="626"
                y2={y + 20}
                stroke={
                  !srv.healthy
                    ? "#ef4444"
                    : isTarget && edgeServerActive
                    ? "#38bdf8"
                    : "currentColor"
                }
                strokeOpacity={!srv.healthy ? 0.35 : isTarget && edgeServerActive ? 1 : 0.2}
                strokeWidth={isTarget && edgeServerActive ? 1.5 : 1}
                strokeDasharray={!srv.healthy ? "3 3" : undefined}
              />

              {/* Server Box */}
              <g transform={`translate(630, ${y})`}>
                <rect
                  ref={(el) => {
                    serverRefs.current[idx] = el;
                  }}
                  width="112"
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

              {/* Server -> DB */}
              <line
                x1="742"
                y1={y + 20}
                x2="800"
                y2="121"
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

        {/* 6. Database */}
        <g transform="translate(804, 80)">
          <rect
            ref={dbRef}
            width="120"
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

      {/* Animated Request Beams (Sequential) */}
      {lastTrace && (
        <>
          <AnimatedBeam
            key={`rl-${pulseKey}`}
            containerRef={containerRef}
            fromRef={clientRef}
            toRef={rlRef}
            pathWidth={1.5}
            pathOpacity={0}
            duration={1.4}
            repeat={0}
            gradientStartColor={blockedAtRL ? "#ef4444" : "#10b981"}
            gradientStopColor={blockedAtRL ? "#f97316" : "#38bdf8"}
          />
          {!blockedAtRL && (
            <AnimatedBeam
              key={`cache-${pulseKey}`}
              containerRef={containerRef}
              fromRef={rlRef}
              toRef={cacheRef}
              pathWidth={1.5}
              pathOpacity={0}
              duration={1.4}
              delay={1.4}
              repeat={0}
              gradientStartColor={cacheHit ? "#10b981" : "#38bdf8"}
              gradientStopColor={cacheHit ? "#34d399" : "#818cf8"}
            />
          )}
          {cacheHit && (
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
              delay={2.8}
              repeat={0}
              gradientStartColor="#10b981"
              gradientStopColor="#34d399"
            />
          )}
          {reachedLB && (
            <AnimatedBeam
              key={`lb-${pulseKey}`}
              containerRef={containerRef}
              fromRef={cacheRef}
              toRef={lbRef}
              pathWidth={1.5}
              pathOpacity={0}
              duration={1.4}
              delay={2.8}
              repeat={0}
              gradientStartColor="#38bdf8"
              gradientStopColor="#818cf8"
            />
          )}
          {reachedLB && targetServerIdx >= 0 && (
            <AnimatedBeam
              key={`srv-${pulseKey}`}
              containerRef={containerRef}
              fromRef={lbRef}
              toRef={targetServerRef}
              pathWidth={1.5}
              pathOpacity={0}
              duration={1.4}
              delay={4.2}
              repeat={0}
              gradientStartColor="#38bdf8"
              gradientStopColor="#10b981"
            />
          )}
          {reachedDB && targetServerIdx >= 0 && (
            <AnimatedBeam
              key={`db-${pulseKey}`}
              containerRef={containerRef}
              fromRef={targetServerRef}
              toRef={dbRef}
              pathWidth={1.5}
              pathOpacity={0}
              duration={1.4}
              delay={5.6}
              repeat={0}
              gradientStartColor={isError ? "#ef4444" : "#10b981"}
              gradientStopColor={isError ? "#f97316" : "#38bdf8"}
            />
          )}
        </>
      )}
    </div>
  );
}
