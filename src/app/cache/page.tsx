"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight, Play, RotateCcw } from "lucide-react";

import {
  CACHE_ALGORITHMS,
  type CacheAlgorithmId,
  type CacheSnapshot,
} from "@/lib/cache/types";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const WORKLOAD_SCAN = ["A", "B", "C", "A", "A", "D", "E", "F", "A", "B", "C", "A"];

export default function CacheOverviewPage() {
  const [snaps, setSnaps] = React.useState<
    Record<CacheAlgorithmId, CacheSnapshot | null>
  >({
    lru: null,
    lfu: null,
    fifo: null,
    clock: null,
    arc: null,
  });

  const refreshAll = React.useCallback(async () => {
    try {
      const entries = await Promise.all(
        CACHE_ALGORITHMS.map(async (c) => {
          const res = await fetch(`/api/cache/${c.id}?key=compare`, {
            cache: "no-store",
          });
          const data = res.ok ? await res.json() : null;
          return [c.id, (data?.snapshot as CacheSnapshot) ?? null] as const;
        })
      );
      setSnaps((prev) => {
        const next = { ...prev };
        for (const [id, snap] of entries) next[id] = snap;
        return next;
      });
    } catch {
      // Ignore transient/aborted poll errors
    }
  }, []);

  React.useEffect(() => {
    const initial = setTimeout(refreshAll, 0);
    return () => clearTimeout(initial);
  }, [refreshAll]);

  const runOnAll = async (keys: string[]) => {
    const responses = await Promise.all(
      CACHE_ALGORITHMS.map(async (c) => {
        const res = await fetch(`/api/cache/${c.id}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ key: "compare", keys }),
        });
        const data = await res.json();
        return [c.id, (data.snapshot as CacheSnapshot) ?? null] as const;
      })
    );
    setSnaps((prev) => {
      const next = { ...prev };
      for (const [id, snap] of responses) next[id] = snap;
      return next;
    });
  };

  const resetAll = async () => {
    await Promise.all(
      CACHE_ALGORITHMS.map((c) =>
        fetch(`/api/cache/${c.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ key: "compare", reset: true }),
        })
      )
    );
    refreshAll();
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-8"
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1.5">
          <Badge variant="outline" className="font-mono text-xs">
            Interactive Lab · 5 Cache Policies
          </Badge>
          <h1 className="text-3xl font-bold tracking-tight">
            Cache Eviction Algorithms
          </h1>
          <p className="text-sm text-muted-foreground max-w-2xl">
            Run the same key access trace against LRU, LFU, FIFO, Clock, and ARC
            simultaneously to compare hit rates and eviction behavior.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button onClick={() => runOnAll(WORKLOAD_SCAN)} className="gap-1.5">
            <Play className="size-3.5" />
            Run 12-Key Trace
          </Button>
          <Button variant="outline" onClick={resetAll} className="gap-1.5">
            <RotateCcw className="size-3.5" />
            Reset All
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {CACHE_ALGORITHMS.map((algo, i) => {
          const snap = snaps[algo.id];
          const hitRate = snap?.hitRate ?? 0;

          return (
            <motion.div
              key={algo.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <Card className="h-full flex flex-col justify-between hover:border-primary/40 transition-colors">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="text-base">{algo.shortName}</CardTitle>
                    <Badge variant="secondary" className="font-mono text-[10px]">
                      {algo.timeComplexity}
                    </Badge>
                  </div>
                  <CardDescription className="text-xs line-clamp-2">
                    {algo.tagline}
                  </CardDescription>
                </CardHeader>

                <CardContent className="space-y-4">
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs font-mono">
                      <span className="text-muted-foreground">Hit Rate</span>
                      <span>{hitRate}%</span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-muted overflow-hidden border">
                      <motion.div
                        className="h-full bg-emerald-500"
                        animate={{ width: `${hitRate}%` }}
                        transition={{ type: "spring", stiffness: 220, damping: 24 }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <div className="flex items-center gap-2 font-mono text-xs">
                      <span className="text-emerald-500">
                        {snap?.hits ?? 0} Hit
                      </span>
                      <span className="text-muted-foreground">·</span>
                      <span className="text-destructive">
                        {snap?.misses ?? 0} Miss
                      </span>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      nativeButton={false}
                      render={<Link href={algo.href} />}
                      className="gap-1 h-7 px-2 text-xs"
                    >
                      Open Lab
                      <ArrowRight className="size-3" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>
    </motion.div>
  );
}
