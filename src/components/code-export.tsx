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

function HighlightedCode({
  code,
  lang,
}: {
  code: string;
  lang: "ts" | "redis" | "nginx";
}) {
  const tokenRegex =
    lang === "ts"
      ? /(\/\/.*$|"(?:\\.|[^"])*"|'(?:\\.|[^'])*'|\b(?:import|from|export|function|const|let|if|return|new)\b|\b\d+(?:\.\d+)?\b)/gm
      : lang === "redis"
      ? /(#.*$|"(?:\\.|[^"])*"|\b(?:MULTI|INCR|EXPIRE|PEXPIRE|EXEC|ZREMRANGEBYSCORE|ZCARD|ZADD|NX)\b|\b\d+(?:\.\d+)?\b)/gm
      : /(#.*$|"(?:\\.|[^"])*"|\b(?:limit_req_zone|limit_req|limit_req_status|upstream|server|location|proxy_pass|zone|rate|burst|nodelay|weight)\b|\b\d+(?:[msrkmg]+)?\b)/gm;

  const lines = code.split("\n");

  return (
    <pre className="rounded-lg border bg-neutral-900/80 text-neutral-100 p-4 text-xs font-mono overflow-x-auto leading-relaxed">
      {lines.map((line, lineIdx) => {
        const parts: React.ReactNode[] = [];
        let lastIndex = 0;
        let match: RegExpExecArray | null;
        tokenRegex.lastIndex = 0;

        while ((match = tokenRegex.exec(line)) !== null) {
          if (match.index > lastIndex) {
            parts.push(line.slice(lastIndex, match.index));
          }
          const tok = match[0];
          let cls = "text-zinc-100";
          if (tok.startsWith("//") || tok.startsWith("#")) {
            cls = "text-zinc-500 italic";
          } else if (tok.startsWith('"') || tok.startsWith("'")) {
            cls = "text-emerald-400";
          } else if (/^\d/.test(tok)) {
            cls = "text-amber-300";
          } else if (lang === "ts") {
            cls = "text-violet-400 font-medium";
          } else {
            cls = "text-sky-400 font-medium";
          }
          parts.push(
            <span key={`${lineIdx}-${match.index}`} className={cls}>
              {tok}
            </span>
          );
          lastIndex = match.index + tok.length;
        }
        if (lastIndex < line.length) {
          parts.push(line.slice(lastIndex));
        }

        return (
          <div key={lineIdx} className="min-h-[1.25em]">
            {parts.length > 0 ? parts : " "}
          </div>
        );
      })}
    </pre>
  );
}

export function CodeExportButton(props: CodeExportProps) {
  const [copied, setCopied] = React.useState(false);
  const [width, setWidth] = React.useState(560);

  const startResize = (e: React.MouseEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const startWidth = width;

    const onMove = (ev: MouseEvent) => {
      const delta = startX - ev.clientX;
      const maxW = Math.round(window.innerWidth * 0.9);
      setWidth(Math.min(maxW, Math.max(380, startWidth + delta)));
    };

    const onUp = () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };

    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  };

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
      <SheetContent
        style={{ width: `${width}px`, maxWidth: "92vw" }}
        className="sm:max-w-none overflow-y-auto px-6 py-6"
      >
        <div
          onMouseDown={startResize}
          title="Drag to resize"
          className="absolute inset-y-0 left-0 w-2 cursor-ew-resize hover:bg-primary/20 transition-colors flex items-center justify-center group"
        >
          <div className="h-10 w-1 rounded-full bg-border group-hover:bg-primary transition-colors" />
        </div>
        <SheetHeader className="px-0">
          <SheetTitle>Production Config & Code</SheetTitle>
          <SheetDescription>
            Generated from your current {props.algorithm} parameters
          </SheetDescription>
        </SheetHeader>

        <div className="mt-6">
          <Tabs defaultValue="ts">
            <TabsList className="w-full gap-1">
              <TabsTrigger
                value="ts"
                className="flex-1 text-sky-400 dark:text-sky-400 hover:text-sky-400 dark:hover:text-sky-400 data-active:text-sky-400 dark:data-active:text-sky-400"
              >
                TypeScript / Bun
              </TabsTrigger>
              {"redis" in snippets && (
                <TabsTrigger
                  value="redis"
                  className="flex-1 text-red-400 dark:text-red-400 hover:text-red-400 dark:hover:text-red-400 data-active:text-red-400 dark:data-active:text-red-400"
                >
                  Redis
                </TabsTrigger>
              )}
              <TabsTrigger
                value="nginx"
                className="flex-1 text-emerald-400 dark:text-emerald-400 hover:text-emerald-400 dark:hover:text-emerald-400 data-active:text-emerald-400 dark:data-active:text-emerald-400"
              >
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
                  <HighlightedCode code={code} lang={tab} />
                </TabsContent>
              );
            })}
          </Tabs>
        </div>
      </SheetContent>
    </Sheet>
  );
}
