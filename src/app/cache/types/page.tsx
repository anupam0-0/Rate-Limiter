"use client";

import * as React from "react";
import { motion } from "motion/react";
import { ArrowDown, CheckCircle2, Globe, HardDrive, Laptop, Server, Database } from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface CacheTier {
  id: string;
  name: string;
  example: string;
  latencyMs: number;
  scope: string;
  icon: typeof Laptop;
  description: string;
}

const TIERS: CacheTier[] = [
  {
    id: "browser",
    name: "1. Browser / Client Cache",
    example: "Cache-Control, ETag, Service Worker",
    latencyMs: 1,
    scope: "Single user",
    icon: Laptop,
    description: "Zero network hop for static assets and immutable API responses.",
  },
  {
    id: "cdn",
    name: "2. CDN Edge Cache",
    example: "Cloudflare, CloudFront, Vercel Edge",
    latencyMs: 15,
    scope: "Regional PoP",
    icon: Globe,
    description: "Serves cached HTML, images, and GET APIs close to users globally.",
  },
  {
    id: "in-process",
    name: "3. In-Process Memory Cache",
    example: "Bun Map / LRU in app instance",
    latencyMs: 0.1,
    scope: "Single instance",
    icon: HardDrive,
    description: "Sub-millisecond RAM lookup inside the server process; not shared across pods.",
  },
  {
    id: "distributed",
    name: "4. Distributed Cache",
    example: "Redis, Valkey, Memcached",
    latencyMs: 3,
    scope: "Shared cluster",
    icon: Server,
    description: "Shared across all app instances; ideal for sessions, rate limits, and hot queries.",
  },
  {
    id: "db",
    name: "5. Origin Database + Buffer Pool",
    example: "PostgreSQL shared_buffers / Disk",
    latencyMs: 45,
    scope: "Source of truth",
    icon: Database,
    description: "Authoritative storage; slowest hop when all upper cache tiers miss.",
  },
];

export default function CacheTypesPage() {
  const [hitTierId, setHitTierId] = React.useState<string>("distributed");

  const hitIndex = TIERS.findIndex((t) => t.id === hitTierId);
  const totalLatency = TIERS.slice(0, hitIndex + 1).reduce(
    (sum, t) => sum + t.latencyMs,
    0
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div className="space-y-1.5">
        <Badge variant="outline" className="font-mono text-xs">
          Multi-Tier Caching Architecture
        </Badge>
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight">
          Types of Caches
        </h1>
        <p className="text-sm text-muted-foreground max-w-2xl">
          Click any tier below to simulate a <strong>Cache HIT</strong> at that
          layer and inspect the cumulative request latency and origin offload.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8 space-y-2">
          {TIERS.map((tier, idx) => {
            const Icon = tier.icon;
            const isHit = tier.id === hitTierId;
            const isTraversed = idx <= hitIndex;

            return (
              <React.Fragment key={tier.id}>
                <motion.div
                  whileHover={{ scale: 1.01 }}
                  onClick={() => setHitTierId(tier.id)}
                  className={`cursor-pointer rounded-xl border p-4 transition-colors flex items-center justify-between gap-4 ${
                    isHit
                      ? "border-emerald-500 bg-emerald-500/10"
                      : isTraversed
                      ? "border-amber-500/40 bg-amber-500/5"
                      : "bg-card opacity-55"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border bg-background">
                      <Icon className="size-4" />
                    </div>
                    <div>
                      <div className="text-sm font-semibold flex items-center gap-2">
                        {tier.name}
                        <Badge variant="secondary" className="font-mono text-[10px]">
                          {tier.scope}
                        </Badge>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {tier.description}
                      </div>
                      <div className="text-[11px] font-mono text-muted-foreground mt-0.5">
                        {tier.example}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0 font-mono">
                    <div className="text-xs font-bold">+{tier.latencyMs}ms</div>
                    <Badge
                      variant={isHit ? "default" : "outline"}
                      className="text-[10px] mt-1"
                    >
                      {isHit ? "HIT" : isTraversed ? "MISS" : "SKIPPED"}
                    </Badge>
                  </div>
                </motion.div>
                {idx < TIERS.length - 1 && (
                  <div className="flex justify-center">
                    <ArrowDown className="size-3.5 text-muted-foreground" />
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>

        <Card className="lg:col-span-4 h-fit">
          <CardHeader>
            <CardTitle className="text-base">Request Trace Summary</CardTitle>
            <CardDescription>Simulated path latency</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-lg border p-3 bg-muted/20 font-mono">
              <div className="text-xs text-muted-foreground">Total Latency</div>
              <div className="text-3xl font-bold text-emerald-500">
                {totalLatency.toFixed(1)} ms
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="size-4 text-emerald-500" />
                <span>
                  Resolved at:{" "}
                  <strong>{TIERS[hitIndex]?.name}</strong>
                </span>
              </div>
              <div className="text-muted-foreground">
                {hitTierId === "db"
                  ? "Origin DB served the request — no cache tier hit."
                  : "Origin DB was completely shielded from this request."}
              </div>
            </div>

            <div className="pt-2 border-t flex flex-wrap gap-1.5">
              {TIERS.map((t) => (
                <Button
                  key={t.id}
                  size="xs"
                  variant={hitTierId === t.id ? "default" : "outline"}
                  onClick={() => setHitTierId(t.id)}
                  className="text-[10px] font-mono"
                >
                  Hit {t.id}
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </motion.div>
  );
}
