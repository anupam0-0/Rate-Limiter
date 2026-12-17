"use client";

import * as React from "react";
import { motion } from "motion/react";
import { RotateCcw, Send, Zap } from "lucide-react";

import type {
  BulkheadPoolId,
  BulkheadPoolState,
} from "@/lib/resilience/bulkhead";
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

export default function BulkheadPage() {
  const [pools, setPools] = React.useState<BulkheadPoolState[]>([]);

  const fetchPools = React.useCallback(async () => {
    try {
      const res = await fetch("/api/resilience/bulkhead", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setPools(data.pools ?? []);
      }
    } catch {
      // Ignore transient/aborted poll errors
    }
  }, []);

  React.useEffect(() => {
    const initial = setTimeout(fetchPools, 0);
    const timer = setInterval(fetchPools, 200);
    return () => {
      clearTimeout(initial);
      clearInterval(timer);
    };
  }, [fetchPools]);

  const sendToPool = async (poolId: BulkheadPoolId, count = 1) => {
    const res = await fetch("/api/resilience/bulkhead", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ poolId, count }),
    });
    const data = await res.json();
    if (data.pools) setPools(data.pools);
  };

  const patchPool = async (payload: Record<string, unknown>) => {
    const res = await fetch("/api/resilience/bulkhead", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      const data = await res.json();
      setPools(data.pools ?? []);
    }
  };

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
              Bulkhead Isolation
            </h1>
            <Badge variant="secondary" className="font-mono">
              Fault Containment
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground max-w-2xl">
            Isolates concurrency pools per service so a slow dependency (like
            Search) exhausts only its own bulkhead without starving Auth or
            Checkout.
          </p>
        </div>

        <Button
          variant="outline"
          onClick={() => patchPool({ reset: true })}
          className="gap-1.5"
        >
          <RotateCcw className="size-3.5" />
          Reset Pools
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {pools.map((pool) => {
          const full = pool.active >= pool.maxConcurrent;
          return (
            <Card key={pool.id}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">{pool.name}</CardTitle>
                  <Badge
                    variant={full ? "destructive" : "secondary"}
                    className="font-mono text-[10px]"
                  >
                    {pool.active} / {pool.maxConcurrent} slots
                  </Badge>
                </div>
                <CardDescription className="font-mono text-xs">
                  Avg latency: {(pool.latencyMs / 1000).toFixed(1)}s
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Slot Grid */}
                <div className="grid grid-cols-5 gap-1.5">
                  {Array.from({ length: pool.maxConcurrent }).map((_, idx) => {
                    const active = idx < pool.active;
                    return (
                      <motion.div
                        key={idx}
                        animate={{
                          scale: active ? 1 : 0.94,
                          backgroundColor: active
                            ? full
                              ? "rgba(239, 68, 68, 0.85)"
                              : "rgba(16, 185, 129, 0.85)"
                            : "rgba(128, 128, 128, 0.14)",
                        }}
                        className="h-8 rounded border"
                      />
                    );
                  })}
                </div>

                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={() => sendToPool(pool.id, 1)}
                    className="flex-1 gap-1"
                  >
                    <Send className="size-3" />
                    Send 1×
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => sendToPool(pool.id, 5)}
                    className="flex-1 gap-1"
                  >
                    <Zap className="size-3" />
                    Flood 5×
                  </Button>
                </div>

                <div className="space-y-2 pt-2 border-t">
                  <div className="flex justify-between text-xs">
                    <Label>Max Concurrency</Label>
                    <span className="font-mono">{pool.maxConcurrent}</span>
                  </div>
                  <Slider
                    min={1}
                    max={10}
                    step={1}
                    value={[pool.maxConcurrent]}
                    onValueChange={(v) =>
                      patchPool({
                        poolId: pool.id,
                        config: { maxConcurrent: firstVal(v) },
                      })
                    }
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <Label>Task Latency</Label>
                    <span className="font-mono">
                      {(pool.latencyMs / 1000).toFixed(1)}s
                    </span>
                  </div>
                  <Slider
                    min={200}
                    max={4000}
                    step={200}
                    value={[pool.latencyMs]}
                    onValueChange={(v) =>
                      patchPool({
                        poolId: pool.id,
                        config: { latencyMs: firstVal(v) },
                      })
                    }
                  />
                </div>

                <div className="flex justify-between text-xs font-mono pt-2 border-t">
                  <span className="text-emerald-500">
                    {pool.accepted} accepted
                  </span>
                  <span className="text-destructive">
                    {pool.rejected} rejected
                  </span>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </motion.div>
  );
}
