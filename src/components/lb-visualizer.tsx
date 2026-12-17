"use client";

import * as React from "react";
import { motion } from "motion/react";
import { Power, Server } from "lucide-react";

import type { BackendServer, LoadBalancerId } from "@/lib/load-balancers/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface LBVisualizerProps {
  algorithm: LoadBalancerId;
  servers: BackendServer[];
  lastTargetIds: string[];
  lastPulseKey: number;
  onToggleHealth: (serverId: string) => void;
}

export function LBVisualizer({
  algorithm,
  servers,
  lastTargetIds,
  lastPulseKey,
  onToggleHealth,
}: LBVisualizerProps) {
  const totalRequests = servers.reduce((sum, s) => sum + s.totalRequests, 0);

  return (
    <div className="space-y-5 py-2">
      {/* Router Pill */}
      <div className="flex flex-col items-center">
        <div className="rounded-xl border bg-muted/40 px-4 py-2 flex items-center gap-2.5 shadow-xs">
          <span className="size-2.5 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-xs font-mono font-semibold">
            Load Balancer ({algorithm})
          </span>
          <Badge variant="outline" className="text-[10px] font-mono">
            {servers.filter((s) => s.healthy).length}/{servers.length} healthy
          </Badge>
        </div>
        <div className="h-4 w-px bg-border" />
        <div className="w-3/4 h-px bg-border" />
      </div>

      {/* 4 Backend Server Nodes */}
      <div className="grid gap-3 sm:grid-cols-2">
        {servers.map((srv) => {
          const isTarget = lastTargetIds.includes(srv.id);
          const sharePct =
            totalRequests > 0
              ? Math.round((srv.totalRequests / totalRequests) * 100)
              : 0;
          const connPct = Math.min(100, srv.activeConnections * 15);

          return (
            <motion.div
              key={srv.id}
              animate={
                isTarget
                  ? {
                      scale: [1, 1.02, 1],
                      borderColor: [
                        "rgba(16, 185, 129, 0.9)",
                        "rgba(16, 185, 129, 0.3)",
                      ],
                    }
                  : { scale: 1 }
              }
              transition={{ duration: 0.3 }}
              className={`relative rounded-xl border p-3.5 transition-colors ${
                srv.healthy
                  ? "bg-card"
                  : "bg-destructive/5 border-destructive/30 opacity-75"
              }`}
            >
              {isTarget && (
                <motion.div
                  key={`${srv.id}-${lastPulseKey}`}
                  initial={{ opacity: 0.5, scale: 0.96 }}
                  animate={{ opacity: 0, scale: 1.03 }}
                  transition={{ duration: 0.45 }}
                  className="absolute inset-0 rounded-xl border-2 border-emerald-500 pointer-events-none"
                />
              )}

              <div className="flex items-start justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <div
                    className={`flex size-8 items-center justify-center rounded-lg border ${
                      srv.healthy
                        ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-500"
                        : "bg-destructive/10 border-destructive/30 text-destructive"
                    }`}
                  >
                    <Server className="size-4" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold leading-none flex items-center gap-1.5">
                      {srv.name}
                      {algorithm === "weighted-round-robin" && (
                        <Badge
                          variant="secondary"
                          className="h-4 px-1 text-[10px] font-mono"
                        >
                          w:{srv.weight}
                        </Badge>
                      )}
                      {algorithm === "least-connections" && (
                        <Badge
                          variant={srv.id === "srv-2" ? "destructive" : "outline"}
                          className="h-4 px-1 text-[10px] font-mono"
                        >
                          {srv.id === "srv-2" ? "~2.5s slow" : "~0.9s fast"}
                        </Badge>
                      )}
                    </div>
                    <div className="text-[11px] font-mono text-muted-foreground mt-1">
                      {srv.region}
                    </div>
                  </div>
                </div>

                <Button
                  size="xs"
                  variant={srv.healthy ? "outline" : "destructive"}
                  onClick={() => onToggleHealth(srv.id)}
                  className="gap-1 h-6 px-2 text-[10px] font-mono"
                  title="Toggle server health"
                >
                  <Power className="size-3" />
                  {srv.healthy ? "Healthy" : "Down"}
                </Button>
              </div>

              {/* Active Connections */}
              <div className="space-y-1 mb-2.5">
                <div className="flex justify-between text-[11px] font-mono text-muted-foreground">
                  <span>In-Flight (Active)</span>
                  <span className="text-foreground font-semibold">
                    {srv.activeConnections}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                  <motion.div
                    className="h-full bg-sky-500"
                    animate={{ width: `${connPct}%` }}
                    transition={{ type: "spring", stiffness: 220, damping: 24 }}
                  />
                </div>
              </div>

              {/* Total Traffic Share */}
              <div className="flex items-center justify-between text-[11px] font-mono text-muted-foreground pt-1 border-t">
                <span>
                  Total Served:{" "}
                  <strong className="text-foreground">{srv.totalRequests}</strong>
                </span>
                <span>{sharePct}% share</span>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
