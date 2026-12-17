"use client";

import * as React from "react";
import { motion } from "motion/react";
import { Database, Flame, RotateCcw, ShieldCheck, Zap } from "lucide-react";

import type { StampedeMode } from "@/app/api/cache/stampede/route";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";

const firstVal = (v: number | readonly number[]) =>
  Array.isArray(v) ? v[0] : (v as number);

interface CallerOutcome {
  callerId: number;
  path: "cache-hit" | "coalesced" | "db-query" | "xfetch-refresh";
  latencyMs: number;
}

export default function CacheStampedePage() {
  const [mode, setMode] = React.useState<StampedeMode>("unprotected");
  const [callers, setCallers] = React.useState(20);
  const [ttlMs, setTtlMs] = React.useState(8000);
  const [remainingTtlMs, setRemainingTtlMs] = React.useState(0);
  const [dbQueries, setDbQueries] = React.useState(0);
  const [coalescedHits, setCoalescedHits] = React.useState(0);
  const [cacheHits, setCacheHits] = React.useState(0);
  const [lastDbWave, setLastDbWave] = React.useState(0);
  const [outcomes, setOutcomes] = React.useState<CallerOutcome[]>([]);

  const fetchState = React.useCallback(async () => {
    try {
      const res = await fetch("/api/cache/stampede", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setRemainingTtlMs(data.remainingTtlMs ?? 0);
      setTtlMs(data.ttlMs ?? 8000);
      setDbQueries(data.dbQueries ?? 0);
      setCoalescedHits(data.coalescedHits ?? 0);
      setCacheHits(data.cacheHits ?? 0);
    } catch {
      // Ignore transient/aborted poll errors
    }
  }, []);

  React.useEffect(() => {
    const initial = setTimeout(fetchState, 0);
    const timer = setInterval(fetchState, 250);
    return () => {
      clearTimeout(initial);
      clearInterval(timer);
    };
  }, [fetchState]);

  const fireWave = async (selectedMode = mode) => {
    const res = await fetch("/api/cache/stampede", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: selectedMode, callers }),
    });
    if (!res.ok) return;
    const data = await res.json();
    setOutcomes(data.outcomes ?? []);
    setLastDbWave(data.dbQueriesThisWave ?? 0);
    if (data.state) {
      setRemainingTtlMs(data.state.remainingTtlMs ?? 0);
      setDbQueries(data.state.dbQueries ?? 0);
      setCoalescedHits(data.state.coalescedHits ?? 0);
      setCacheHits(data.state.cacheHits ?? 0);
    }
  };

  const patchState = async (payload: Record<string, unknown>) => {
    const res = await fetch("/api/cache/stampede", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      const data = await res.json();
      setRemainingTtlMs(data.remainingTtlMs ?? 0);
      setTtlMs(data.ttlMs ?? 8000);
      setDbQueries(data.dbQueries ?? 0);
      setCoalescedHits(data.coalescedHits ?? 0);
      setCacheHits(data.cacheHits ?? 0);
    }
  };

  const isExpired = remainingTtlMs === 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight">
              Cache Stampede Protection
            </h1>
            <Badge variant="secondary" className="font-mono">
              Singleflight + XFetch
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground max-w-2xl">
            Fire {callers} concurrent requests at an expired cache key—compare
            all {callers} slamming the DB under Cache-Aside vs. coalescing into
            1 DB query with Singleflight & Probabilistic Early Expiration.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button onClick={() => fireWave()} className="gap-1.5">
            <Zap className="size-3.5" />
            Fire {callers}× Concurrent
          </Button>
          <Button
            variant="secondary"
            onClick={() => patchState({ expireNow: true })}
            className="gap-1.5"
          >
            <Flame className="size-3.5" />
            Expire Key Now
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              patchState({ reset: true });
              setOutcomes([]);
              setLastDbWave(0);
            }}
            className="gap-1.5"
          >
            <RotateCcw className="size-3.5" />
            Reset
          </Button>
        </div>
      </div>

      {/* Mode Selector */}
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant={mode === "unprotected" ? "destructive" : "outline"}
          onClick={() => setMode("unprotected")}
        >
          1. Cache-Aside (Unprotected Stampede)
        </Button>
        <Button
          size="sm"
          variant={mode === "singleflight" ? "default" : "outline"}
          onClick={() => setMode("singleflight")}
        >
          2. Singleflight (Request Coalescing)
        </Button>
        <Button
          size="sm"
          variant={mode === "singleflight-xfetch" ? "default" : "outline"}
          onClick={() => setMode("singleflight-xfetch")}
        >
          3. Singleflight + XFetch (Early Refresh)
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* 20-Caller Visualizer */}
        <Card className="lg:col-span-8">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <CardTitle className="text-base">
                Concurrent Callers → Cache → Database
              </CardTitle>
              <Badge
                variant={isExpired ? "destructive" : "secondary"}
                className="font-mono text-xs"
              >
                {isExpired
                  ? "KEY EXPIRED (COLD)"
                  : `CACHED · ${(remainingTtlMs / 1000).toFixed(1)}s TTL`}
              </Badge>
            </div>
            <CardDescription>
              Last wave DB impact:{" "}
              <strong
                className={
                  lastDbWave > 1 ? "text-destructive" : "text-emerald-500"
                }
              >
                {lastDbWave} DB {lastDbWave === 1 ? "query" : "queries"}
              </strong>{" "}
              for {callers} concurrent callers
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
              {(outcomes.length > 0
                ? outcomes
                : Array.from({ length: callers }, (_, i) => ({
                    callerId: i + 1,
                    path: "cache-hit" as const,
                    latencyMs: 0,
                  }))
              ).map((o) => {
                const isDb = o.path === "db-query" || o.path === "xfetch-refresh";
                const isCoalesced = o.path === "coalesced";
                const active = outcomes.length > 0;
                return (
                  <motion.div
                    key={o.callerId}
                    animate={{ scale: active ? [0.92, 1] : 1 }}
                    transition={{ duration: 0.2 }}
                    className={`rounded-lg border p-2 text-center font-mono text-[10px] ${
                      !active
                        ? "bg-muted/20 text-muted-foreground"
                        : isDb
                        ? "bg-destructive/15 border-destructive/50 text-destructive"
                        : isCoalesced
                        ? "bg-sky-500/15 border-sky-500/40 text-sky-400"
                        : "bg-emerald-500/15 border-emerald-500/40 text-emerald-400"
                    }`}
                    title={`Caller #${o.callerId}: ${o.path} (${o.latencyMs}ms)`}
                  >
                    <div className="font-bold">#{o.callerId}</div>
                    <div className="truncate mt-0.5">
                      {!active
                        ? "idle"
                        : isDb
                        ? "DB"
                        : isCoalesced
                        ? "COAL"
                        : "HIT"}
                    </div>
                  </motion.div>
                );
              })}
            </div>

            <div className="grid grid-cols-3 gap-3 text-center font-mono text-xs pt-2 border-t">
              <div className="rounded-lg border p-2.5 bg-muted/20">
                <div className="text-muted-foreground text-[11px] flex items-center justify-center gap-1">
                  <Database className="size-3" /> Total DB Queries
                </div>
                <div className="text-xl font-bold text-destructive">
                  {dbQueries}
                </div>
              </div>
              <div className="rounded-lg border p-2.5 bg-muted/20">
                <div className="text-muted-foreground text-[11px] flex items-center justify-center gap-1">
                  <ShieldCheck className="size-3" /> Coalesced Callers
                </div>
                <div className="text-xl font-bold text-sky-400">
                  {coalescedHits}
                </div>
              </div>
              <div className="rounded-lg border p-2.5 bg-muted/20">
                <div className="text-muted-foreground text-[11px]">
                  Total Cache Hits
                </div>
                <div className="text-xl font-bold text-emerald-500">
                  {cacheHits}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Controls */}
        <Card className="lg:col-span-4">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Stampede Controls</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <Label>Concurrent Callers</Label>
                <span className="font-mono font-semibold">{callers}</span>
              </div>
              <Slider
                min={5}
                max={30}
                step={5}
                value={[callers]}
                onValueChange={(v) => setCallers(firstVal(v))}
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <Label>Cache TTL</Label>
                <span className="font-mono font-semibold">
                  {(ttlMs / 1000).toFixed(0)}s
                </span>
              </div>
              <Slider
                min={3000}
                max={15000}
                step={1000}
                value={[ttlMs]}
                onValueChange={(v) => {
                  const val = firstVal(v);
                  setTtlMs(val);
                  patchState({ ttlMs: val });
                }}
              />
            </div>

            <div className="rounded-lg border p-3 text-xs text-muted-foreground space-y-1.5 bg-muted/20">
              <div className="font-semibold text-foreground">Try this demo:</div>
              <p>1. Click <strong>Expire Key Now</strong>.</p>
              <p>2. In <strong>Unprotected</strong> mode, fire 20× → <strong>20 DB queries</strong>.</p>
              <p>3. Expire again, switch to <strong>Singleflight</strong>, fire 20× → <strong>1 DB query + 19 coalesced</strong>!</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </motion.div>
  );
}
