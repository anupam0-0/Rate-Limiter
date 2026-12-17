"use client";

import * as React from "react";
import { motion, AnimatePresence } from "motion/react";
import { Flame, Pencil, RotateCcw, Send, Zap } from "lucide-react";

import { ALGORITHMS, type AlgorithmId, type RateLimitDecision } from "@/lib/rate-limiters/types";
import { LOAD_BALANCERS, type BackendServer, type LoadBalancerId } from "@/lib/load-balancers/types";
import { CACHE_ALGORITHMS, type CacheAlgorithmId } from "@/lib/cache/types";
import type { CircuitBreakerSnapshot } from "@/lib/resilience/circuit-breaker";
import type { JitterStrategy } from "@/lib/resilience/retry-jitter";
import type {
  CacheInvalidationMode,
  CachePatternMode,
  StampedeMode,
} from "@/app/api/pipeline/route";
import {
  PipelineDiagram,
  type LastPipelineTrace,
} from "@/components/pipeline-diagram";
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
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";

const firstVal = (v: number | readonly number[]) =>
  Array.isArray(v) ? v[0] : (v as number);

interface PipelineTrace extends LastPipelineTrace {
  message: string;
}

interface CacheInfo {
  enabled: boolean;
  algo: CacheAlgorithmId;
  value: string | null;
  remainingTtlMs: number;
  hits: number;
  misses: number;
  stale?: boolean;
}

interface BulkheadInfo {
  active: number;
  max: number;
}

interface DatabaseInfo {
  queries: number;
  errors: number;
  latencyMs: number;
  version?: number;
}

const CACHE_KEYS = ["item:A", "item:B", "item:C", "item:D", "item:E"];
const CACHE_PATTERNS: CachePatternMode[] = [
  "cache-aside",
  "read-through",
  "write-through",
  "write-behind",
  "write-around",
];
const INVALIDATIONS: CacheInvalidationMode[] = [
  "ttl",
  "purge",
  "write-through",
  "surrogate-tag",
];
const STAMPEDE_MODES: StampedeMode[] = [
  "unprotected",
  "singleflight",
  "singleflight-xfetch",
];
const RETRY_STRATEGIES: JitterStrategy[] = [
  "none",
  "exponential",
  "full-jitter",
  "equal-jitter",
  "decorrelated-jitter",
];

export default function PipelinePage() {
  const [rateAlgo, setRateAlgo] = React.useState<AlgorithmId>("token-bucket");
  const [lbAlgo, setLbAlgo] = React.useState<LoadBalancerId>("round-robin");
  const [cacheAlgo, setCacheAlgo] = React.useState<CacheAlgorithmId>("lru");
  const [cachePattern, setCachePattern] = React.useState<CachePatternMode>("cache-aside");
  const [cacheInvalidation, setCacheInvalidation] = React.useState<CacheInvalidationMode>("ttl");
  const [stampedeMode, setStampedeMode] = React.useState<StampedeMode>("singleflight");
  const [retryStrategy, setRetryStrategy] = React.useState<JitterStrategy>("full-jitter");
  const [cacheKey, setCacheKey] = React.useState("item:A");
  const [rl, setRl] = React.useState<RateLimitDecision | null>(null);
  const [servers, setServers] = React.useState<BackendServer[]>([]);
  const [cb, setCb] = React.useState<CircuitBreakerSnapshot | null>(null);
  const [cache, setCache] = React.useState<CacheInfo>({
    enabled: true,
    algo: "lru",
    value: null,
    remainingTtlMs: 0,
    hits: 0,
    misses: 0,
  });
  const [bulkhead, setBulkhead] = React.useState<BulkheadInfo>({
    active: 0,
    max: 6,
  });
  const [db, setDb] = React.useState<DatabaseInfo>({
    queries: 0,
    errors: 0,
    latencyMs: 45,
    version: 1,
  });
  const [traces, setTraces] = React.useState<PipelineTrace[]>([]);
  const [lastTrace, setLastTrace] = React.useState<LastPipelineTrace | null>(
    null
  );
  const [pulseKey, setPulseKey] = React.useState(0);

  const applyData = React.useCallback((data: Record<string, unknown>) => {
    if (data.rateAlgo) setRateAlgo(data.rateAlgo as AlgorithmId);
    if (data.lbAlgo) setLbAlgo(data.lbAlgo as LoadBalancerId);
    if (data.cacheAlgo) setCacheAlgo(data.cacheAlgo as CacheAlgorithmId);
    if (data.cachePattern) setCachePattern(data.cachePattern as CachePatternMode);
    if (data.cacheInvalidation) setCacheInvalidation(data.cacheInvalidation as CacheInvalidationMode);
    if (data.stampedeMode) setStampedeMode(data.stampedeMode as StampedeMode);
    if (data.retryStrategy) setRetryStrategy(data.retryStrategy as JitterStrategy);
    if (typeof data.cacheKey === "string") setCacheKey(data.cacheKey);
    if (data.rateLimit) setRl(data.rateLimit as RateLimitDecision);
    if (data.loadBalancer) {
      const lb = data.loadBalancer as { servers?: BackendServer[] };
      setServers(lb.servers ?? []);
    }
    if (data.circuitBreaker) setCb(data.circuitBreaker as CircuitBreakerSnapshot);
    if (data.cache) setCache(data.cache as CacheInfo);
    if (data.bulkhead) setBulkhead(data.bulkhead as BulkheadInfo);
    if (data.database) setDb(data.database as DatabaseInfo);
  }, []);

  const fetchPipeline = React.useCallback(async () => {
    try {
      const res = await fetch("/api/pipeline", { cache: "no-store" });
      if (!res.ok) return;
      applyData(await res.json());
    } catch {
      // Ignore transient/aborted poll errors
    }
  }, [applyData]);

  React.useEffect(() => {
    const initial = setTimeout(fetchPipeline, 0);
    const timer = setInterval(fetchPipeline, 300);
    return () => {
      clearTimeout(initial);
      clearInterval(timer);
    };
  }, [fetchPipeline]);

  const sendTraffic = async (count = 1, operation: "read" | "write" = "read") => {
    const res = await fetch("/api/pipeline", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ count, cacheKey, operation }),
    });
    const data = await res.json();
    applyData(data);
    if (Array.isArray(data.traces) && data.traces.length > 0) {
      const list = data.traces as PipelineTrace[];
      setLastTrace(list[list.length - 1]);
      setPulseKey((k) => k + 1);
      setTraces((prev) => [...list.reverse(), ...prev].slice(0, 35));
    }
  };

  const patchPipeline = async (payload: Record<string, unknown>) => {
    const res = await fetch("/api/pipeline", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) applyData(await res.json());
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div className="space-y-1.5">
          <Badge variant="outline" className="font-mono text-xs">
            Full 6-Stage Distributed Architecture
          </Badge>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">
            End-to-End Request Pipeline
          </h1>
          <p className="text-sm text-muted-foreground max-w-2xl">
            Mix and match <strong>all Rate Limiters</strong>,{" "}
            <strong>all Cache Algos / Patterns / Invalidations / Stampede</strong>,{" "}
            <strong>all Load Balancers</strong>, and{" "}
            <strong>all Resilience strategies</strong>.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button onClick={() => sendTraffic(1, "read")} className="gap-1.5">
            <Send className="size-3.5" />
            Read 1×
          </Button>
          <Button
            variant="secondary"
            onClick={() => sendTraffic(8, "read")}
            className="gap-1.5"
          >
            <Zap className="size-3.5" />
            Burst 8×
          </Button>
          <Button
            variant="secondary"
            onClick={() => sendTraffic(1, "write")}
            className="gap-1.5"
          >
            <Pencil className="size-3.5" />
            Write DB
          </Button>
          <Button
            variant="outline"
            onClick={() => patchPipeline({ expireCache: true })}
            className="gap-1.5"
          >
            <Flame className="size-3.5" />
            Expire Cache
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              patchPipeline({ reset: true });
              setTraces([]);
              setLastTrace(null);
            }}
            className="gap-1.5"
          >
            <RotateCcw className="size-3.5" />
            Reset
          </Button>
        </div>
      </div>

      {/* Live SVG Architecture Diagram */}
      <PipelineDiagram
        rateRemaining={rl?.remaining ?? 12}
        rateLimit={rl?.limit ?? 12}
        cacheEnabled={cache.enabled}
        cacheValue={cache.value}
        circuitState={cb?.state ?? "CLOSED"}
        bulkheadActive={bulkhead.active}
        bulkheadMax={bulkhead.max}
        servers={servers}
        dbQueries={db.queries}
        dbErrors={db.errors}
        lastTrace={lastTrace}
        pulseKey={pulseKey}
      />

      {/* Stage Controls Row-Wise */}
      <div className="grid gap-4 grid-cols-1 md:grid-cols-2 xl:grid-cols-4">
        {/* 1. Rate Limiter */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">1. Rate Limiter (All 5)</CardTitle>
            <CardDescription className="text-xs font-mono">
              {rl?.remaining ?? 0} / {rl?.limit ?? 12} left
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-1.5">
            {ALGORITHMS.map((a) => (
              <Button
                key={a.id}
                size="xs"
                variant={rateAlgo === a.id ? "default" : "outline"}
                onClick={() => patchPipeline({ rateAlgo: a.id })}
                className="text-[10px] font-mono"
              >
                {a.shortName}
              </Button>
            ))}
          </CardContent>
        </Card>

        {/* 2. Cache Algos + Patterns + Invalidation + Stampede */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center justify-between">
              2. Cache (All Variations)
              <Switch
                checked={cache.enabled}
                onCheckedChange={(v) => patchPipeline({ cacheEnabled: v })}
              />
            </CardTitle>
            <CardDescription className="text-xs font-mono">
              {cache.hits}H / {cache.misses}M · {cache.stale ? "STALE" : cache.value ?? "COLD"}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5 text-[10px]">
            <div className="space-y-1">
              <div className="text-muted-foreground font-mono">Eviction Algo</div>
              <div className="flex flex-wrap gap-1">
                {CACHE_ALGORITHMS.map((c) => (
                  <Button
                    key={c.id}
                    size="xs"
                    variant={cacheAlgo === c.id ? "default" : "outline"}
                    onClick={() => patchPipeline({ cacheAlgo: c.id })}
                    className="text-[10px] font-mono h-5 px-1.5"
                  >
                    {c.shortName}
                  </Button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <div className="text-muted-foreground font-mono">Pattern</div>
              <div className="flex flex-wrap gap-1">
                {CACHE_PATTERNS.map((pt) => (
                  <Button
                    key={pt}
                    size="xs"
                    variant={cachePattern === pt ? "secondary" : "outline"}
                    onClick={() => patchPipeline({ cachePattern: pt })}
                    className="text-[9px] font-mono h-5 px-1.5"
                  >
                    {pt}
                  </Button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <div className="text-muted-foreground font-mono">Invalidation</div>
              <div className="flex flex-wrap gap-1">
                {INVALIDATIONS.map((inv) => (
                  <Button
                    key={inv}
                    size="xs"
                    variant={cacheInvalidation === inv ? "secondary" : "outline"}
                    onClick={() => patchPipeline({ cacheInvalidation: inv })}
                    className="text-[9px] font-mono h-5 px-1.5"
                  >
                    {inv}
                  </Button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <div className="text-muted-foreground font-mono">Stampede Protection</div>
              <div className="flex flex-wrap gap-1">
                {STAMPEDE_MODES.map((sm) => (
                  <Button
                    key={sm}
                    size="xs"
                    variant={stampedeMode === sm ? "secondary" : "outline"}
                    onClick={() => patchPipeline({ stampedeMode: sm })}
                    className="text-[9px] font-mono h-5 px-1.5"
                  >
                    {sm === "singleflight-xfetch" ? "xfetch" : sm}
                  </Button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <div className="text-muted-foreground font-mono">
                Target Cache Key (for Read / Write)
              </div>
              <div className="flex flex-wrap gap-1">
                {CACHE_KEYS.map((k) => (
                  <Button
                    key={k}
                    size="xs"
                    variant={cacheKey === k ? "secondary" : "ghost"}
                    onClick={() => {
                      setCacheKey(k);
                      patchPipeline({ cacheKey: k });
                    }}
                    className="text-[9px] font-mono h-5 px-1.5"
                  >
                    {k}
                  </Button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 3. Load Balancer */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">3. Load Balancer (All 5)</CardTitle>
            <CardDescription className="text-xs font-mono">
              Active: {lbAlgo}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            <div className="flex flex-wrap gap-1.5">
              {LOAD_BALANCERS.map((lb) => (
                <Button
                  key={lb.id}
                  size="xs"
                  variant={lbAlgo === lb.id ? "default" : "outline"}
                  onClick={() => patchPipeline({ lbAlgo: lb.id })}
                  className="text-[10px] font-mono"
                >
                  {lb.shortName}
                </Button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {servers.map((srv) => (
                <Button
                  key={srv.id}
                  size="xs"
                  variant={srv.healthy ? "outline" : "destructive"}
                  onClick={() => patchPipeline({ toggleHealth: srv.id })}
                  className="justify-between font-mono text-[10px]"
                >
                  <span>{srv.name.replace("Server ", "S")}</span>
                  <span>{srv.totalRequests}</span>
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* 4. Guard, Retry/Jitter & Database */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">4. Resilience & DB</CardTitle>
            <CardDescription className="text-xs font-mono">
              CB: {cb?.state ?? "CLOSED"} · DB v{db.version ?? 1} ({db.queries}q)
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="space-y-1">
              <div className="text-[10px] text-muted-foreground font-mono">
                Retry / Jitter (on DB failure)
              </div>
              <div className="flex flex-wrap gap-1">
                {RETRY_STRATEGIES.map((rs) => (
                  <Button
                    key={rs}
                    size="xs"
                    variant={retryStrategy === rs ? "secondary" : "outline"}
                    onClick={() => patchPipeline({ retryStrategy: rs })}
                    className="text-[9px] font-mono h-5 px-1.5"
                  >
                    {rs}
                  </Button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between">
                <Label className="text-[11px]">DB Error Rate</Label>
                <span className="font-mono">{cb?.simulatedFailureRate ?? 20}%</span>
              </div>
              <Slider
                min={0}
                max={100}
                step={10}
                value={[cb?.simulatedFailureRate ?? 20]}
                onValueChange={(v) =>
                  patchPipeline({ failureRate: firstVal(v) })
                }
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between">
                <Label className="text-[11px]">Bulkhead Max</Label>
                <span className="font-mono">{bulkhead.max}</span>
              </div>
              <Slider
                min={1}
                max={12}
                step={1}
                value={[bulkhead.max]}
                onValueChange={(v) =>
                  patchPipeline({ bulkheadMax: firstVal(v) })
                }
              />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Trace Log */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Pipeline Request Trace</CardTitle>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-56 pr-3">
            {traces.length === 0 ? (
              <div className="h-44 flex items-center justify-center text-xs text-muted-foreground">
                Click &ldquo;Read 1×&rdquo;, &ldquo;Burst 8×&rdquo;, or &ldquo;Write DB&rdquo; to trace requests through all 6 stages.
              </div>
            ) : (
              <div className="space-y-1.5">
                <AnimatePresence initial={false}>
                  {traces.map((t, i) => (
                    <motion.div
                      key={`${i}-${t.message}`}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="flex items-center justify-between rounded-md border px-3 py-1.5 text-xs font-mono bg-muted/20"
                    >
                      <div className="flex items-center gap-2.5">
                        <Badge
                          variant={
                            t.finalStatus === 200 ? "secondary" : "destructive"
                          }
                          className="h-5 px-1.5 text-[10px]"
                        >
                          {t.finalStatus}
                        </Badge>
                        <span>{t.message}</span>
                      </div>
                      <span className="text-muted-foreground">
                        stage: {t.stoppedAt}
                      </span>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}
          </ScrollArea>
        </CardContent>
      </Card>
    </motion.div>
  );
}
