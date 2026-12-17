"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { Badge } from "@/components/ui/badge";

interface RouteInfo {
  section: string;
  title: string;
  endpoint?: string;
}

const ROUTE_META: Record<string, RouteInfo> = {
  "/": { section: "Traffic Lab", title: "Home" },
  "/rate-limit": { section: "Rate Limiters", title: "Overview & Compare", endpoint: "/api/rate-limit/[algorithm]" },
  "/token-bucket": { section: "Rate Limiters", title: "Token Bucket", endpoint: "/api/rate-limit/token-bucket" },
  "/leaky-bucket": { section: "Rate Limiters", title: "Leaky Bucket", endpoint: "/api/rate-limit/leaky-bucket" },
  "/fixed-window": { section: "Rate Limiters", title: "Fixed Window Counter", endpoint: "/api/rate-limit/fixed-window" },
  "/sliding-window-log": { section: "Rate Limiters", title: "Sliding Window Log", endpoint: "/api/rate-limit/sliding-window-log" },
  "/sliding-window-counter": { section: "Rate Limiters", title: "Sliding Window Counter", endpoint: "/api/rate-limit/sliding-window-counter" },

  "/lb": { section: "Load Balancers", title: "Overview & Compare", endpoint: "/api/load-balancer/[algorithm]" },
  "/lb/round-robin": { section: "Load Balancers", title: "Round Robin", endpoint: "/api/load-balancer/round-robin" },
  "/lb/weighted-round-robin": { section: "Load Balancers", title: "Weighted Round Robin", endpoint: "/api/load-balancer/weighted-round-robin" },
  "/lb/least-connections": { section: "Load Balancers", title: "Least Connections", endpoint: "/api/load-balancer/least-connections" },
  "/lb/ip-hash": { section: "Load Balancers", title: "IP Hash", endpoint: "/api/load-balancer/ip-hash" },
  "/lb/random": { section: "Load Balancers", title: "Random / P2C", endpoint: "/api/load-balancer/random" },

  "/cache": { section: "Caching", title: "Cache Algos (5-in-1)", endpoint: "/api/cache/[algorithm]" },
  "/cache/types": { section: "Caching", title: "Types of Caches" },
  "/cache/patterns": { section: "Caching", title: "Cache Patterns" },
  "/cache/invalidation": { section: "Caching", title: "Cache Invalidation" },
  "/caching/stampede": { section: "Caching", title: "Stampede Protection", endpoint: "/api/cache/stampede" },
  "/cache/lru": { section: "Caching", title: "LRU Cache", endpoint: "/api/cache/lru" },
  "/cache/lfu": { section: "Caching", title: "LFU Cache", endpoint: "/api/cache/lfu" },
  "/cache/fifo": { section: "Caching", title: "FIFO Cache", endpoint: "/api/cache/fifo" },
  "/cache/clock": { section: "Caching", title: "Clock (Second-Chance)", endpoint: "/api/cache/clock" },
  "/cache/arc": { section: "Caching", title: "ARC (Adaptive)", endpoint: "/api/cache/arc" },

  "/resilience/circuit-breaker": { section: "Resilience", title: "Circuit Breaker", endpoint: "/api/resilience/circuit-breaker" },
  "/resilience/consistent-hash": { section: "Resilience", title: "Consistent Hashing", endpoint: "/api/resilience/consistent-hash" },
  "/resilience/retry-jitter": { section: "Resilience", title: "Retry & Backoff Jitter", endpoint: "/api/resilience/retry-jitter" },
  "/resilience/bulkhead": { section: "Resilience", title: "Bulkhead Isolation", endpoint: "/api/resilience/bulkhead" },

  "/pipeline": { section: "Architecture", title: "End-to-End Pipeline", endpoint: "/api/pipeline" },
};

export function HeaderBreadcrumb() {
  const pathname = usePathname();
  const info = ROUTE_META[pathname] ?? {
    section: "Traffic Lab",
    title: pathname.replace(/^\//, "") || "Home",
  };

  return (
    <div className="flex items-center justify-between gap-3 w-full min-w-0">
      <div className="flex items-center gap-2 text-xs min-w-0">
        <span className="text-muted-foreground hidden sm:inline">
          {info.section}
        </span>
        <span className="text-muted-foreground hidden sm:inline">/</span>
        <span className="font-medium text-foreground truncate">{info.title}</span>
      </div>
      {info.endpoint && (
        <Badge
          variant="outline"
          className="font-mono text-[10px] text-muted-foreground shrink-0 hidden md:inline-flex"
        >
          {info.endpoint}
        </Badge>
      )}
    </div>
  );
}
