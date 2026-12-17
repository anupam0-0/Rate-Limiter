"use client";

import * as React from "react";
import { motion, AnimatePresence } from "motion/react";
import { Flame, RotateCcw, Send, Zap } from "lucide-react";

import type { AlgorithmId, RateLimitDecision } from "@/lib/rate-limiters/types";
import type { BackendServer, LoadBalancerId } from "@/lib/load-balancers/types";
import type { CircuitBreakerSnapshot } from "@/lib/resilience/circuit-breaker";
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
  value: string | null;
  remainingTtlMs: number;
  hits: number;
  misses: number;
}

interface BulkheadInfo {
  active: number;
  max: number;
}

interface DatabaseInfo {
  queries: number;
  errors: number;
  latencyMs: number;
}

export default function PipelinePage() {
  const [rateAlgo, setRateAlgo] = React.useState<AlgorithmId>("token-bucket");
  const [lbAlgo, setLbAlgo] = React.useState<LoadBalancerId>("round-robin");
  const [rl, setRl] = React.useState<RateLimitDecision | null>(null);
  const [servers, setServers] = React.useState<BackendServer[]>([]);
  const [cb, setCb] = React.useState<CircuitBreakerSnapshot | null>(null);
  const [cache, setCache] = React.useState<CacheInfo>({
    enabled: true,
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
  });
  const [traces, setTraces] = React.useState<PipelineTrace[]>([]);
  const [lastTrace, setLastTrace] = React.useState<LastPipelineTrace | null>(
    null
  );
  const [pulseKey, setPulseKey] = React.useState(0);

  const applyData = React.useCallback((data: Record<string, unknown>) => {
    if (data.rateAlgo) setRateAlgo(data.rateAlgo as AlgorithmId);
    if (data.lbAlgo) setLbAlgo(data.lbAlgo as LoadBalancerId);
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
    const res = await fetch("/api/pipeline", { cache: "no-store" });
    if (!res.ok) return;
    applyData(await res.json());
  }, [applyData]);

  React.useEffect(() => {
    const initial = setTimeout(fetchPipeline, 0);
    const timer = setInterval(fetchPipeline, 300);
    return () => {
      clearTimeout(initial);
      clearInterval(timer);
    };
  }, [fetchPipeline]);

  const sendTraffic = async (count = 1) => {
    const res = await fetch("/api/pipeline", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ count }),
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
            Watch requests traverse{" "}
            <strong className="text-foreground">Rate Limiter</strong> →{" "}
            <strong className="text-foreground">Cache</strong> →{" "}
            <strong className="text-foreground">Load Balancer</strong> →{" "}
            <strong className="text-foreground">Circuit Breaker & Bulkhead</strong> →{" "}
            <strong className="text-foreground">App Servers</strong> →{" "}
            <strong className="text-foreground">Database</strong>.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button onClick={() => sendTraffic(1)} className="gap-1.5">
            <Send className="size-3.5" />
            Send 1×
          </Button>
          <Button
            variant="secondary"
            onClick={() => sendTraffic(8)}
            className="gap-1.5"
          >
            <Zap className="size-3.5" />
            Burst 8×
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

      {/* Stage Controls */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">1. Rate Limiter</CardTitle>
            <CardDescription className="text-xs font-mono">
              {rl?.remaining ?? 0} / {rl?.limit ?? 12} left
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-1">
            {(["token-bucket", "fixed-window", "sliding-window-counter"] as const).map(
              (a) => (
                <Button
                  key={a}
                  size="xs"
                  variant={rateAlgo === a ? "secondary" : "outline"}
                  onClick={() => patchPipeline({ rateAlgo: a })}
                  className="text-[10px] font-mono"
                >
                  {a}
                </Button>
              )
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center justify-between">
              2. Cache Layer
              <Switch
                checked={cache.enabled}
                onCheckedChange={(v) => patchPipeline({ cacheEnabled: v })}
              />
            </CardTitle>
            <CardDescription className="text-xs font-mono">
              {cache.hits} hits · {cache.misses} misses
            </CardDescription>
          </CardHeader>
          <CardContent className="text-xs font-mono text-muted-foreground">
            {cache.value
              ? `Cached ${cache.value} (${(cache.remainingTtlMs / 1000).toFixed(1)}s)`
              : "Cache cold / expired"}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">3. Load Balancer & Nodes</CardTitle>
            <CardDescription className="text-xs font-mono">
              {lbAlgo}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex flex-wrap gap-1">
              {(["round-robin", "least-connections", "random"] as const).map(
                (a) => (
                  <Button
                    key={a}
                    size="xs"
                    variant={lbAlgo === a ? "secondary" : "outline"}
                    onClick={() => patchPipeline({ lbAlgo: a })}
                    className="text-[10px] font-mono"
                  >
                    {a}
                  </Button>
                )
              )}
            </div>
            <div className="grid grid-cols-2 gap-1">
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

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">4. Guard & Database</CardTitle>
            <CardDescription className="text-xs font-mono">
              DB: {db.queries} queries · {db.errors} errs
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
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
                Click &ldquo;Send 1×&rdquo; or &ldquo;Burst 8×&rdquo; to trace requests through all 6 stages.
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
