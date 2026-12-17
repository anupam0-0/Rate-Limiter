"use client";

import * as React from "react";
import { motion } from "motion/react";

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

  return (
    <div className="w-full rounded-xl border bg-muted/15 p-3">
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
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#10b981" />
          </marker>
          <marker
            id="arrow-sky"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#38bdf8" />
          </marker>
          <marker
            id="arrow-amber"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#f59e0b" />
          </marker>
          <marker
            id="arrow-muted"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="currentColor" opacity="0.35" />
          </marker>
        </defs>

        {/* Node 1: Application */}
        <g transform="translate(24, 65)">
          <rect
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
            showAppToCache
              ? isWrite
                ? "#f59e0b"
                : "#10b981"
              : "currentColor"
          }
          strokeOpacity={showAppToCache ? 1 : 0.25}
          strokeWidth={showAppToCache ? 2.5 : 1.5}
          markerEnd={
            showAppToCache
              ? isWrite
                ? "url(#arrow-amber)"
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
            : showInvalidate
            ? "DEL"
            : isWrite && (pattern === "write-through" || pattern === "write-behind")
            ? "WRITE"
            : "GET/SET"}
        </text>

        {/* Invalidate dashed line for Cache-Aside Write */}
        {showInvalidate && (
          <line
            x1="154"
            y1="92"
            x2="251"
            y2="92"
            stroke="#ef4444"
            strokeWidth="2"
            strokeDasharray="4 3"
            markerEnd="url(#arrow-amber)"
          />
        )}

        {/* Step 3: App -> Cache SET (populate after DB read on miss) */}
        {showAppSetCache && (
          <>
            <line
              x1="154"
              y1="128"
              x2="251"
              y2="128"
              stroke="#10b981"
              strokeWidth="2.5"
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
            showCacheToDb
              ? isFlush || isWrite
                ? "#f59e0b"
                : "#38bdf8"
              : "currentColor"
          }
          strokeOpacity={showCacheToDb ? 1 : 0.25}
          strokeWidth={showCacheToDb ? 2.5 : 1.5}
          strokeDasharray={isFlush || pattern === "write-behind" ? "5 4" : undefined}
          markerEnd={
            showCacheToDb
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
        {showDbToCacheLoad && (
          <>
            <line
              x1="482"
              y1="128"
              x2="389"
              y2="128"
              stroke="#10b981"
              strokeWidth="2.5"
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
          stroke={showAppToDbDirect ? "#38bdf8" : "currentColor"}
          strokeOpacity={showAppToDbDirect ? 0.95 : 0.18}
          strokeWidth={showAppToDbDirect ? 2.5 : 1.5}
          strokeDasharray="5 4"
          markerEnd={showAppToDbDirect ? "url(#arrow-sky)" : "url(#arrow-muted)"}
        />
        <text
          x="320"
          y="214"
          textAnchor="middle"
          className={`text-[10px] font-mono ${
            showAppToDbDirect ? "fill-sky-400 font-semibold" : "fill-muted-foreground"
          }`}
        >
          {isWrite && showAppToDbDirect
            ? "Direct DB Write (bypass cache)"
            : isReadMiss && showAppToDbDirect
            ? "Direct DB Read → Populate Cache"
            : "Direct App ↔ DB Path"}
        </text>

        {/* Animated Packet Pulse */}
        {showAppToCache && (
          <motion.circle
            key={`ac-${pulseKey}`}
            r="5"
            cy="108"
            fill={isWrite ? "#f59e0b" : "#10b981"}
            initial={{ cx: 154, opacity: 1 }}
            animate={{ cx: 251, opacity: [1, 1, 0] }}
            transition={{ duration: 0.55, ease: "easeInOut" }}
          />
        )}
        {showAppSetCache && (
          <motion.circle
            key={`set-${pulseKey}`}
            r="5"
            cy="128"
            fill="#10b981"
            initial={{ cx: 154, opacity: 0 }}
            animate={{ cx: [154, 251], opacity: [0, 1, 1, 0] }}
            transition={{ duration: 0.55, delay: 0.35, ease: "easeInOut" }}
          />
        )}
        {showDbToCacheLoad && (
          <motion.circle
            key={`dbc-${pulseKey}`}
            r="5"
            cy="128"
            fill="#10b981"
            initial={{ cx: 482, opacity: 0 }}
            animate={{ cx: [482, 385], opacity: [0, 1, 1, 0] }}
            transition={{ duration: 0.55, delay: 0.25, ease: "easeInOut" }}
          />
        )}
        {showCacheToDb && (
          <motion.circle
            key={`cd-${pulseKey}`}
            r="5"
            cy="108"
            fill={isFlush || isWrite ? "#f59e0b" : "#38bdf8"}
            initial={{ cx: 385, opacity: 1 }}
            animate={{ cx: 482, opacity: [1, 1, 0] }}
            transition={{ duration: 0.55, delay: 0.2, ease: "easeInOut" }}
          />
        )}
      </svg>
    </div>
  );
}
