"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight, RotateCcw, Send, Zap } from "lucide-react";

import {
  ALGORITHMS,
  type AlgorithmId,
  type RateLimitDecision,
} from "@/lib/rate-limiters/types";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface CompareState {
  decision: RateLimitDecision | null;
  ok: number;
  blocked: number;
}

export default function RateLimitOverviewPage() {
  const [results, setResults] = React.useState<Record<AlgorithmId, CompareState>>({
    "token-bucket": { decision: null, ok: 0, blocked: 0 },
    "leaky-bucket": { decision: null, ok: 0, blocked: 0 },
    "fixed-window": { decision: null, ok: 0, blocked: 0 },
    "sliding-window-log": { decision: null, ok: 0, blocked: 0 },
    "sliding-window-counter": { decision: null, ok: 0, blocked: 0 },
  });

  const refreshAll = React.useCallback(async () => {
    try {
      const entries = await Promise.all(
        ALGORITHMS.map(async (algo) => {
          const res = await fetch(`/api/rate-limit/${algo.id}?key=compare`, {
            cache: "no-store",
          });
          const data = res.ok ? await res.json() : null;
          return [algo.id, data?.decision ?? null] as const;
        })
      );
      setResults((prev) => {
        const next = { ...prev };
        for (const [id, decision] of entries) {
          next[id] = { ...next[id], decision };
        }
        return next;
      });
    } catch {
      // Ignore transient/aborted poll errors
    }
  }, []);

  React.useEffect(() => {
    const initial = setTimeout(refreshAll, 0);
    const timer = setInterval(refreshAll, 500);
    return () => {
      clearTimeout(initial);
      clearInterval(timer);
    };
  }, [refreshAll]);

  const fireAll = async (count = 1) => {
    const responses = await Promise.all(
      ALGORITHMS.map(async (algo) => {
        const res = await fetch(`/api/rate-limit/${algo.id}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ key: "compare", count }),
        });
        const data = await res.json();
        return [algo.id, data] as const;
      })
    );

    setResults((prev) => {
      const next = { ...prev };
      for (const [id, data] of responses) {
        const decisions: RateLimitDecision[] = data.decisions ?? [data.decision];
        const okDelta = decisions.filter((d) => d.allowed).length;
        const blockedDelta = decisions.length - okDelta;
        next[id] = {
          decision: data.decision,
          ok: prev[id].ok + okDelta,
          blocked: prev[id].blocked + blockedDelta,
        };
      }
      return next;
    });
  };

  const resetAll = async () => {
    await Promise.all(
      ALGORITHMS.map((algo) =>
        fetch(`/api/rate-limit/${algo.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ key: "compare", reset: true }),
        })
      )
    );
    setResults({
      "token-bucket": { decision: null, ok: 0, blocked: 0 },
      "leaky-bucket": { decision: null, ok: 0, blocked: 0 },
      "fixed-window": { decision: null, ok: 0, blocked: 0 },
      "sliding-window-log": { decision: null, ok: 0, blocked: 0 },
      "sliding-window-counter": { decision: null, ok: 0, blocked: 0 },
    });
    refreshAll();
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-8"
    >
      {/* Hero */}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1.5">
          <Badge variant="outline" className="font-mono text-xs">
            Interactive Lab · 5 Algorithms
          </Badge>
          <h1 className="text-3xl font-bold tracking-tight">
            Rate Limiting Algorithms
          </h1>
          <p className="text-sm text-muted-foreground max-w-2xl">
            Compare all five classic rate-limiting strategies side-by-side against
            live Next.js API endpoints, or use the sidebar to inspect each
            algorithm&apos;s internal state and Motion visualizer.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button onClick={() => fireAll(1)} className="gap-1.5">
            <Send className="size-3.5" />
            Send 1× to All
          </Button>
          <Button
            variant="secondary"
            onClick={() => fireAll(5)}
            className="gap-1.5"
          >
            <Zap className="size-3.5" />
            Burst 5× to All
          </Button>
          <Button variant="outline" onClick={resetAll} className="gap-1.5">
            <RotateCcw className="size-3.5" />
            Reset All
          </Button>
        </div>
      </div>

      {/* Side-by-side Live Race */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {ALGORITHMS.map((algo, i) => {
          const state = results[algo.id];
          const limit = state.decision?.limit ?? 10;
          const remaining = state.decision?.remaining ?? limit;
          const pct = Math.min(100, Math.max(0, (remaining / limit) * 100));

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
                    <CardTitle className="text-base">{algo.name}</CardTitle>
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
                      <span className="text-muted-foreground">Remaining</span>
                      <span>
                        {remaining} / {limit}
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-muted overflow-hidden border">
                      <motion.div
                        className={`h-full ${
                          pct > 30 ? "bg-emerald-500" : "bg-amber-500"
                        }`}
                        animate={{ width: `${pct}%` }}
                        transition={{ type: "spring", stiffness: 220, damping: 24 }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <div className="flex items-center gap-2 font-mono text-xs">
                      <span className="text-emerald-500">{state.ok} OK</span>
                      <span className="text-muted-foreground">·</span>
                      <span className="text-destructive">
                        {state.blocked} 429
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

      {/* Comparison Matrix */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Algorithm Comparison Matrix</CardTitle>
          <CardDescription>
            Quick reference for choosing the right limiter for your workload
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b text-muted-foreground">
                <th className="py-2.5 pr-4 font-medium">Algorithm</th>
                <th className="py-2.5 pr-4 font-medium">Time</th>
                <th className="py-2.5 pr-4 font-medium">Space</th>
                <th className="py-2.5 pr-4 font-medium">Burst Handling</th>
                <th className="py-2.5 pr-4 font-medium">Accuracy</th>
                <th className="py-2.5 font-medium">Used By</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {ALGORITHMS.map((algo) => (
                <tr key={algo.id} className="hover:bg-muted/30 transition-colors">
                  <td className="py-2.5 pr-4 font-medium">
                    <Link
                      href={algo.href}
                      className="hover:underline text-foreground"
                    >
                      {algo.name}
                    </Link>
                  </td>
                  <td className="py-2.5 pr-4 font-mono">{algo.timeComplexity}</td>
                  <td className="py-2.5 pr-4 font-mono">{algo.spaceComplexity}</td>
                  <td className="py-2.5 pr-4 text-muted-foreground">
                    {algo.burstHandling}
                  </td>
                  <td className="py-2.5 pr-4">{algo.accuracy}</td>
                  <td className="py-2.5 text-muted-foreground">{algo.usedBy}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </motion.div>
  );
}
