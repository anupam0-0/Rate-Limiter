"use client";

import * as React from "react";
import { motion } from "motion/react";
import { Play } from "lucide-react";

import type {
  JitterStrategy,
  RetrySimulationResult,
} from "@/lib/resilience/retry-jitter";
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

const STRATEGIES: Array<{ id: JitterStrategy; label: string }> = [
  { id: "none", label: "Fixed (No Jitter)" },
  { id: "exponential", label: "Exponential (No Jitter)" },
  { id: "full-jitter", label: "Full Jitter" },
  { id: "equal-jitter", label: "Equal Jitter" },
  { id: "decorrelated-jitter", label: "Decorrelated Jitter" },
];

export default function RetryJitterPage() {
  const [strategy, setStrategy] = React.useState<JitterStrategy>("full-jitter");
  const [clients, setClients] = React.useState(12);
  const [maxRetries, setMaxRetries] = React.useState(4);
  const [result, setResult] = React.useState<RetrySimulationResult | null>(null);

  const runSimulation = React.useCallback(
    async (strat = strategy, c = clients, r = maxRetries) => {
      try {
        const res = await fetch("/api/resilience/retry-jitter", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ strategy: strat, clients: c, maxRetries: r }),
        });
        if (res.ok) {
          setResult(await res.json());
        }
      } catch {
        // Ignore transient/aborted errors
      }
    },
    [strategy, clients, maxRetries]
  );

  React.useEffect(() => {
    const initial = setTimeout(() => runSimulation(), 0);
    return () => clearTimeout(initial);
  }, [runSimulation]);

  const maxBucket = Math.max(
    1,
    ...(result?.collisionBuckets.map((b) => b.count) ?? [1])
  );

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
              Retry & Backoff Jitter
            </h1>
            <Badge variant="secondary" className="font-mono">
              Thundering Herd Prevention
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground max-w-2xl">
            Simulate concurrent clients retrying after an outage. Without
            jitter, clients collide in synchronized waves; adding jitter spreads
            load smoothly.
          </p>
        </div>

        <Button onClick={() => runSimulation()} className="gap-1.5">
          <Play className="size-3.5" />
          Re-run Simulation
        </Button>
      </div>

      {/* Strategy Selector */}
      <div className="flex flex-wrap gap-2">
        {STRATEGIES.map((s) => (
          <Button
            key={s.id}
            size="sm"
            variant={strategy === s.id ? "default" : "outline"}
            onClick={() => {
              setStrategy(s.id);
              runSimulation(s.id, clients, maxRetries);
            }}
          >
            {s.label}
          </Button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Timeline */}
        <Card className="lg:col-span-8">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">
              Client Retry Timeline (0ms → {result?.maxTotalMs ?? 0}ms)
            </CardTitle>
            <CardDescription>
              Each dot is a retry attempt across {clients} concurrent clients
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 py-3">
            {result?.traces.map((trace) => (
              <div key={trace.clientId} className="flex items-center gap-2">
                <span className="w-12 text-[10px] font-mono text-muted-foreground">
                  C#{trace.clientId}
                </span>
                <div className="relative flex-1 h-4 rounded bg-muted/30 border">
                  {trace.attempts.map((att) => {
                    const pct =
                      result.maxTotalMs > 0
                        ? Math.min(98, (att.atMs / result.maxTotalMs) * 100)
                        : 0;
                    return (
                      <motion.div
                        key={att.attempt}
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ delay: att.attempt * 0.04 }}
                        style={{ left: `${pct}%` }}
                        className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 size-2.5 rounded-full bg-amber-400"
                        title={`Attempt #${att.attempt} at ${att.atMs}ms (+${att.delayMs}ms)`}
                      />
                    );
                  })}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Controls & Collision Histogram */}
        <Card className="lg:col-span-4">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Parameters & Herd Spikes</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <Label>Concurrent Clients</Label>
                <span className="font-mono font-semibold">{clients}</span>
              </div>
              <Slider
                min={4}
                max={20}
                step={2}
                value={[clients]}
                onValueChange={(v) => {
                  const val = firstVal(v);
                  setClients(val);
                  runSimulation(strategy, val, maxRetries);
                }}
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <Label>Max Retries</Label>
                <span className="font-mono font-semibold">{maxRetries}</span>
              </div>
              <Slider
                min={2}
                max={6}
                step={1}
                value={[maxRetries]}
                onValueChange={(v) => {
                  const val = firstVal(v);
                  setMaxRetries(val);
                  runSimulation(strategy, clients, val);
                }}
              />
            </div>

            <div className="pt-2 border-t space-y-2">
              <div className="text-xs font-medium text-muted-foreground">
                Collision Density Over Time
              </div>
              <div className="h-24 flex items-end gap-1 rounded-lg border bg-muted/20 p-2">
                {result?.collisionBuckets.map((b, i) => (
                  <div key={i} className="flex-1 h-full flex flex-col justify-end">
                    <motion.div
                      animate={{ height: `${(b.count / maxBucket) * 100}%` }}
                      className={`w-full rounded-t-xs ${
                        b.count >= clients * 0.7
                          ? "bg-destructive"
                          : "bg-sky-400"
                      }`}
                      title={`${b.label}: ${b.count} retries`}
                    />
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </motion.div>
  );
}
