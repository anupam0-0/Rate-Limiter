"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  Activity,
  ArrowRight,
  Database,
  Gauge,
  Network,
  ShieldAlert,
  Workflow,
} from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const PILLARS = [
  {
    title: "Rate Limiters",
    badge: "5 Algorithms",
    href: "/rate-limit",
    icon: Gauge,
    accent: "text-emerald-500",
    description:
      "Token Bucket, Leaky Bucket, Fixed Window, Sliding Window Log, and Sliding Window Counter with live 200/429 API telemetry.",
    links: [
      { label: "5-Way Compare", href: "/rate-limit" },
      { label: "Token Bucket", href: "/token-bucket" },
      { label: "Sliding Counter", href: "/sliding-window-counter" },
    ],
  },
  {
    title: "Load Balancers",
    badge: "5 Strategies",
    href: "/lb",
    icon: Network,
    accent: "text-sky-400",
    description:
      "Round Robin, Smooth Weighted RR, Least Connections, IP Hash, and Random / Power of Two Choices across a 4-node server pool.",
    links: [
      { label: "LB Overview", href: "/lb" },
      { label: "Least Connections", href: "/lb/least-connections" },
      { label: "Random / P2C", href: "/lb/random" },
    ],
  },
  {
    title: "Caching & Stampede",
    badge: "9 Labs",
    href: "/cache",
    icon: Database,
    accent: "text-amber-400",
    description:
      "Multi-tier Cache Types, Read/Write Patterns, Invalidation, Singleflight + XFetch Stampede Protection, and 5 Eviction Policies.",
    links: [
      { label: "Cache Patterns", href: "/cache/patterns" },
      { label: "Stampede (20×)", href: "/caching/stampede" },
      { label: "LRU / LFU / ARC", href: "/cache" },
    ],
  },
  {
    title: "Resilience Patterns",
    badge: "4 Labs",
    href: "/resilience/circuit-breaker",
    icon: ShieldAlert,
    accent: "text-violet-400",
    description:
      "Circuit Breaker state machine, Consistent Hashing Ring with vnodes, Retry & Backoff Jitter, and Bulkhead Isolation.",
    links: [
      { label: "Circuit Breaker", href: "/resilience/circuit-breaker" },
      { label: "Consistent Hash", href: "/resilience/consistent-hash" },
      { label: "Retry & Jitter", href: "/resilience/retry-jitter" },
    ],
  },
];

export default function LandingPage() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-8"
    >
      {/* Hero */}
      <div className="rounded-2xl border bg-gradient-to-br from-card via-card to-muted/30 p-6 md:p-8 space-y-5">
        <div className="flex items-center gap-2 flex-wrap">
          <Badge variant="secondary" className="font-mono text-xs gap-1.5">
            <Activity className="size-3 text-emerald-500" />
            Bun · Next.js 16 · shadcn/ui · Motion
          </Badge>
          <Badge variant="outline" className="font-mono text-xs">
            25+ Interactive Labs
          </Badge>
        </div>

        <div className="space-y-2 max-w-3xl">
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
            Traffic Lab — Interactive Distributed Systems
          </h1>
          <p className="text-sm md:text-base text-muted-foreground leading-relaxed">
            Experiment with real backend engines for{" "}
            <strong className="text-foreground">Rate Limiting</strong>,{" "}
            <strong className="text-foreground">Load Balancing</strong>,{" "}
            <strong className="text-foreground">Caching</strong>, and{" "}
            <strong className="text-foreground">Resilience</strong>—all backed
            by live Next.js API routes, Motion visualizations, and an end-to-end
            6-stage request pipeline.
          </p>
        </div>

        <div className="flex flex-wrap gap-3 pt-1">
          <Button
            nativeButton={false}
            render={<Link href="/pipeline" />}
            className="gap-2"
          >
            <Workflow className="size-4" />
            Launch E2E Pipeline
            <ArrowRight className="size-3.5" />
          </Button>
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link href="/rate-limit" />}
            className="gap-2"
          >
            <Gauge className="size-4" />
            Compare Rate Limiters
          </Button>
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link href="/caching/stampede" />}
            className="gap-2"
          >
            <Database className="size-4" />
            Try Cache Stampede
          </Button>
        </div>
      </div>

      {/* 4 Core Pillars */}
      <div className="grid gap-4 md:grid-cols-2">
        {PILLARS.map((pillar, i) => {
          const Icon = pillar.icon;
          return (
            <motion.div
              key={pillar.title}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <Card className="h-full flex flex-col justify-between hover:border-primary/40 transition-colors">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="text-base flex items-center gap-2">
                      <Icon className={`size-4 ${pillar.accent}`} />
                      {pillar.title}
                    </CardTitle>
                    <Badge variant="secondary" className="font-mono text-[10px]">
                      {pillar.badge}
                    </Badge>
                  </div>
                  <CardDescription className="text-xs leading-relaxed">
                    {pillar.description}
                  </CardDescription>
                </CardHeader>

                <CardContent className="flex items-center justify-between gap-2 flex-wrap pt-2 border-t">
                  <div className="flex flex-wrap gap-1.5">
                    {pillar.links.map((l) => (
                      <Button
                        key={l.href}
                        size="xs"
                        variant="outline"
                        nativeButton={false}
                        render={<Link href={l.href} />}
                        className="text-[11px] font-mono"
                      >
                        {l.label}
                      </Button>
                    ))}
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    nativeButton={false}
                    render={<Link href={pillar.href} />}
                    className="gap-1 h-7 px-2 text-xs ml-auto"
                  >
                    Explore
                    <ArrowRight className="size-3" />
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>
    </motion.div>
  );
}
