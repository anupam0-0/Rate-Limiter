"use client";

import * as React from "react";
import { Check, Code2, Copy } from "lucide-react";

import type { AlgorithmId, RateLimitConfig } from "@/lib/rate-limiters/types";
import type { LoadBalancerId } from "@/lib/load-balancers/types";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

type CodeExportProps =
  | {
      kind: "rate-limit";
      algorithm: AlgorithmId;
      config: Required<RateLimitConfig>;
    }
  | {
      kind: "load-balancer";
      algorithm: LoadBalancerId;
    };

function buildRateLimitSnippets(
  algorithm: AlgorithmId,
  cfg: Required<RateLimitConfig>
) {
  const windowSec = Math.max(1, Math.round(cfg.windowMs / 1000));

  const ts = `// Bun / TypeScript middleware (${algorithm})
import { createLimiter } from "@/lib/rate-limiters/engines";

const limiter = createLimiter("${algorithm}", {
  capacity: ${cfg.capacity},
  refillRate: ${cfg.refillRate},
  leakRate: ${cfg.leakRate},
  limit: ${cfg.limit},
  windowMs: ${cfg.windowMs},
});

export function handleRequest() {
  const decision = limiter.consume();
  if (!decision.allowed) {
    return new Response("Too Many Requests", { status: 429, headers: decision.headers });
  }
  return new Response("OK", { status: 200, headers: decision.headers });
}`;

  const redis = `# Redis reference (${algorithm})
# Key: rl:<client_id> | Limit: ${cfg.limit || cfg.capacity} | Window: ${windowSec}s
${
  algorithm === "fixed-window"
    ? `MULTI\nINCR rl:user_123\nEXPIRE rl:user_123 ${windowSec} NX\nEXEC`
    : algorithm === "sliding-window-log"
    ? `# Sorted Set (ZSET) rolling ${windowSec}s window\nZREMRANGEBYSCORE rl:user_123 0 <now_ms - ${cfg.windowMs}>\nZCARD rl:user_123\nZADD rl:user_123 <now_ms> <req_id>\nPEXPIRE rl:user_123 ${cfg.windowMs}`
    : `# Atomic Lua script recommended for ${algorithm}\n# capacity=${cfg.capacity}, refill=${cfg.refillRate}/s, limit=${cfg.limit}, window=${windowSec}s`
}`;

  const nginx = `# NGINX rate limiting (${algorithm})
limit_req_zone $binary_remote_addr zone=api_limit:10m rate=${Math.max(1, Math.round(cfg.refillRate || cfg.leakRate || 2))}r/s;

server {
  location /api/ {
    limit_req zone=api_limit burst=${cfg.capacity} nodelay;
    limit_req_status 429;
  }
}`;

  return { ts, redis, nginx };
}

function buildLoadBalancerSnippets(algorithm: LoadBalancerId) {
  const directive =
    algorithm === "least-connections"
      ? "  least_conn;"
      : algorithm === "ip-hash"
      ? "  ip_hash;"
      : algorithm === "random"
      ? "  random two least_conn;"
      : "";

  const nginx = `# NGINX upstream (${algorithm})
upstream backend_pool {
${directive ? directive + "\n" : ""}  server 10.0.0.1:3000 weight=4;
  server 10.0.0.2:3000 weight=2;
  server 10.0.0.3:3000 weight=2;
  server 10.0.0.4:3000 weight=1;
}

server {
  location / {
    proxy_pass http://backend_pool;
  }
}`;

  const ts = `// Bun / TypeScript router (${algorithm})
import { LoadBalancerEngine } from "@/lib/load-balancers/engines";

const lb = new LoadBalancerEngine("${algorithm}");

export function routeIncoming(clientIp: string) {
  const decision = lb.route(clientIp);
  if (!decision.allowed) {
    return new Response(decision.reason, { status: 503 });
  }
  return Response.json({ target: decision.serverName, reason: decision.reason });
}`;

  return { ts, nginx };
}

export function CodeExportButton(props: CodeExportProps) {
  const [copied, setCopied] = React.useState(false);

  const copyText = async (text: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const snippets =
    props.kind === "rate-limit"
      ? buildRateLimitSnippets(props.algorithm, props.config)
      : buildLoadBalancerSnippets(props.algorithm);

  return (
    <Sheet>
      <SheetTrigger
        render={
          <Button variant="outline" className="gap-1.5">
            <Code2 className="size-3.5" />
            View Code
          </Button>
        }
      />
      <SheetContent className="sm:max-w-xl overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Production Config & Code</SheetTitle>
          <SheetDescription>
            Generated from your current {props.algorithm} parameters
          </SheetDescription>
        </SheetHeader>

        <div className="mt-6">
          <Tabs defaultValue="ts">
            <TabsList className="w-full">
              <TabsTrigger value="ts" className="flex-1">
                TypeScript / Bun
              </TabsTrigger>
              {"redis" in snippets && (
                <TabsTrigger value="redis" className="flex-1">
                  Redis
                </TabsTrigger>
              )}
              <TabsTrigger value="nginx" className="flex-1">
                NGINX
              </TabsTrigger>
            </TabsList>

            {(["ts", "redis", "nginx"] as const).map((tab) => {
              const code = (snippets as Record<string, string | undefined>)[tab];
              if (!code) return null;
              return (
                <TabsContent key={tab} value={tab} className="mt-4 space-y-2">
                  <div className="flex justify-end">
                    <Button
                      size="xs"
                      variant="secondary"
                      onClick={() => copyText(code)}
                      className="gap-1"
                    >
                      {copied ? (
                        <Check className="size-3 text-emerald-500" />
                      ) : (
                        <Copy className="size-3" />
                      )}
                      {copied ? "Copied" : "Copy"}
                    </Button>
                  </div>
                  <pre className="rounded-lg border bg-muted/40 p-3 text-xs font-mono overflow-x-auto leading-relaxed">
                    {code}
                  </pre>
                </TabsContent>
              );
            })}
          </Tabs>
        </div>
      </SheetContent>
    </Sheet>
  );
}
