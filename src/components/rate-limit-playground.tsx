"use client";

import * as React from "react";
import { motion, AnimatePresence } from "motion/react";
import { Play, RotateCcw, Send, Zap } from "lucide-react";

import {
  ALGORITHMS,
  type AlgorithmId,
  type RateLimitConfig,
  type RateLimitDecision,
} from "@/lib/rate-limiters/types";
import { AlgorithmVisualizer } from "@/components/visualizers";
import {
  ThroughputChart,
  type ThroughputSample,
} from "@/components/throughput-chart";
import { CodeExportButton } from "@/components/code-export";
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

interface LogEntry {
  id: number;
  status: 200 | 429;
  remaining: number;
  limit: number;
  retryAfterMs: number;
  latencyMs: number;
  time: string;
}

interface PlaygroundProps {
  algorithm: AlgorithmId;
  pros: string[];
  cons: string[];
}

const firstVal = (v: number | readonly number[]) =>
  Array.isArray(v) ? v[0] : (v as number);

export function RateLimitPlayground({ algorithm, pros, cons }: PlaygroundProps) {
  const meta = ALGORITHMS.find((a) => a.id === algorithm)!;
  const [decision, setDecision] = React.useState<RateLimitDecision | null>(null);
  const [config, setConfig] = React.useState<Required<RateLimitConfig>>({
    capacity: 10,
    refillRate: 2,
    leakRate: 2,
    limit: 8,
    windowMs: 10000,
  });
  const [logs, setLogs] = React.useState<LogEntry[]>([]);
  const [autoTraffic, setAutoTraffic] = React.useState(false);
  const [autoRps, setAutoRps] = React.useState(3);
  const [lastPulse, setLastPulse] = React.useState<{
    id: number;
    allowed: boolean;
  } | null>(null);
  const [samples, setSamples] = React.useState<ThroughputSample[]>(() =>
    Array.from({ length: 24 }, () => ({ ok: 0, blocked: 0 }))
  );

  const logIdRef = React.useRef(1);

  const fetchSnapshot = React.useCallback(async () => {
    try {
      const res = await fetch(`/api/rate-limit/${algorithm}?key=playground`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = await res.json();
      setDecision(data.decision);
      if (data.config) setConfig(data.config);
    } catch {
      // Ignore transient/aborted poll errors
    }
  }, [algorithm]);

  React.useEffect(() => {
    const initial = setTimeout(fetchSnapshot, 0);
    const timer = setInterval(fetchSnapshot, 250);
    return () => {
      clearTimeout(initial);
      clearInterval(timer);
    };
  }, [fetchSnapshot]);

  const sendRequests = React.useCallback(
    async (count = 1) => {
      const t0 = performance.now();
      const res = await fetch(`/api/rate-limit/${algorithm}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: "playground", count }),
      });
      const latencyMs = Math.round(performance.now() - t0);
      const data = await res.json();
      setDecision(data.decision);

      const newDecisions: RateLimitDecision[] = data.decisions ?? [data.decision];
      const nowStr = new Date().toLocaleTimeString();

      const entries: LogEntry[] = newDecisions.map((d) => {
        const id = logIdRef.current++;
        return {
          id,
          status: d.allowed ? 200 : 429,
          remaining: d.remaining,
          limit: d.limit,
          retryAfterMs: d.retryAfterMs,
          latencyMs,
          time: nowStr,
        };
      });

      const last = newDecisions[newDecisions.length - 1];
      const okBatch = newDecisions.filter((d) => d.allowed).length;
      const blockedBatch = newDecisions.length - okBatch;
      setSamples((prev) => [
        ...prev.slice(1),
        { ok: okBatch, blocked: blockedBatch },
      ]);
      setLastPulse({ id: entries[entries.length - 1].id, allowed: last.allowed });
      setLogs((prev) => [...entries.reverse(), ...prev].slice(0, 40));
    },
    [algorithm]
  );

  React.useEffect(() => {
    if (!autoTraffic) return;
    const intervalMs = Math.max(100, Math.round(1000 / autoRps));
    const timer = setInterval(() => {
      sendRequests(1);
    }, intervalMs);
    return () => clearInterval(timer);
  }, [autoTraffic, autoRps, sendRequests]);

  const updateConfig = async (patch: RateLimitConfig) => {
    setConfig((prev) => ({ ...prev, ...patch }));
    const res = await fetch(`/api/rate-limit/${algorithm}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: "playground", config: patch }),
    });
    if (res.ok) {
      const data = await res.json();
      setDecision(data.decision);
    }
  };

  const resetLimiter = async () => {
    setAutoTraffic(false);
    const res = await fetch(`/api/rate-limit/${algorithm}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: "playground", reset: true }),
    });
    if (res.ok) {
      const data = await res.json();
      setDecision(data.decision);
      setLogs([]);
      setLastPulse(null);
      setSamples(Array.from({ length: 24 }, () => ({ ok: 0, blocked: 0 })));
    }
  };

  const isBucket = algorithm === "token-bucket" || algorithm === "leaky-bucket";
  const allowedCount = logs.filter((l) => l.status === 200).length;
  const blockedCount = logs.filter((l) => l.status === 429).length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight">
              {meta.name}
            </h1>
            <Badge variant="secondary" className="font-mono">
              {meta.timeComplexity}
            </Badge>
            <Badge variant="outline" className="font-mono">
              {meta.spaceComplexity}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground max-w-2xl">
            {meta.tagline}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0 md:justify-end">
          <Button onClick={() => sendRequests(1)} className="gap-1.5">
            <Send className="size-3.5" />
            Send Request
          </Button>
          <Button
            variant="secondary"
            onClick={() => sendRequests(5)}
            className="gap-1.5"
          >
            <Zap className="size-3.5" />
            Burst (5x)
          </Button>
          <Button
            variant="outline"
            onClick={() => sendRequests(15)}
            className="gap-1.5"
            title="Simulate high-RPS flood"
          >
            DDoS (15x)
          </Button>
          <CodeExportButton
            kind="rate-limit"
            algorithm={algorithm}
            config={config}
          />
          <Button variant="outline" onClick={resetLimiter} className="gap-1.5">
            <RotateCcw className="size-3.5" />
            Reset
          </Button>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Visualizer Card */}
        <Card className="lg:col-span-7">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Live State Visualizer</CardTitle>
              <div className="flex items-center gap-2 font-mono text-xs">
                <span className="text-emerald-500">{allowedCount} OK</span>
                <span className="text-muted-foreground">·</span>
                <span className="text-destructive">{blockedCount} 429</span>
              </div>
            </div>
            <CardDescription>
              Real-time state from{" "}
              <code className="font-mono text-xs">/api/rate-limit/{algorithm}</code>
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <AlgorithmVisualizer
              algorithm={algorithm}
              decision={decision}
              lastPulse={lastPulse}
            />
            <ThroughputChart
              samples={samples}
              okLabel="200 OK"
              blockedLabel="429"
              onClear={() =>
                setSamples(Array.from({ length: 24 }, () => ({ ok: 0, blocked: 0 })))
              }
            />
          </CardContent>
        </Card>

        {/* Controls Card */}
        <Card className="lg:col-span-5">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Parameters & Traffic</CardTitle>
            <CardDescription>
              Tune algorithm settings on the fly
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {isBucket ? (
              <>
                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <Label>Bucket Capacity</Label>
                    <span className="font-mono font-semibold">
                      {config.capacity}
                    </span>
                  </div>
                  <Slider
                    min={2}
                    max={20}
                    step={1}
                    value={[config.capacity]}
                    onValueChange={(v) => updateConfig({ capacity: firstVal(v) })}
                  />
                </div>

                {algorithm === "token-bucket" ? (
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs">
                      <Label>Refill Rate</Label>
                      <span className="font-mono font-semibold">
                        {config.refillRate} tok/s
                      </span>
                    </div>
                    <Slider
                      min={0.5}
                      max={10}
                      step={0.5}
                      value={[config.refillRate]}
                      onValueChange={(v) => updateConfig({ refillRate: firstVal(v) })}
                    />
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs">
                      <Label>Leak Rate</Label>
                      <span className="font-mono font-semibold">
                        {config.leakRate} req/s
                      </span>
                    </div>
                    <Slider
                      min={0.5}
                      max={10}
                      step={0.5}
                      value={[config.leakRate]}
                      onValueChange={(v) => updateConfig({ leakRate: firstVal(v) })}
                    />
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <Label>Request Limit</Label>
                    <span className="font-mono font-semibold">
                      {config.limit} req
                    </span>
                  </div>
                  <Slider
                    min={2}
                    max={16}
                    step={1}
                    value={[config.limit]}
                    onValueChange={(v) => updateConfig({ limit: firstVal(v) })}
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <Label>Window Size</Label>
                    <span className="font-mono font-semibold">
                      {(config.windowMs / 1000).toFixed(0)}s
                    </span>
                  </div>
                  <Slider
                    min={3000}
                    max={30000}
                    step={1000}
                    value={[config.windowMs]}
                    onValueChange={(v) => updateConfig({ windowMs: firstVal(v) })}
                  />
                </div>
              </>
            )}

            <div className="pt-2 border-t space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Play className="size-3.5 text-muted-foreground" />
                  <Label htmlFor="auto-traffic" className="text-xs font-medium">
                    Auto-Traffic Generator
                  </Label>
                </div>
                <Switch
                  id="auto-traffic"
                  checked={autoTraffic}
                  onCheckedChange={setAutoTraffic}
                />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>Auto Rate</span>
                  <span className="font-mono">{autoRps} req/s</span>
                </div>
                <Slider
                  min={1}
                  max={10}
                  step={1}
                  value={[autoRps]}
                  onValueChange={(v) => setAutoRps(firstVal(v))}
                />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Bottom Grid: HTTP Log & Trade-offs */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">HTTP Response Stream</CardTitle>
            <CardDescription>
              Live responses with standard{" "}
              <code className="font-mono text-xs">X-RateLimit-*</code> headers
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-56 pr-3">
              {logs.length === 0 ? (
                <div className="h-44 flex items-center justify-center text-xs text-muted-foreground">
                  Click &ldquo;Send Request&rdquo; or enable Auto-Traffic to see live responses.
                </div>
              ) : (
                <div className="space-y-1.5">
                  <AnimatePresence initial={false}>
                    {logs.map((entry) => (
                      <motion.div
                        key={entry.id}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.18 }}
                        className="flex items-center justify-between rounded-md border px-3 py-1.5 text-xs font-mono bg-muted/20"
                      >
                        <div className="flex items-center gap-2.5">
                          <Badge
                            variant={
                              entry.status === 200 ? "secondary" : "destructive"
                            }
                            className="h-5 px-1.5 text-[10px]"
                          >
                            {entry.status}
                          </Badge>
                          <span className="text-muted-foreground">
                            {entry.time}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 text-muted-foreground">
                          <span>
                            rem:{" "}
                            <strong className="text-foreground">
                              {entry.remaining}/{entry.limit}
                            </strong>
                          </span>
                          {entry.retryAfterMs > 0 && (
                            <span className="text-destructive">
                              retry: {Math.ceil(entry.retryAfterMs / 1000)}s
                            </span>
                          )}
                          <span>{entry.latencyMs}ms</span>
                        </div>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              )}
            </ScrollArea>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Engineering Trade-offs</CardTitle>
            <CardDescription>Used by: {meta.usedBy}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-xs">
            <div>
              <div className="font-semibold text-emerald-500 mb-1.5">
                Strengths
              </div>
              <ul className="space-y-1 text-muted-foreground list-disc pl-4">
                {pros.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </div>
            <div>
              <div className="font-semibold text-amber-500 mb-1.5">
                Limitations
              </div>
              <ul className="space-y-1 text-muted-foreground list-disc pl-4">
                {cons.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </div>
          </CardContent>
        </Card>
      </div>
    </motion.div>
  );
}
