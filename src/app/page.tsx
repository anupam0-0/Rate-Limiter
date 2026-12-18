"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  ArrowRight,
  Database,
  Gauge,
  Layers,
  Workflow,
} from "lucide-react";

import {
  Card,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PillarSvg, type PillarId } from "@/components/pillar-svg";

const PILLARS: Array<{
  id: PillarId;
  title: string;
  href?: string;
}> = [
  {
    id: "rate-limit",
    title: "Rate Limiters",
    href: "/rate-limit",
  },
  {
    id: "lb",
    title: "Load Balancers",
    href: "/load-balancing",
  },
  {
    id: "cache",
    title: "Caching",
    href: "/cache",
  },
  {
    id: "resilience",
    title: "Resilience Patterns",
    href: "/resilience/circuit-breaker",
  },
  {
    id: "rendering",
    title: "Frontend Rendering",
    href: "/rendering",
  },
  {
    id: "queues",
    title: "Message Queues",
  },
  {
    id: "database",
    title: "Database Scaling",
  },
  {
    id: "consensus",
    title: "Consensus & Locks",
  },
  {
    id: "routing",
    title: "Traffic Routing",
  },
  {
    id: "observability",
    title: "Observability",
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
      <div className="space-y-5">
        <div className="space-y-2 max-w-3xl">
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
            Traffic Lab — Interactive Distributed Systems
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Interactive labs for Rate Limiting, Load Balancing, Caching,
            Resilience, and Frontend Rendering—plus an end-to-end 6-stage
            request pipeline.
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
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link href="/rendering" />}
            className="gap-2"
          >
            <Layers className="size-4" />
            Explore Rendering
          </Button>
        </div>
      </div>

      {/* Core Pillars */}
      <div className="grid gap-5 grid-cols-1 sm:grid-cols-2 xl:grid-cols-4">
        {PILLARS.map((pillar, i) => {
          const card = (
            <Card className="h-full min-h-[280px] sm:min-h-[300px] rounded-2xl p-3 flex flex-col justify-between hover:border-primary/40 transition-colors">
              <PillarSvg id={pillar.id} />

              <div className="rounded-lg border bg-muted/20 px-3 py-2 flex items-center justify-center gap-2 text-sm font-semibold tracking-tight">
                <span>{pillar.title}</span>
                {!pillar.href && (
                  <span className="text-[10px] font-mono font-normal text-muted-foreground">
                    Soon
                  </span>
                )}
              </div>
            </Card>
          );

          return (
            <motion.div
              key={pillar.title}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
            >
              {pillar.href ? (
                <Link href={pillar.href} className="block h-full group">
                  {card}
                </Link>
              ) : (
                <div className="h-full opacity-85">{card}</div>
              )}
            </motion.div>
          );
        })}
      </div>
    </motion.div>
  );
}
