"use client";

import * as React from "react";
import { motion, AnimatePresence } from "motion/react";
import { Play, RotateCcw, Send, Zap } from "lucide-react";

import {
  LOAD_BALANCERS,
  type BackendServer,
  type LoadBalancerId,
  type RouteDecision,
} from "@/lib/load-balancers/types";
import { LBVisualizer } from "@/components/lb-visualizer";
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
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";

interface LogEntry {
  id: number;
  allowed: boolean;
  serverName: string | null;
  reason: string;
  clientIp: string;
  latencyMs: number;
  time: string;
}

interface LBPlaygroundProps {
  algorithm: LoadBalancerId;
  pros: string[];
  cons: string[];
}

const firstVal = (v: number | readonly number[]) =>
  Array.isArray(v) ? v[0] : (v as number);

const PRESET_IPS = ["192.168.1.42", "10.0.0.17", "172.16.4.99", "203.0.113.8"];

export function LBPlayground({ algorithm, pros, cons }: LBPlaygroundProps) {
  const meta = LOAD_BALANCERS.find((a) => a.id === algorithm)!;
  const [servers, setServers] = React.useState<BackendServer[]>([]);
  const [powerOfTwo, setPowerOfTwo] = React.useState(true);
  const [clientIp, setClientIp] = React.useState("192.168.1.42");
  const [autoTraffic, setAutoTraffic] = React.useState(false);
  const [autoRps, setAutoRps] = React.useState(3);
  const [logs, setLogs] = React.useState<LogEntry[]>([]);
  const [lastTargetIds, setLastTargetIds] = React.useState<string[]>([]);
  const [lastPulseKey, setLastPulseKey] = React.useState(0);
  const [samples, setSamples] = React.useState<ThroughputSample[]>(() =>
    Array.from({ length: 24 }, () => ({ ok: 0, blocked: 0 }))
  );

  const logIdRef = React.useRef(1);

  const fetchSnapshot = React.useCallback(async () => {
    try {
      const res = await fetch(`/api/load-balancer/${algorithm}?key=playground`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data.servers) setServers(data.servers);
      if (typeof data.powerOfTwo === "boolean") setPowerOfTwo(data.powerOfTwo);
    } catch {
      // Ignore transient/aborted poll errors
    }
  }, [algorithm]);

  React.useEffect(() => {
    const initial = setTimeout(fetchSnapshot, 0);
    const timer = setInterval(fetchSnapshot, 300);
    return () => {
      clearTimeout(initial);
      clearInterval(timer);
    };
  }, [fetchSnapshot]);

  const sendRequests = React.useCallback(
    async (count = 1) => {
      const t0 = performance.now();
      const res = await fetch(`/api/load-balancer/${algorithm}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: "playground", count, clientIp }),
      });
      const latencyMs = Math.round(performance.now() - t0);
      const data = await res.json();
      if (data.servers) setServers(data.servers);

      const newDecisions: RouteDecision[] = data.decisions ?? [data.decision];
      const nowStr = new Date().toLocaleTimeString();

      const entries: LogEntry[] = newDecisions.map((d) => ({
        id: logIdRef.current++,
        allowed: d.allowed,
        serverName: d.serverName,
        reason: d.reason,
        clientIp: d.clientIp,
        latencyMs,
        time: nowStr,
      }));

      const okBatch = newDecisions.filter((d) => d.allowed).length;
      const blockedBatch = newDecisions.length - okBatch;
      setSamples((prev) => [
        ...prev.slice(1),
        { ok: okBatch, blocked: blockedBatch },
      ]);
      const targetIds = Array.from(
        new Set(
          newDecisions
            .map((d) => d.serverId)
            .filter((id): id is string => Boolean(id))
        )
      );
      setLastTargetIds(targetIds);
      setLastPulseKey((k) => k + 1);
      setLogs((prev) => [...entries.reverse(), ...prev].slice(0, 40));
    },
    [algorithm, clientIp]
  );

  React.useEffect(() => {
    if (!autoTraffic) return;
    const intervalMs = Math.max(100, Math.round(1000 / autoRps));
    const timer = setInterval(() => {
      sendRequests(1);
    }, intervalMs);
    return () => clearInterval(timer);
  }, [autoTraffic, autoRps, sendRequests]);

  const patchPool = async (payload: Record<string, unknown>) => {
    const res = await fetch(`/api/load-balancer/${algorithm}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: "playground", ...payload }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.servers) setServers(data.servers);
      if (typeof data.powerOfTwo === "boolean") setPowerOfTwo(data.powerOfTwo);
    }
  };

  const resetPool = async () => {
    setAutoTraffic(false);
    await patchPool({ reset: true });
    setLogs([]);
    setLastTargetIds([]);
    setSamples(Array.from({ length: 24 }, () => ({ ok: 0, blocked: 0 })));
  };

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
              {meta.sessionAffinity}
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
            onClick={() => sendRequests(8)}
            className="gap-1.5"
          >
            <Zap className="size-3.5" />
            Burst (8×)
          </Button>
          <CodeExportButton kind="load-balancer" algorithm={algorithm} />
          <Button variant="outline" onClick={resetPool} className="gap-1.5">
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
            <CardTitle className="text-base">Backend Server Pool</CardTitle>
            <CardDescription>
              Click <strong className="text-foreground">Healthy / Down</strong> on
              any node to simulate server failure & automatic failover
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <LBVisualizer
              algorithm={algorithm}
              servers={servers}
              lastTargetIds={lastTargetIds}
              lastPulseKey={lastPulseKey}
              onToggleHealth={(serverId) =>
                patchPool({ toggleHealth: serverId })
              }
            />
            <ThroughputChart
              samples={samples}
              okLabel="200 Routed"
              blockedLabel="503"
              onClear={() =>
                setSamples(Array.from({ length: 24 }, () => ({ ok: 0, blocked: 0 })))
              }
            />
          </CardContent>
        </Card>

        {/* Controls Card */}
        <Card className="lg:col-span-5">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Routing Controls</CardTitle>
            <CardDescription>
              Configure weights, client IP, and traffic rate
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {algorithm === "weighted-round-robin" && (
              <div className="space-y-3">
                <div className="text-xs font-medium text-muted-foreground">
                  Server Weights
                </div>
                {servers.map((srv) => (
                  <div key={srv.id} className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <Label>{srv.name}</Label>
                      <span className="font-mono font-semibold">
                        weight {srv.weight}
                      </span>
                    </div>
                    <Slider
                      min={1}
                      max={10}
                      step={1}
                      value={[srv.weight]}
                      onValueChange={(v) =>
                        patchPool({
                          setWeight: { serverId: srv.id, weight: firstVal(v) },
                        })
                      }
                    />
                  </div>
                ))}
              </div>
            )}

            {algorithm === "ip-hash" && (
              <div className="space-y-2.5">
                <Label htmlFor="client-ip" className="text-xs">
                  Client IP Address
                </Label>
                <Input
                  id="client-ip"
                  value={clientIp}
                  onChange={(e) => setClientIp(e.target.value)}
                  className="font-mono text-xs h-8"
                  placeholder="192.168.1.42"
                />
                <div className="flex flex-wrap gap-1.5">
                  {PRESET_IPS.map((ip) => (
                    <Button
                      key={ip}
                      size="xs"
                      variant={clientIp === ip ? "secondary" : "outline"}
                      onClick={() => setClientIp(ip)}
                      className="font-mono text-[10px]"
                    >
                      {ip}
                    </Button>
                  ))}
                </div>
              </div>
            )}

            {algorithm === "random" && (
              <div className="flex items-center justify-between rounded-lg border p-3 bg-muted/20">
                <div>
                  <Label htmlFor="p2c-mode" className="text-xs font-medium">
                    Power of Two Choices (P2C)
                  </Label>
                  <p className="text-[11px] text-muted-foreground">
                    Sample 2 random nodes and pick the one with fewer active connections
                  </p>
                </div>
                <Switch
                  id="p2c-mode"
                  checked={powerOfTwo}
                  onCheckedChange={(checked) => {
                    setPowerOfTwo(checked);
                    patchPool({ powerOfTwo: checked });
                  }}
                />
              </div>
            )}

            <div className="pt-2 border-t space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Play className="size-3.5 text-muted-foreground" />
                  <Label htmlFor="lb-auto-traffic" className="text-xs font-medium">
                    Auto-Traffic Generator
                  </Label>
                </div>
                <Switch
                  id="lb-auto-traffic"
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

      {/* Bottom Grid: Routing Log & Trade-offs */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Live Routing Decisions</CardTitle>
            <CardDescription>
              Responses from{" "}
              <code className="font-mono text-xs">
                /api/load-balancer/{algorithm}
              </code>
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-56 pr-3">
              {logs.length === 0 ? (
                <div className="h-44 flex items-center justify-center text-xs text-muted-foreground">
                  Click &ldquo;Send Request&rdquo; or enable Auto-Traffic to watch routing decisions.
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
                        className="flex items-center justify-between gap-3 rounded-md border px-3 py-1.5 text-xs font-mono bg-muted/20"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <Badge
                            variant={entry.allowed ? "secondary" : "destructive"}
                            className="h-5 px-1.5 text-[10px] shrink-0"
                          >
                            {entry.allowed ? entry.serverName : "503"}
                          </Badge>
                          <span className="text-muted-foreground truncate">
                            {entry.reason}
                          </span>
                        </div>
                        <span className="text-muted-foreground shrink-0">
                          {entry.latencyMs}ms
                        </span>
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
