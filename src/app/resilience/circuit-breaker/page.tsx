"use client";

import * as React from "react";
import { motion, AnimatePresence } from "motion/react";
import { AlertTriangle, CheckCircle2, RotateCcw, Send, ShieldAlert, Zap } from "lucide-react";

import type {
  CircuitBreakerSnapshot,
  CircuitDecision,
} from "@/lib/resilience/circuit-breaker";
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
import { ScrollArea } from "@/components/ui/scroll-area";

const firstVal = (v: number | readonly number[]) =>
  Array.isArray(v) ? v[0] : (v as number);

export default function CircuitBreakerPage() {
  const [snap, setSnap] = React.useState<CircuitBreakerSnapshot | null>(null);
  const [logs, setLogs] = React.useState<CircuitDecision[]>([]);

  const fetchSnap = React.useCallback(async () => {
    try {
      const res = await fetch("/api/resilience/circuit-breaker", {
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        setSnap(data.snapshot);
      }
    } catch {
      // Ignore transient/aborted poll errors
    }
  }, []);

  React.useEffect(() => {
    const initial = setTimeout(fetchSnap, 0);
    const timer = setInterval(fetchSnap, 250);
    return () => {
      clearTimeout(initial);
      clearInterval(timer);
    };
  }, [fetchSnap]);

  const sendCall = async (opts?: { count?: number; forceFail?: boolean }) => {
    const res = await fetch("/api/resilience/circuit-breaker", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(opts ?? { count: 1 }),
    });
    const data = await res.json();
    if (data.snapshot) setSnap(data.snapshot);
    const items: CircuitDecision[] = data.decisions ?? [data.decision];
    setLogs((prev) => [...items.reverse(), ...prev].slice(0, 30));
  };

  const patchConfig = async (patch: Record<string, unknown>) => {
    const res = await fetch("/api/resilience/circuit-breaker", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      const data = await res.json();
      setSnap(data.snapshot);
    }
  };

  const state = snap?.state ?? "CLOSED";
  const states: Array<{ id: "CLOSED" | "OPEN" | "HALF_OPEN"; label: string; desc: string }> = [
    { id: "CLOSED", label: "CLOSED", desc: "Traffic flows normally" },
    { id: "OPEN", label: "OPEN", desc: "Fast-fail 503 (cooldown)" },
    { id: "HALF_OPEN", label: "HALF-OPEN", desc: "Probing recovery" },
  ];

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
              Circuit Breaker
            </h1>
            <Badge variant="secondary" className="font-mono">
              Closed → Open → Half-Open
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground max-w-2xl">
            Stops cascading failures by tripping open when upstream errors cross
            a threshold, fast-failing requests until a cooldown probe succeeds.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0 md:justify-end">
          <Button onClick={() => sendCall({ count: 1 })} className="gap-1.5">
            <Send className="size-3.5" />
            Send Request
          </Button>
          <Button
            variant="destructive"
            onClick={() => sendCall({ count: 1, forceFail: true })}
            className="gap-1.5"
          >
            <AlertTriangle className="size-3.5" />
            Force Fail
          </Button>
          <Button
            variant="secondary"
            onClick={() => sendCall({ count: 5 })}
            className="gap-1.5"
          >
            <Zap className="size-3.5" />
            Burst (5×)
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              patchConfig({ reset: true });
              setLogs([]);
            }}
            className="gap-1.5"
          >
            <RotateCcw className="size-3.5" />
            Reset
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* State Machine */}
        <Card className="lg:col-span-7">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">State Machine</CardTitle>
            <CardDescription>
              Live state transitions from{" "}
              <code className="font-mono text-xs">
                /api/resilience/circuit-breaker
              </code>
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6 py-4">
            <div className="grid grid-cols-3 gap-3">
              {states.map((s) => {
                const active = state === s.id;
                const color =
                  s.id === "CLOSED"
                    ? "border-emerald-500 bg-emerald-500/10 text-emerald-400"
                    : s.id === "OPEN"
                    ? "border-destructive bg-destructive/10 text-destructive"
                    : "border-amber-500 bg-amber-500/10 text-amber-400";
                return (
                  <motion.div
                    key={s.id}
                    animate={{ scale: active ? 1.03 : 0.98, opacity: active ? 1 : 0.5 }}
                    className={`rounded-xl border-2 p-3 text-center ${
                      active ? color : "border-border bg-muted/20"
                    }`}
                  >
                    <div className="flex justify-center mb-1.5">
                      {s.id === "CLOSED" ? (
                        <CheckCircle2 className="size-5" />
                      ) : s.id === "OPEN" ? (
                        <ShieldAlert className="size-5" />
                      ) : (
                        <AlertTriangle className="size-5" />
                      )}
                    </div>
                    <div className="font-mono text-xs font-bold">{s.label}</div>
                    <div className="text-[11px] text-muted-foreground mt-0.5">
                      {s.desc}
                    </div>
                  </motion.div>
                );
              })}
            </div>

            <div className="grid grid-cols-3 gap-3 text-center font-mono text-xs">
              <div className="rounded-lg border p-2.5 bg-muted/20">
                <div className="text-muted-foreground text-[11px]">Failures</div>
                <div className="text-lg font-bold">
                  {snap?.failureCount ?? 0} / {snap?.failureThreshold ?? 4}
                </div>
              </div>
              <div className="rounded-lg border p-2.5 bg-muted/20">
                <div className="text-muted-foreground text-[11px]">
                  Half-Open Probes
                </div>
                <div className="text-lg font-bold">
                  {snap?.successCount ?? 0} / {snap?.successThreshold ?? 2}
                </div>
              </div>
              <div className="rounded-lg border p-2.5 bg-muted/20">
                <div className="text-muted-foreground text-[11px]">Cooldown</div>
                <div className="text-lg font-bold">
                  {((snap?.remainingCooldownMs ?? 0) / 1000).toFixed(1)}s
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Controls */}
        <Card className="lg:col-span-5">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Breaker Parameters</CardTitle>
            <CardDescription>
              Adjust thresholds and simulated upstream failure rate
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <Label>Simulated Upstream Failure Rate</Label>
                <span className="font-mono font-semibold">
                  {snap?.simulatedFailureRate ?? 20}%
                </span>
              </div>
              <Slider
                min={0}
                max={100}
                step={5}
                value={[snap?.simulatedFailureRate ?? 20]}
                onValueChange={(v) =>
                  patchConfig({ config: { simulatedFailureRate: firstVal(v) } })
                }
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <Label>Failure Threshold (to Trip)</Label>
                <span className="font-mono font-semibold">
                  {snap?.failureThreshold ?? 4}
                </span>
              </div>
              <Slider
                min={1}
                max={10}
                step={1}
                value={[snap?.failureThreshold ?? 4]}
                onValueChange={(v) =>
                  patchConfig({ config: { failureThreshold: firstVal(v) } })
                }
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <Label>Open Cooldown Duration</Label>
                <span className="font-mono font-semibold">
                  {((snap?.cooldownMs ?? 6000) / 1000).toFixed(0)}s
                </span>
              </div>
              <Slider
                min={2000}
                max={15000}
                step={1000}
                value={[snap?.cooldownMs ?? 6000]}
                onValueChange={(v) =>
                  patchConfig({ config: { cooldownMs: firstVal(v) } })
                }
              />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Event Stream */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Execution Log</CardTitle>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-52 pr-3">
            {logs.length === 0 ? (
              <div className="h-40 flex items-center justify-center text-xs text-muted-foreground">
                Send requests or click &ldquo;Force Fail&rdquo; to trip the circuit.
              </div>
            ) : (
              <div className="space-y-1.5">
                <AnimatePresence initial={false}>
                  {logs.map((item, idx) => (
                    <motion.div
                      key={`${item.timestamp}-${idx}`}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="flex items-center justify-between rounded-md border px-3 py-1.5 text-xs font-mono bg-muted/20"
                    >
                      <div className="flex items-center gap-2.5">
                        <Badge
                          variant={
                            item.status === 200 ? "secondary" : "destructive"
                          }
                          className="h-5 px-1.5 text-[10px]"
                        >
                          {item.status}
                        </Badge>
                        <span>{item.message}</span>
                      </div>
                      <span className="text-muted-foreground">
                        {item.stateBefore} → {item.stateAfter}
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
