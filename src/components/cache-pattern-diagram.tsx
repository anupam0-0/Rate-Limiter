"use client";

import * as React from "react";

import { AnimatedBeam } from "@/components/ui/animated-beam";

export type CachePatternId =
  | "cache-aside"
  | "read-through"
  | "write-through"
  | "write-behind"
  | "write-around";

export type PatternAction = "idle" | "read-hit" | "read-miss" | "write" | "flush";

interface CachePatternDiagramProps {
  pattern: CachePatternId;
  action: PatternAction;
  pulseKey: number;
  cacheVal: string | null;
  dbVal: string;
  dirtyQueue: number;
}

export function CachePatternDiagram({
  pattern,
  action,
  pulseKey,
  cacheVal,
  dbVal,
  dirtyQueue,
}: CachePatternDiagramProps) {
  const isReadHit = action === "read-hit";
  const isReadMiss = action === "read-miss";
  const isWrite = action === "write";
  const isFlush = action === "flush";

  const showAppToCache =
    isReadHit ||
    isReadMiss ||
    (isWrite && (pattern === "write-through" || pattern === "write-behind"));

  const showCacheToDb =
    (isReadMiss && pattern === "read-through") ||
    (isWrite && pattern === "write-through") ||
    isFlush;

  const showAppToDbDirect =
    (isReadMiss && pattern === "cache-aside") ||
    (isWrite &&
      (pattern === "cache-aside" ||
        pattern === "read-through" ||
        pattern === "write-around"));

  const showInvalidate = isWrite && pattern === "cache-aside";
  const showAppSetCache = isReadMiss && pattern === "cache-aside";
  const showDbToCacheLoad = isReadMiss && pattern !== "cache-aside";

  const [stepState, setStepState] = React.useState({ key: 0, value: 0 });
  const step =
    pulseKey === 0 || action === "idle"
      ? 0
      : stepState.key === pulseKey
      ? stepState.value
      : 1;

  React.useEffect(() => {
    if (pulseKey === 0 || action === "idle") return;
    const timers: ReturnType<typeof setTimeout>[] = [];

    if (isReadMiss && pattern === "cache-aside") {
      timers.push(setTimeout(() => setStepState({ key: pulseKey, value: 2 }), 1400));
      timers.push(setTimeout(() => setStepState({ key: pulseKey, value: 3 }), 3000));
      timers.push(setTimeout(() => setStepState({ key: pulseKey, value: 4 }), 4600));
    } else if (isReadMiss && pattern === "read-through") {
      timers.push(setTimeout(() => setStepState({ key: pulseKey, value: 2 }), 1400));
      timers.push(setTimeout(() => setStepState({ key: pulseKey, value: 3 }), 2800));
    } else if (isReadMiss) {
      timers.push(setTimeout(() => setStepState({ key: pulseKey, value: 3 }), 1400));
    } else if (isWrite && pattern === "cache-aside") {
      timers.push(setTimeout(() => setStepState({ key: pulseKey, value: 2 }), 1600));
    } else if (isWrite && pattern === "write-through") {
      timers.push(setTimeout(() => setStepState({ key: pulseKey, value: 2 }), 1400));
    }

    return () => {
      timers.forEach(clearTimeout);
    };
  }, [pulseKey, action, pattern, isReadMiss, isWrite]);

  const appToCacheActive = showAppToCache && step >= 1;
  const appToDbActive =
    showAppToDbDirect && (isReadMiss ? step >= 2 : step >= 1);
  const invalidateActive = showInvalidate && step >= 2;
  const appSetCacheActive = showAppSetCache && step >= 4;
  const cacheToDbActive =
    showCacheToDb && (isFlush ? step >= 1 : step >= 2);
  const dbToCacheActive = showDbToCacheLoad && step >= 3;

  const containerRef = React.useRef<HTMLDivElement>(null);
  const appRef = React.useRef<SVGRectElement>(null);
  const cacheRef = React.useRef<SVGRectElement>(null);
  const dbRef = React.useRef<SVGRectElement>(null);

  return (
    <div
      ref={containerRef}
      className="relative w-full rounded-xl border bg-muted/15 p-3"
    >
      <svg
        viewBox="0 0 640 240"
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label={`${pattern} architecture diagram`}
      >
        <defs>
          <marker
            id="arrow-emerald"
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
            id="arrow-sky"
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
            id="arrow-amber"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="4.5"
            markerHeight="4.5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#f59e0b" />
          </marker>
          <marker
            id="arrow-muted"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="4.5"
            markerHeight="4.5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="currentColor" opacity="0.35" />
          </marker>
        </defs>

        {/* Node 1: Application */}
        <g transform="translate(24, 65)">
          <rect
            ref={appRef}
            width="130"
            height="86"
            rx="12"
            fill="var(--card)"
            stroke="var(--border)"
            strokeWidth="1.5"
          />
          <text
            x="65"
            y="34"
            textAnchor="middle"
            className="fill-foreground text-[13px] font-semibold"
          >
            Application
          </text>
          <text
            x="65"
            y="54"
            textAnchor="middle"
            className="fill-muted-foreground text-[10px] font-mono"
          >
            Client / API
          </text>
        </g>

        {/* Node 2: Cache */}
        <g transform="translate(255, 65)">
          <rect
            ref={cacheRef}
            width="130"
            height="86"
            rx="12"
            fill="var(--card)"
            stroke={cacheVal ? "#10b981" : "var(--border)"}
            strokeWidth={cacheVal ? "2" : "1.5"}
          />
          <text
            x="65"
            y="30"
            textAnchor="middle"
            className="fill-foreground text-[13px] font-semibold"
          >
            Cache
          </text>
          <text
            x="65"
            y="52"
            textAnchor="middle"
            className="fill-emerald-500 text-[12px] font-mono font-bold"
          >
            {cacheVal ?? "EMPTY"}
          </text>
          {dirtyQueue > 0 && (
            <text
              x="65"
              y="70"
              textAnchor="middle"
              className="fill-amber-400 text-[10px] font-mono"
            >
              {dirtyQueue} dirty queued
            </text>
          )}
        </g>

        {/* Node 3: Database */}
        <g transform="translate(486, 65)">
          <rect
            ref={dbRef}
            width="130"
            height="86"
            rx="12"
            fill="var(--card)"
            stroke="#38bdf8"
            strokeOpacity="0.6"
            strokeWidth="1.5"
          />
          <text
            x="65"
            y="30"
            textAnchor="middle"
            className="fill-foreground text-[13px] font-semibold"
          >
            Database
          </text>
          <text
            x="65"
            y="52"
            textAnchor="middle"
            className="fill-sky-400 text-[12px] font-mono font-bold"
          >
            {dbVal}
          </text>
          <text
            x="65"
            y="70"
            textAnchor="middle"
            className="fill-muted-foreground text-[10px] font-mono"
          >
            Source of Truth
          </text>
        </g>

        {/* Edge: App <-> Cache */}
        <line
          x1="154"
          y1="108"
          x2="251"
          y2="108"
          stroke={
            appToCacheActive
              ? isWrite
                ? "#f59e0b"
                : isReadMiss
                ? "#71717a"
                : "#10b981"
              : "currentColor"
          }
          strokeOpacity={appToCacheActive ? 1 : 0.25}
          strokeWidth={appToCacheActive ? 1.5 : 1}
          markerEnd={
            appToCacheActive
              ? isWrite
                ? "url(#arrow-amber)"
                : isReadMiss
                ? "url(#arrow-muted)"
                : "url(#arrow-emerald)"
              : "url(#arrow-muted)"
          }
        />
        <text
          x="202"
          y="97"
          textAnchor="middle"
          className="fill-muted-foreground text-[10px] font-mono"
        >
          {isReadHit
            ? "HIT"
            : isReadMiss
            ? "MISS"
            : invalidateActive
            ? "DEL"
            : isWrite && (pattern === "write-through" || pattern === "write-behind")
            ? "WRITE"
            : "GET/SET"}
        </text>

        {/* Invalidate dashed line for Cache-Aside Write */}
        {invalidateActive && (
          <line
            x1="154"
            y1="92"
            x2="251"
            y2="92"
            stroke="#ef4444"
            strokeWidth="1.25"
            strokeDasharray="4 3"
            markerEnd="url(#arrow-amber)"
          />
        )}

        {/* Step 3: App -> Cache SET (populate after DB read on miss) */}
        {appSetCacheActive && (
          <>
            <line
              x1="154"
              y1="128"
              x2="251"
              y2="128"
              stroke="#10b981"
              strokeWidth="1.5"
              markerEnd="url(#arrow-emerald)"
            />
            <text
              x="202"
              y="142"
              textAnchor="middle"
              className="fill-emerald-500 text-[10px] font-mono font-semibold"
            >
              SET ({cacheVal ?? dbVal})
            </text>
          </>
        )}

        {/* Edge: Cache <-> Database */}
        <line
          x1="385"
          y1="108"
          x2="482"
          y2="108"
          stroke={
            cacheToDbActive
              ? isFlush || isWrite
                ? "#f59e0b"
                : "#38bdf8"
              : "currentColor"
          }
          strokeOpacity={cacheToDbActive ? 1 : 0.25}
          strokeWidth={cacheToDbActive ? 1.5 : 1}
          strokeDasharray={isFlush || pattern === "write-behind" ? "5 4" : undefined}
          markerEnd={
            cacheToDbActive
              ? isFlush || isWrite
                ? "url(#arrow-amber)"
                : "url(#arrow-sky)"
              : "url(#arrow-muted)"
          }
        />
        <text
          x="434"
          y="97"
          textAnchor="middle"
          className="fill-muted-foreground text-[10px] font-mono"
        >
          {isFlush
            ? "ASYNC FLUSH"
            : pattern === "write-through"
            ? "SYNC WRITE"
            : pattern === "read-through"
            ? "LOAD ON MISS"
            : pattern === "write-behind"
            ? "ASYNC QUEUE"
            : "SYNC"}
        </text>

        {/* Edge: Database -> Cache (load on miss for Read-Through & lazy read) */}
        {dbToCacheActive && (
          <>
            <line
              x1="482"
              y1="128"
              x2="389"
              y2="128"
              stroke="#10b981"
              strokeWidth="1.5"
              markerEnd="url(#arrow-emerald)"
            />
            <text
              x="434"
              y="142"
              textAnchor="middle"
              className="fill-emerald-500 text-[10px] font-mono font-semibold"
            >
              LOAD ({cacheVal ?? dbVal})
            </text>
          </>
        )}

        {/* Bypass Arc: App -> Database directly */}
        <path
          d="M 89 151 Q 320 228 551 151"
          fill="none"
          stroke={appToDbActive ? "#38bdf8" : "currentColor"}
          strokeOpacity={appToDbActive ? 0.95 : 0.18}
          strokeWidth={appToDbActive ? 1.5 : 1}
          strokeDasharray="5 4"
          markerEnd={appToDbActive ? "url(#arrow-sky)" : "url(#arrow-muted)"}
        />
        <text
          x="320"
          y="214"
          textAnchor="middle"
          className={`text-[10px] font-mono ${
            appToDbActive ? "fill-sky-400 font-semibold" : "fill-muted-foreground"
          }`}
        >
          {isWrite && appToDbActive
            ? "Direct DB Write (bypass cache)"
            : isReadMiss && appToDbActive
            ? "Direct DB Read → Populate Cache"
            : "Direct App ↔ DB Path"}
        </text>

      </svg>

      {/* Animated Request Beams (Sequential) */}
      {showAppToCache && (
        <AnimatedBeam
          key={`ac-${pulseKey}`}
          containerRef={containerRef}
          fromRef={appRef}
          toRef={cacheRef}
          pathWidth={1.5}
          pathOpacity={0}
          duration={1.4}
          delay={0}
          repeat={0}
          gradientStartColor={isWrite ? "#f59e0b" : isReadMiss ? "#71717a" : "#10b981"}
          gradientStopColor={isWrite ? "#fbbf24" : isReadMiss ? "#a1a1aa" : "#34d399"}
        />
      )}
      {showAppToDbDirect && (
        <AnimatedBeam
          key={`direct-${pulseKey}`}
          containerRef={containerRef}
          fromRef={appRef}
          toRef={dbRef}
          curvature={-70}
          startYOffset={36}
          endYOffset={36}
          pathWidth={1.5}
          pathOpacity={0}
          duration={1.6}
          delay={isReadMiss ? 1.4 : 0}
          repeat={0}
          gradientStartColor="#38bdf8"
          gradientStopColor="#818cf8"
        />
      )}
      {showAppToDbDirect && isReadMiss && (
        <AnimatedBeam
          key={`direct-return-${pulseKey}`}
          containerRef={containerRef}
          fromRef={appRef}
          toRef={dbRef}
          curvature={-70}
          reverse
          startYOffset={36}
          endYOffset={36}
          pathWidth={1.5}
          pathOpacity={0}
          duration={1.6}
          delay={3.0}
          repeat={0}
          gradientStartColor="#10b981"
          gradientStopColor="#34d399"
        />
      )}
      {showInvalidate && (
        <AnimatedBeam
          key={`inv-${pulseKey}`}
          containerRef={containerRef}
          fromRef={appRef}
          toRef={cacheRef}
          startYOffset={-16}
          endYOffset={-16}
          pathWidth={1.5}
          pathOpacity={0}
          duration={1.4}
          delay={1.6}
          repeat={0}
          gradientStartColor="#ef4444"
          gradientStopColor="#f59e0b"
        />
      )}
      {showAppSetCache && (
        <AnimatedBeam
          key={`set-${pulseKey}`}
          containerRef={containerRef}
          fromRef={appRef}
          toRef={cacheRef}
          startYOffset={18}
          endYOffset={18}
          pathWidth={1.5}
          pathOpacity={0}
          duration={1.4}
          delay={4.6}
          repeat={0}
          gradientStartColor="#10b981"
          gradientStopColor="#38bdf8"
        />
      )}
      {showCacheToDb && (
        <AnimatedBeam
          key={`cd-${pulseKey}`}
          containerRef={containerRef}
          fromRef={cacheRef}
          toRef={dbRef}
          pathWidth={1.5}
          pathOpacity={0}
          duration={1.4}
          delay={isFlush ? 0 : 1.4}
          repeat={0}
          gradientStartColor={isFlush || isWrite ? "#f59e0b" : "#38bdf8"}
          gradientStopColor={isFlush || isWrite ? "#fbbf24" : "#818cf8"}
        />
      )}
      {showDbToCacheLoad && (
        <AnimatedBeam
          key={`dbc-${pulseKey}`}
          containerRef={containerRef}
          fromRef={cacheRef}
          toRef={dbRef}
          reverse
          startYOffset={18}
          endYOffset={18}
          pathWidth={1.5}
          pathOpacity={0}
          duration={1.4}
          delay={pattern === "read-through" ? 2.8 : 1.4}
          repeat={0}
          gradientStartColor="#10b981"
          gradientStopColor="#38bdf8"
        />
      )}
    </div>
  );
}
