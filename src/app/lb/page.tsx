"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight, RotateCcw, Send, Zap } from "lucide-react";

import {
  LOAD_BALANCERS,
  type BackendServer,
  type LoadBalancerId,
} from "@/lib/load-balancers/types";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function LoadBalancerOverviewPage() {
  const [pools, setPools] = React.useState<
    Record<LoadBalancerId, BackendServer[]>
  >({
    "round-robin": [],
    "weighted-round-robin": [],
    "least-connections": [],
    "ip-hash": [],
    random: [],
  });

  const refreshAll = React.useCallback(async () => {
    try {
      const entries = await Promise.all(
        LOAD_BALANCERS.map(async (lb) => {
          const res = await fetch(`/api/load-balancer/${lb.id}?key=compare`, {
            cache: "no-store",
          });
          const data = res.ok ? await res.json() : null;
          return [lb.id, (data?.servers as BackendServer[]) ?? []] as const;
        })
      );
      setPools((prev) => {
        const next = { ...prev };
        for (const [id, servers] of entries) {
          next[id] = servers;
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
      LOAD_BALANCERS.map(async (lb) => {
        const res = await fetch(`/api/load-balancer/${lb.id}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ key: "compare", count }),
        });
        const data = await res.json();
        return [lb.id, (data.servers as BackendServer[]) ?? []] as const;
      })
    );

    setPools((prev) => {
      const next = { ...prev };
      for (const [id, servers] of responses) {
        next[id] = servers;
      }
      return next;
    });
  };

  const resetAll = async () => {
    await Promise.all(
      LOAD_BALANCERS.map((lb) =>
        fetch(`/api/load-balancer/${lb.id}`, {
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
      transition={{ duration: 0.25 }}
      className="space-y-8"
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1.5">
          <Badge variant="outline" className="font-mono text-xs">
            Interactive Lab · 5 Algorithms
          </Badge>
          <h1 className="text-3xl font-bold tracking-tight">
            Load Balancing Algorithms
          </h1>
          <p className="text-sm text-muted-foreground max-w-2xl">
            Send traffic across all 5 load-balancing strategies simultaneously to
            compare how requests distribute across a 4-server pool, or open any
            individual lab from the sidebar.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button onClick={() => fireAll(1)} className="gap-1.5">
            <Send className="size-3.5" />
            Send 1× to All
          </Button>
          <Button
            variant="secondary"
            onClick={() => fireAll(8)}
            className="gap-1.5"
          >
            <Zap className="size-3.5" />
            Burst 8× to All
          </Button>
          <Button variant="outline" onClick={resetAll} className="gap-1.5">
            <RotateCcw className="size-3.5" />
            Reset All
          </Button>
        </div>
      </div>

      {/* Live 5-way distribution */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {LOAD_BALANCERS.map((lb, i) => {
          const servers = pools[lb.id] ?? [];
          const total = servers.reduce((s, srv) => s + srv.totalRequests, 0);

          return (
            <motion.div
              key={lb.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <Card className="h-full flex flex-col justify-between hover:border-primary/40 transition-colors">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="text-base">{lb.name}</CardTitle>
                    <Badge variant="secondary" className="font-mono text-[10px]">
                      {lb.timeComplexity}
                    </Badge>
                  </div>
                  <CardDescription className="text-xs line-clamp-2">
                    {lb.tagline}
                  </CardDescription>
                </CardHeader>

                <CardContent className="space-y-3">
                  <div className="space-y-1.5">
                    {servers.map((srv) => {
                      const pct =
                        total > 0
                          ? Math.round((srv.totalRequests / total) * 100)
                          : 0;
                      return (
                        <div key={srv.id} className="space-y-0.5">
                          <div className="flex justify-between text-[11px] font-mono">
                            <span className="text-muted-foreground">
                              {srv.name}
                            </span>
                            <span>
                              {srv.totalRequests} ({pct}%)
                            </span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                            <motion.div
                              className="h-full bg-emerald-500"
                              animate={{ width: `${pct}%` }}
                              transition={{
                                type: "spring",
                                stiffness: 220,
                                damping: 24,
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t">
                    <span className="text-xs font-mono text-muted-foreground">
                      Total: {total} req
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      nativeButton={false}
                      render={<Link href={lb.href} />}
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
          <CardTitle className="text-base">
            Load Balancer Comparison Matrix
          </CardTitle>
          <CardDescription>
            Quick reference for choosing the right routing strategy
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b text-muted-foreground">
                <th className="py-2.5 pr-4 font-medium">Algorithm</th>
                <th className="py-2.5 pr-4 font-medium">Time</th>
                <th className="py-2.5 pr-4 font-medium">Session Affinity</th>
                <th className="py-2.5 pr-4 font-medium">Health Handling</th>
                <th className="py-2.5 font-medium">Used By</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {LOAD_BALANCERS.map((lb) => (
                <tr key={lb.id} className="hover:bg-muted/30 transition-colors">
                  <td className="py-2.5 pr-4 font-medium">
                    <Link
                      href={lb.href}
                      className="hover:underline text-foreground"
                    >
                      {lb.name}
                    </Link>
                  </td>
                  <td className="py-2.5 pr-4 font-mono">{lb.timeComplexity}</td>
                  <td className="py-2.5 pr-4 text-muted-foreground">
                    {lb.sessionAffinity}
                  </td>
                  <td className="py-2.5 pr-4">{lb.healthAware}</td>
                  <td className="py-2.5 text-muted-foreground">{lb.usedBy}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </motion.div>
  );
}
