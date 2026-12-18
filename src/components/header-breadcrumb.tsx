"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ExcalidrawHint, LearnButton } from "@/components/learn-modal";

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

  "/load-balancing": { section: "Load Balancers", title: "Overview & Compare", endpoint: "/api/load-balancer/[algorithm]" },
  "/load-balancing/round-robin": { section: "Load Balancers", title: "Round Robin", endpoint: "/api/load-balancer/round-robin" },
  "/load-balancing/weighted-round-robin": { section: "Load Balancers", title: "Weighted Round Robin", endpoint: "/api/load-balancer/weighted-round-robin" },
  "/load-balancing/least-connections": { section: "Load Balancers", title: "Least Connections", endpoint: "/api/load-balancer/least-connections" },
  "/load-balancing/ip-hash": { section: "Load Balancers", title: "IP Hash", endpoint: "/api/load-balancer/ip-hash" },
  "/load-balancing/random": { section: "Load Balancers", title: "Random / P2C", endpoint: "/api/load-balancer/random" },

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
  "/rendering": { section: "Frontend", title: "Rendering Methods" },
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
      <div className="flex items-center gap-2 shrink-0">
        {pathname === "/" ? (
          <div className="flex items-center gap-1.5">
            <ExcalidrawHint text="Click here to Star " />
            <Button
              variant="ghost"
              size="icon-sm"
              nativeButton={false}
              aria-label="GitHub repository"
              render={
                <a
                  href="https://github.com/anupam0-0/Rate-Limiter"
                  target="_blank"
                  rel="noopener noreferrer"
                />
              }
              className="shrink-0 border-0 p-0 size-auto text-foreground hover:bg-transparent dark:hover:bg-transparent"
            >
              <svg
                viewBox="0 0 24 24"
                fill="currentColor"
                className="size-4.5"
                aria-hidden="true"
              >
                <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12Z" />
              </svg>
            </Button>
          </div>
        ) : (
          <LearnButton />
        )}
      </div>
    </div>
  );
}
