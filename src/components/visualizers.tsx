"use client";

import * as React from "react";
import { motion, AnimatePresence } from "motion/react";
import type { AlgorithmId, RateLimitDecision } from "@/lib/rate-limiters/types";

interface VisualizerProps {
  algorithm: AlgorithmId;
  decision: RateLimitDecision | null;
  lastPulse: { id: number; allowed: boolean } | null;
}

export function AlgorithmVisualizer({
  algorithm,
  decision,
  lastPulse,
}: VisualizerProps) {
  switch (algorithm) {
    case "token-bucket":
      return <TokenBucketVisualizer decision={decision} lastPulse={lastPulse} />;
    case "leaky-bucket":
      return <LeakyBucketVisualizer decision={decision} lastPulse={lastPulse} />;
    case "fixed-window":
      return <FixedWindowVisualizer decision={decision} lastPulse={lastPulse} />;
    case "sliding-window-log":
      return <SlidingWindowLogVisualizer decision={decision} lastPulse={lastPulse} />;
    case "sliding-window-counter":
      return <SlidingWindowCounterVisualizer decision={decision} lastPulse={lastPulse} />;
  }
}

function TokenBucketVisualizer({
  decision,
  lastPulse,
}: {
  decision: RateLimitDecision | null;
  lastPulse: { id: number; allowed: boolean } | null;
}) {
  const tokens = Number(decision?.state?.tokens ?? 10);
  const capacity = Number(decision?.state?.capacity ?? 10);
  const refillRate = Number(decision?.state?.refillRate ?? 2);
  const wholeTokens = Math.floor(tokens);
  const fillPercent = Math.min(100, Math.max(0, (tokens / capacity) * 100));

  return (
    <div className="flex flex-col items-center justify-center gap-4 py-4">
      <div className="flex items-center gap-6 w-full max-w-md justify-center">
        {/* Bucket Container */}
        <motion.div
          animate={
            lastPulse && !lastPulse.allowed
              ? { x: [0, -6, 6, -4, 4, 0] }
              : { x: 0 }
          }
          transition={{ duration: 0.35 }}
          className="relative w-44 h-52 rounded-b-2xl border-2 border-t-0 border-border bg-muted/20 overflow-hidden flex flex-col justify-end p-2.5 shadow-inner"
        >
          {/* Liquid background glow */}
          <motion.div
            className="absolute inset-x-0 bottom-0 bg-emerald-500/15 pointer-events-none"
            animate={{ height: `${fillPercent}%` }}
            transition={{ type: "spring", stiffness: 140, damping: 20 }}
          />

          {/* Token Grid */}
          <div className="relative z-10 grid grid-cols-4 gap-1.5 content-end">
            <AnimatePresence mode="popLayout">
              {Array.from({ length: wholeTokens }).map((_, idx) => (
                <motion.div
                  key={`tok-${idx}`}
                  layout
                  initial={{ scale: 0, opacity: 0, y: -16 }}
                  animate={{ scale: 1, opacity: 1, y: 0 }}
                  exit={{ scale: 0, opacity: 0, y: -12 }}
                  transition={{ type: "spring", stiffness: 420, damping: 24 }}
                  className="h-7 rounded-md bg-emerald-500/90 dark:bg-emerald-400/90 shadow-xs flex items-center justify-center text-[10px] font-mono font-bold text-emerald-950"
                >
                  T
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </motion.div>

        {/* Telemetry */}
        <div className="flex flex-col gap-2.5 text-sm">
          <div>
            <div className="text-xs text-muted-foreground">Available Tokens</div>
            <div className="text-2xl font-mono font-bold">
              {tokens.toFixed(1)}{" "}
              <span className="text-sm font-normal text-muted-foreground">
                / {capacity}
              </span>
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">Refill Rate</div>
            <div className="font-mono text-emerald-500 font-medium">
              +{refillRate} tok/s
            </div>
          </div>
          {lastPulse && (
            <motion.div
              key={lastPulse.id}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              className={`text-xs font-mono px-2 py-1 rounded border ${
                lastPulse.allowed
                  ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-500"
                  : "bg-destructive/10 border-destructive/30 text-destructive"
              }`}
            >
              {lastPulse.allowed ? "-1 token (200 OK)" : "Empty! (429)"}
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}

function LeakyBucketVisualizer({
  decision,
  lastPulse,
}: {
  decision: RateLimitDecision | null;
  lastPulse: { id: number; allowed: boolean } | null;
}) {
  const water = Number(decision?.state?.water ?? 0);
  const capacity = Number(decision?.state?.capacity ?? 10);
  const leakRate = Number(decision?.state?.leakRate ?? 2);
  const fillPercent = Math.min(100, Math.max(0, (water / capacity) * 100));

  return (
    <div className="flex flex-col items-center justify-center gap-4 py-4">
      <div className="flex items-center gap-6 w-full max-w-md justify-center">
        <div className="flex flex-col items-center">
          <motion.div
            animate={
              lastPulse && !lastPulse.allowed
                ? { x: [0, -6, 6, -4, 4, 0] }
                : { x: 0 }
            }
            transition={{ duration: 0.35 }}
            className="relative w-44 h-48 rounded-b-2xl border-2 border-t-0 border-border bg-muted/20 overflow-hidden flex flex-col justify-end shadow-inner"
          >
            {/* Overflow line */}
            <div className="absolute top-2 inset-x-2 border-t border-dashed border-destructive/50 text-[10px] font-mono text-destructive/80 text-right pt-0.5">
              overflow
            </div>

            {/* Water */}
            <motion.div
              className={`w-full ${
                fillPercent > 85
                  ? "bg-amber-500/70"
                  : "bg-sky-500/70 dark:bg-sky-400/70"
              }`}
              animate={{ height: `${fillPercent}%` }}
              transition={{ type: "spring", stiffness: 160, damping: 22 }}
            />
          </motion.div>

          {/* Constant leak spout */}
          <div className="w-4 h-3 bg-border rounded-b-sm" />
          <motion.div
            animate={
              water > 0
                ? { y: [0, 14], opacity: [1, 0] }
                : { y: 0, opacity: 0 }
            }
            transition={{
              repeat: water > 0 ? Infinity : 0,
              duration: Math.max(0.25, 1 / leakRate),
              ease: "easeIn",
            }}
            className="size-2.5 rounded-full bg-sky-400 mt-1"
          />
        </div>

        <div className="flex flex-col gap-2.5 text-sm">
          <div>
            <div className="text-xs text-muted-foreground">Queue Level</div>
            <div className="text-2xl font-mono font-bold">
              {water.toFixed(1)}{" "}
              <span className="text-sm font-normal text-muted-foreground">
                / {capacity}
              </span>
            </div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">Constant Leak</div>
            <div className="font-mono text-sky-400 font-medium">
              -{leakRate} req/s
            </div>
          </div>
          {lastPulse && (
            <motion.div
              key={lastPulse.id}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              className={`text-xs font-mono px-2 py-1 rounded border ${
                lastPulse.allowed
                  ? "bg-sky-500/10 border-sky-500/30 text-sky-400"
                  : "bg-destructive/10 border-destructive/30 text-destructive"
              }`}
            >
              {lastPulse.allowed ? "+1 queued (200 OK)" : "Overflow! (429)"}
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}

function FixedWindowVisualizer({
  decision,
  lastPulse,
}: {
  decision: RateLimitDecision | null;
  lastPulse: { id: number; allowed: boolean } | null;
}) {
  const count = Number(decision?.state?.count ?? 0);
  const limit = Number(decision?.state?.limit ?? 8);
  const windowMs = Number(decision?.state?.windowMs ?? 10000);
  const elapsedMs = Number(decision?.state?.elapsedMs ?? 0);
  const progressPct = Math.min(100, Math.max(0, (elapsedMs / windowMs) * 100));

  return (
    <div className="flex flex-col gap-5 py-4 max-w-lg mx-auto w-full">
      {/* Window Progress */}
      <div className="space-y-1.5">
        <div className="flex justify-between text-xs font-mono text-muted-foreground">
          <span>Current Window Progress</span>
          <span>
            {(elapsedMs / 1000).toFixed(1)}s / {(windowMs / 1000).toFixed(0)}s
          </span>
        </div>
        <div className="h-3 w-full rounded-full bg-muted overflow-hidden border">
          <motion.div
            className="h-full bg-violet-500"
            animate={{ width: `${progressPct}%` }}
            transition={{ duration: 0.2, ease: "linear" }}
          />
        </div>
      </div>

      {/* Slot Grid */}
      <div className="space-y-2">
        <div className="flex justify-between items-center text-xs text-muted-foreground">
          <span>Window Request Slots</span>
          <span className="font-mono font-semibold text-foreground">
            {count} / {limit} used
          </span>
        </div>
        <div className="grid grid-cols-8 gap-2">
          {Array.from({ length: limit }).map((_, idx) => {
            const filled = idx < count;
            return (
              <motion.div
                key={idx}
                animate={{
                  scale: filled ? 1 : 0.95,
                  backgroundColor: filled
                    ? "rgba(139, 92, 246, 0.85)"
                    : "rgba(128, 128, 128, 0.12)",
                }}
                transition={{ type: "spring", stiffness: 360, damping: 24 }}
                className="h-9 rounded-md border flex items-center justify-center font-mono text-xs font-semibold text-white"
              >
                {filled ? idx + 1 : ""}
              </motion.div>
            );
          })}
        </div>
      </div>

      {lastPulse && !lastPulse.allowed && (
        <motion.div
          key={lastPulse.id}
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-xs font-mono px-3 py-2 rounded-md bg-destructive/10 border border-destructive/30 text-destructive text-center"
        >
          Window limit reached ({limit}/{limit}) — waiting for next boundary reset
        </motion.div>
      )}
    </div>
  );
}

function computePositionedLogs(logs: number[], now: number, windowMs: number) {
  const offsets = [0, -14, 14, -28, 28, -40, 40];
  let clusterSlot = 0;
  let prevTs = -Infinity;
  let sameTsCount = 0;

  return logs.map((ts) => {
    const age = Math.max(0, now - ts);
    const pct = Math.min(97, Math.max(3, (1 - age / windowMs) * 100));
    sameTsCount = ts === prevTs ? sameTsCount + 1 : 0;
    if (ts - prevTs < 250) {
      clusterSlot += 1;
    } else {
      clusterSlot = 0;
    }
    prevTs = ts;
    const yOffset = offsets[clusterSlot % offsets.length];
    return { ts, key: `${ts}-${sameTsCount}`, age, pct, yOffset };
  });
}

function SlidingWindowLogVisualizer({
  decision,
}: {
  decision: RateLimitDecision | null;
  lastPulse: { id: number; allowed: boolean } | null;
}) {
  const logs = (decision?.state?.logs as number[] | undefined) ?? [];
  const limit = Number(decision?.state?.limit ?? 8);
  const windowMs = Number(decision?.state?.windowMs ?? 10000);
  const now = decision?.timestamp ?? 0;

  const positioned = computePositionedLogs(logs, now, windowMs);

  return (
    <div className="flex flex-col gap-4 py-4 max-w-lg mx-auto w-full">
      <div className="flex justify-between text-xs font-mono text-muted-foreground">
        <span>-{(windowMs / 1000).toFixed(0)}s ago</span>
        <span className="text-foreground font-semibold">
          Rolling Log: {logs.length} / {limit} timestamps
        </span>
        <span>now</span>
      </div>

      {/* Rolling Timeline */}
      <div className="relative h-28 rounded-xl border bg-muted/20 overflow-hidden px-3 flex items-center">
        <div className="absolute inset-x-0 top-1/2 h-px bg-border" />
        <AnimatePresence>
          {positioned.map(({ key, age, pct, yOffset }, idx) => (
            <motion.div
              key={key}
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1, left: `${pct}%`, y: yOffset }}
              exit={{ scale: 0, opacity: 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 25 }}
              style={{ left: `${pct}%` }}
              className="absolute -translate-x-1/2 size-3.5 rounded-full bg-amber-500 border-2 border-background shadow-sm"
              title={`Req #${idx + 1} · ${(age / 1000).toFixed(2)}s ago`}
            />
          ))}
        </AnimatePresence>
      </div>

      <p className="text-xs text-muted-foreground text-center">
        Every accepted request appends its exact timestamp. Entries older than{" "}
        <span className="font-mono">{(windowMs / 1000).toFixed(0)}s</span> are
        pruned on each check.
      </p>
    </div>
  );
}

function SlidingWindowCounterVisualizer({
  decision,
}: {
  decision: RateLimitDecision | null;
  lastPulse: { id: number; allowed: boolean } | null;
}) {
  const currentCount = Number(decision?.state?.currentCount ?? 0);
  const previousCount = Number(decision?.state?.previousCount ?? 0);
  const prevWeight = Number(decision?.state?.prevWeight ?? 1);
  const weightedCount = Number(decision?.state?.weightedCount ?? 0);
  const limit = Number(decision?.state?.limit ?? 8);

  const weightedPrev = previousCount * prevWeight;
  const pct = Math.min(100, (weightedCount / limit) * 100);

  return (
    <div className="flex flex-col gap-4 py-4 max-w-lg mx-auto w-full">
      <div className="grid grid-cols-3 gap-3 text-center">
        <div className="rounded-lg border bg-muted/20 p-3">
          <div className="text-[11px] text-muted-foreground">Previous Window</div>
          <div className="text-xl font-mono font-bold">{previousCount}</div>
          <div className="text-[11px] font-mono text-muted-foreground">
            × {(prevWeight * 100).toFixed(0)}% weight
          </div>
        </div>
        <div className="rounded-lg border bg-muted/20 p-3">
          <div className="text-[11px] text-muted-foreground">Current Window</div>
          <div className="text-xl font-mono font-bold text-cyan-400">
            {currentCount}
          </div>
          <div className="text-[11px] font-mono text-muted-foreground">
            × 100% weight
          </div>
        </div>
        <div className="rounded-lg border bg-cyan-500/10 border-cyan-500/30 p-3">
          <div className="text-[11px] text-cyan-400">Estimated Total</div>
          <div className="text-xl font-mono font-bold">
            {weightedCount.toFixed(2)}
          </div>
          <div className="text-[11px] font-mono text-muted-foreground">
            limit: {limit}
          </div>
        </div>
      </div>

      {/* Stacked Gauge */}
      <div className="space-y-1.5">
        <div className="h-5 w-full rounded-full bg-muted overflow-hidden border flex">
          <motion.div
            className="h-full bg-slate-500/70"
            animate={{ width: `${Math.min(100, (weightedPrev / limit) * 100)}%` }}
            transition={{ type: "spring", stiffness: 200, damping: 24 }}
            title={`Weighted previous: ${weightedPrev.toFixed(2)}`}
          />
          <motion.div
            className="h-full bg-cyan-500"
            animate={{
              width: `${Math.min(
                100 - Math.min(100, (weightedPrev / limit) * 100),
                (currentCount / limit) * 100
              )}%`,
            }}
            transition={{ type: "spring", stiffness: 200, damping: 24 }}
            title={`Current: ${currentCount}`}
          />
        </div>
        <div className="flex justify-between text-[11px] font-mono text-muted-foreground">
          <span>
            Formula: {previousCount} × {prevWeight.toFixed(2)} + {currentCount} ={" "}
            {weightedCount.toFixed(2)}
          </span>
          <span>{pct.toFixed(0)}% used</span>
        </div>
      </div>
    </div>
  );
}
