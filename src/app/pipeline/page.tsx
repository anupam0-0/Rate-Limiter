"use client";

import * as React from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import { ArrowUpRight, Flame, Pencil, RotateCcw, Send, Zap } from "lucide-react";

import { ALGORITHMS, type AlgorithmId, type RateLimitDecision } from "@/lib/rate-limiters/types";
import { LOAD_BALANCERS, type BackendServer, type LoadBalancerId } from "@/lib/load-balancers/types";
import {
  CACHE_ALGORITHMS,
  type CacheAlgorithmId,
  type CacheInvalidationMode,
  type CachePatternMode,
  type StampedeMode,
} from "@/lib/cache/types";
import type { CircuitBreakerSnapshot } from "@/lib/resilience/circuit-breaker";
import type { JitterStrategy } from "@/lib/resilience/retry-jitter";
import {
  PipelineDiagram,
  type LastPipelineTrace,
} from "@/components/pipeline-diagram";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

const firstVal = (v: number | readonly number[]) =>
  Array.isArray(v) ? v[0] : (v as number);

interface PipelineTrace extends LastPipelineTrace {
  message: string;
}

interface CacheInfo {
  enabled: boolean;
  algo: CacheAlgorithmId;
  value: string | null;
  remainingTtlMs: number;
  hits: number;
  misses: number;
  stale?: boolean;
}

interface BulkheadInfo {
  active: number;
  max: number;
}

interface DatabaseInfo {
  queries: number;
  errors: number;
  latencyMs: number;
  version?: number;
}

const CACHE_KEYS = ["item:A", "item:B", "item:C", "item:D", "item:E"];
const CACHE_PATTERNS: CachePatternMode[] = [
  "cache-aside",
  "read-through",
  "write-through",
  "write-behind",
  "write-around",
];
const INVALIDATIONS: CacheInvalidationMode[] = [
  "ttl",
  "purge",
  "write-through",
  "surrogate-tag",
];
const STAMPEDE_MODES: StampedeMode[] = [
  "unprotected",
  "singleflight",
  "singleflight-xfetch",
];
const RETRY_STRATEGIES: JitterStrategy[] = [
  "none",
  "exponential",
  "full-jitter",
  "equal-jitter",
  "decorrelated-jitter",
];

const STAGE_INFO = {
  rateLimiter: {
    title: "1. Rate Limiter",
    what: [
      { label: "Token Bucket", detail: "Refills tokens steadily; allows bursts up to bucket capacity." },
      { label: "Leaky Bucket", detail: "Drains queued requests at a fixed rate; smooths spikes." },
      { label: "Fixed Window", detail: "Simple per-window counter; fast O(1) but allows edge bursts." },
      { label: "Sliding Log", detail: "Tracks exact request timestamps; 100% accurate, higher memory." },
      { label: "Sliding Counter", detail: "Weighted 2-window counter; near-exact accuracy in O(1) memory." },
      { label: "Counter (left)", detail: "Remaining budget before returning 429 Too Many Requests." },
    ],
    how: [
      "Pick an algorithm, then click Burst 8× to test 200 vs 429 gating.",
    ],
    links: [
      { label: "5-Way Compare", href: "/rate-limit" },
      { label: "Token Bucket", href: "/token-bucket" },
      { label: "Leaky Bucket", href: "/leaky-bucket" },
      { label: "Fixed Window", href: "/fixed-window" },
      { label: "Sliding Log", href: "/sliding-window-log" },
      { label: "Sliding Counter", href: "/sliding-window-counter" },
    ],
  },
  loadBalancer: {
    title: "3. Load Balancer",
    what: [
      { label: "Round Robin", detail: "Cycles sequentially across healthy servers." },
      { label: "Weighted RR", detail: "Routes proportionally by server weight/capacity." },
      { label: "Least Conn", detail: "Picks the server with the fewest active in-flight requests." },
      { label: "IP Hash", detail: "Hashes client IP for sticky routing to the same server." },
      { label: "Random / P2C", detail: "Samples 2 random servers and picks the less busy one." },
      { label: "SA–SD Buttons", detail: "Show each node's request count; click to toggle DOWN (red) or UP." },
    ],
    how: [
      "Select a strategy, toggle a server DOWN, and send Burst 8× to watch failover.",
    ],
    links: [
      { label: "LB Overview", href: "/load-balancing" },
      { label: "Round Robin", href: "/load-balancing/round-robin" },
      { label: "Weighted RR", href: "/load-balancing/weighted-round-robin" },
      { label: "Least Conn", href: "/load-balancing/least-connections" },
      { label: "IP Hash", href: "/load-balancing/ip-hash" },
      { label: "Random / P2C", href: "/load-balancing/random" },
    ],
  },
  resilience: {
    title: "4. Resilience & DB",
    what: [
      { label: "CB (Circuit Breaker)", detail: "CLOSED (normal), OPEN (fail fast on outage), HALF-OPEN (recovery probe)." },
      { label: "Retry / Jitter", detail: "Backoff strategy on DB failure (none, exponential, full/equal/decorrelated jitter)." },
      { label: "DB Error Rate", detail: "Simulated % chance a DB query fails, triggering retries and CB trips." },
      { label: "Bulkhead Max", detail: "Caps concurrent in-flight DB calls to isolate pool saturation." },
    ],
    how: [
      "Raise DB Error Rate (e.g. 80%) + Burst 8× to trip CB OPEN; lower Bulkhead Max to test concurrency limits.",
    ],
    links: [
      { label: "Circuit Breaker", href: "/resilience/circuit-breaker" },
      { label: "Retry & Jitter", href: "/resilience/retry-jitter" },
      { label: "Bulkhead", href: "/resilience/bulkhead" },
      { label: "Consistent Hash", href: "/resilience/consistent-hash" },
    ],
  },
  cache: {
    title: "2. Cache (All Variations)",
    what: [
      { label: "Switch & Status", detail: "Toggle cache ON/OFF; view Hits (H), Misses (M), and COLD / FRESH / STALE." },
      { label: "Eviction Algo", detail: "Which key to evict when full: LRU, LFU, FIFO, Clock, or ARC." },
      { label: "Pattern", detail: "Who talks to DB: cache-aside, read/write-through, write-behind, write-around." },
      { label: "Invalidation", detail: "How DB writes affect cache: ttl, purge, write-through, or surrogate-tag." },
      { label: "Stampede", detail: "Coalesces concurrent misses (singleflight / xfetch) vs unprotected herd." },
      { label: "Request Key", detail: "Target key (item:A–E) used by Read 1×, Burst 8×, and Write DB." },
    ],
    how: [
      "Pick a key -> Read 1× (warm) -> Write DB (check FRESH/STALE), or Expire Cache + Burst 8× for stampede.",
    ],
    links: [
      { label: "Cache Algos", href: "/cache" },
      { label: "Cache Types", href: "/cache/types" },
      { label: "Patterns", href: "/cache/patterns" },
      { label: "Invalidation", href: "/cache/invalidation" },
      { label: "Stampede", href: "/caching/stampede" },
    ],
  },
};

function StageInfoButton({
  info,
}: {
  info: (typeof STAGE_INFO)[keyof typeof STAGE_INFO];
}) {
  return (
    <Dialog>
      <DialogTrigger
        render={
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label={info.title}
            className="border-0 p-0 size-auto text-muted-foreground hover:text-foreground hover:bg-transparent dark:hover:bg-transparent"
          />
        }
      >
        <span className="font-mono text-sm font-semibold leading-none">?</span>
      </DialogTrigger>
      <DialogContent className="sm:max-w-xl bg-sidebar text-sidebar-foreground border-sidebar-border p-6">
        <DialogTitle className="text-base font-semibold text-sidebar-foreground/90">
          {info.title}
        </DialogTitle>
        <div className="space-y-4 text-sm leading-relaxed text-sidebar-foreground/85 pt-1">
          <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
            {info.what.map((w) => (
              <li key={w.label}>
                <strong className="font-medium text-sidebar-foreground/85">
                  {w.label}:
                </strong>{" "}
                {w.detail}
              </li>
            ))}
          </ul>

          <div className="space-y-1 text-muted-foreground">
            <div className="text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/75">
              How to use
            </div>
            {info.how.map((step) => (
              <p key={step}>{step}</p>
            ))}
          </div>

          <div className="space-y-1.5 pt-2 border-t border-sidebar-border">
            <div className="text-xs font-semibold uppercase tracking-wider text-sidebar-foreground/75">
              Dedicated Labs
            </div>
            <div className="flex flex-wrap gap-1.5">
              {info.links.map((l) => (
                <Button
                  key={l.href}
                  variant="outline"
                  size="xs"
                  nativeButton={false}
                  render={<Link href={l.href} />}
                  className="gap-1 font-mono text-[11px]"
                >
                  {l.label}
                  <ArrowUpRight className="size-3" />
                </Button>
              ))}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function PipelinePage() {
  const [rateLimiterEnabled, setRateLimiterEnabled] = React.useState(true);
  const [lbEnabled, setLbEnabled] = React.useState(true);
  const [resilienceEnabled, setResilienceEnabled] = React.useState(true);
  const [rateAlgo, setRateAlgo] = React.useState<AlgorithmId>("token-bucket");
  const [lbAlgo, setLbAlgo] = React.useState<LoadBalancerId>("round-robin");
  const [cacheAlgo, setCacheAlgo] = React.useState<CacheAlgorithmId>("lru");
  const [cachePattern, setCachePattern] = React.useState<CachePatternMode>("cache-aside");
  const [cacheInvalidation, setCacheInvalidation] = React.useState<CacheInvalidationMode>("ttl");
  const [stampedeMode, setStampedeMode] = React.useState<StampedeMode>("singleflight");
  const [retryStrategy, setRetryStrategy] = React.useState<JitterStrategy>("full-jitter");
  const [cacheKey, setCacheKey] = React.useState("item:A");
  const [rl, setRl] = React.useState<RateLimitDecision | null>(null);
  const [servers, setServers] = React.useState<BackendServer[]>([]);
  const [cb, setCb] = React.useState<CircuitBreakerSnapshot | null>(null);
  const [cache, setCache] = React.useState<CacheInfo>({
    enabled: true,
    algo: "lru",
    value: null,
    remainingTtlMs: 0,
    hits: 0,
    misses: 0,
  });
  const [bulkhead, setBulkhead] = React.useState<BulkheadInfo>({
    active: 0,
    max: 6,
  });
  const [db, setDb] = React.useState<DatabaseInfo>({
    queries: 0,
    errors: 0,
    latencyMs: 45,
    version: 1,
  });
  const [traces, setTraces] = React.useState<PipelineTrace[]>([]);
  const [lastTrace, setLastTrace] = React.useState<LastPipelineTrace | null>(
    null
  );
  const [pulseKey, setPulseKey] = React.useState(0);

  const applyData = React.useCallback((data: Record<string, unknown>) => {
    if (typeof data.rateLimiterEnabled === "boolean") setRateLimiterEnabled(data.rateLimiterEnabled);
    if (typeof data.lbEnabled === "boolean") setLbEnabled(data.lbEnabled);
    if (typeof data.resilienceEnabled === "boolean") setResilienceEnabled(data.resilienceEnabled);
    if (data.rateAlgo) setRateAlgo(data.rateAlgo as AlgorithmId);
    if (data.lbAlgo) setLbAlgo(data.lbAlgo as LoadBalancerId);
    if (data.cacheAlgo) setCacheAlgo(data.cacheAlgo as CacheAlgorithmId);
    if (data.cachePattern) setCachePattern(data.cachePattern as CachePatternMode);
    if (data.cacheInvalidation) setCacheInvalidation(data.cacheInvalidation as CacheInvalidationMode);
    if (data.stampedeMode) setStampedeMode(data.stampedeMode as StampedeMode);
    if (data.retryStrategy) setRetryStrategy(data.retryStrategy as JitterStrategy);
    if (typeof data.cacheKey === "string") setCacheKey(data.cacheKey);
    if (data.rateLimit) setRl(data.rateLimit as RateLimitDecision);
    if (data.loadBalancer) {
      const lb = data.loadBalancer as { servers?: BackendServer[] };
      setServers(lb.servers ?? []);
    }
    if (data.circuitBreaker) setCb(data.circuitBreaker as CircuitBreakerSnapshot);
    if (data.cache) setCache(data.cache as CacheInfo);
    if (data.bulkhead) setBulkhead(data.bulkhead as BulkheadInfo);
    if (data.database) setDb(data.database as DatabaseInfo);
  }, []);

  const fetchPipeline = React.useCallback(async () => {
    try {
      const res = await fetch("/api/pipeline", { cache: "no-store" });
      if (!res.ok) return;
      applyData(await res.json());
    } catch {
      // Ignore transient/aborted poll errors
    }
  }, [applyData]);

  React.useEffect(() => {
    const initial = setTimeout(fetchPipeline, 0);
    const timer = setInterval(fetchPipeline, 300);
    return () => {
      clearTimeout(initial);
      clearInterval(timer);
    };
  }, [fetchPipeline]);

  const sendTraffic = async (count = 1, operation: "read" | "write" = "read") => {
    const res = await fetch("/api/pipeline", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ count, cacheKey, operation }),
    });
    const data = await res.json();
    applyData(data);
    if (Array.isArray(data.traces) && data.traces.length > 0) {
      const list = data.traces as PipelineTrace[];
      setLastTrace(list[list.length - 1]);
      setPulseKey((k) => k + 1);
      setTraces((prev) => [...list.reverse(), ...prev].slice(0, 35));
    }
  };

  const patchPipeline = async (payload: Record<string, unknown>) => {
    const res = await fetch("/api/pipeline", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) applyData(await res.json());
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div className="space-y-1.5">
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">
            End-to-End Request Pipeline
          </h1>
          <p className="text-sm text-muted-foreground max-w-2xl">
            Mix and match Rate Limiters, Caching, Load Balancers, and Resilience in one 6-stage pipeline.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0 md:justify-end">
          <Button onClick={() => sendTraffic(1, "read")} className="gap-1.5">
            <Send className="size-3.5" />
            Read 1×
          </Button>
          <Button
            variant="secondary"
            onClick={() => sendTraffic(8, "read")}
            className="gap-1.5"
          >
            <Zap className="size-3.5" />
            Burst 8×
          </Button>
          <Button
            variant="secondary"
            onClick={() => sendTraffic(1, "write")}
            className="gap-1.5"
          >
            <Pencil className="size-3.5" />
            Write DB
          </Button>
          <Button
            variant="outline"
            onClick={() => patchPipeline({ expireCache: true })}
            className="gap-1.5"
          >
            <Flame className="size-3.5" />
            Expire Cache
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              patchPipeline({ reset: true });
              setTraces([]);
              setLastTrace(null);
            }}
            className="gap-1.5"
          >
            <RotateCcw className="size-3.5" />
            Reset
          </Button>
        </div>
      </div>

      {/* Live SVG Architecture Diagram */}
      <PipelineDiagram
        rateLimiterEnabled={rateLimiterEnabled}
        rateRemaining={rl?.remaining ?? 12}
        rateLimit={rl?.limit ?? 12}
        cacheEnabled={cache.enabled}
        cacheValue={cache.value}
        lbEnabled={lbEnabled}
        resilienceEnabled={resilienceEnabled}
        circuitState={cb?.state ?? "CLOSED"}
        bulkheadActive={bulkhead.active}
        bulkheadMax={bulkhead.max}
        servers={servers}
        dbQueries={db.queries}
        dbErrors={db.errors}
        lastTrace={lastTrace}
        pulseKey={pulseKey}
      />

      {/* Stage Controls Bento Grid */}
      <div className="grid gap-4 grid-cols-1 md:grid-cols-2 xl:grid-cols-12">
        {/* 1. Rate Limiter */}
        <Card className="xl:col-span-4">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center justify-between">
              <span>1. Rate Limiter (All 5)</span>
              <div className="flex items-center gap-2">
                <Switch
                  checked={rateLimiterEnabled}
                  onCheckedChange={(v) => patchPipeline({ rateLimiterEnabled: v })}
                />
                <StageInfoButton info={STAGE_INFO.rateLimiter} />
              </div>
            </CardTitle>
            <CardDescription className="text-xs font-mono">
              {rateLimiterEnabled ? `${rl?.remaining ?? 0} / ${rl?.limit ?? 12} left` : "OFF (bypassed)"}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-1.5">
            {ALGORITHMS.map((a) => (
              <Button
                key={a.id}
                size="xs"
                variant={rateAlgo === a.id ? "default" : "outline"}
                onClick={() => patchPipeline({ rateAlgo: a.id })}
                className="text-[10px] font-mono"
              >
                {a.shortName}
              </Button>
            ))}
          </CardContent>
        </Card>

        {/* 3. Load Balancer */}
        <Card className="xl:col-span-4">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center justify-between">
              <span>3. Load Balancer (All 5)</span>
              <div className="flex items-center gap-2">
                <Switch
                  checked={lbEnabled}
                  onCheckedChange={(v) => patchPipeline({ lbEnabled: v })}
                />
                <StageInfoButton info={STAGE_INFO.loadBalancer} />
              </div>
            </CardTitle>
            <CardDescription className="text-xs font-mono">
              {lbEnabled ? `Active: ${lbAlgo}` : "OFF (direct)"}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            <div className="flex flex-wrap gap-1.5">
              {LOAD_BALANCERS.map((lb) => (
                <Button
                  key={lb.id}
                  size="xs"
                  variant={lbAlgo === lb.id ? "default" : "outline"}
                  onClick={() => patchPipeline({ lbAlgo: lb.id })}
                  className="text-[10px] font-mono"
                >
                  {lb.shortName}
                </Button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {servers.map((srv) => (
                <Button
                  key={srv.id}
                  size="xs"
                  variant={srv.healthy ? "outline" : "destructive"}
                  onClick={() => patchPipeline({ toggleHealth: srv.id })}
                  className="justify-between font-mono text-[10px]"
                >
                  <span>{srv.name.replace("Server ", "S")}</span>
                  <span>{srv.totalRequests}</span>
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* 4. Guard, Retry/Jitter & Database */}
        <Card className="md:col-span-2 xl:col-span-4">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center justify-between">
              <span>4. Resilience & DB</span>
              <div className="flex items-center gap-2">
                <Switch
                  checked={resilienceEnabled}
                  onCheckedChange={(v) => patchPipeline({ resilienceEnabled: v })}
                />
                <StageInfoButton info={STAGE_INFO.resilience} />
              </div>
            </CardTitle>
            <CardDescription className="text-xs font-mono">
              {resilienceEnabled ? `CB: ${cb?.state ?? "CLOSED"}` : "Resilience: OFF"} · DB v{db.version ?? 1} ({db.queries}q)
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="space-y-1.5">
              <div className="text-[10px] text-muted-foreground font-mono">
                Retry / Jitter (on DB failure)
              </div>
              <div className="flex flex-wrap gap-1">
                {RETRY_STRATEGIES.map((rs) => (
                  <Button
                    key={rs}
                    size="xs"
                    variant={retryStrategy === rs ? "default" : "outline"}
                    onClick={() => patchPipeline({ retryStrategy: rs })}
                    className="text-[9px] font-mono h-5 px-1.5"
                  >
                    {rs}
                  </Button>
                ))}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 pt-1">
              <div className="space-y-1.5">
                <div className="flex justify-between">
                  <Label className="text-[11px]">DB Error Rate</Label>
                  <span className="font-mono">{cb?.simulatedFailureRate ?? 20}%</span>
                </div>
                <Slider
                  min={0}
                  max={100}
                  step={10}
                  value={[cb?.simulatedFailureRate ?? 20]}
                  onValueChange={(v) =>
                    patchPipeline({ failureRate: firstVal(v) })
                  }
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between">
                  <Label className="text-[11px]">Bulkhead Max</Label>
                  <span className="font-mono">{bulkhead.max}</span>
                </div>
                <Slider
                  min={1}
                  max={12}
                  step={1}
                  value={[bulkhead.max]}
                  onValueChange={(v) =>
                    patchPipeline({ bulkheadMax: firstVal(v) })
                  }
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 2. Cache Algos + Patterns + Invalidation + Stampede */}
        <Card className="md:col-span-2 xl:col-span-12">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center justify-between">
              <span>2. Cache (All Variations)</span>
              <div className="flex items-center gap-2">
                <Switch
                  checked={cache.enabled}
                  onCheckedChange={(v) => patchPipeline({ cacheEnabled: v })}
                />
                <StageInfoButton info={STAGE_INFO.cache} />
              </div>
            </CardTitle>
            <CardDescription className="text-xs font-mono">
              {cache.hits}H / {cache.misses}M · {cache.stale ? "STALE" : cache.value ?? "COLD"}
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 text-[10px]">
            <div className="space-y-1.5">
              <div className="text-muted-foreground font-mono">Eviction Algo</div>
              <div className="flex flex-wrap gap-1">
                {CACHE_ALGORITHMS.map((c) => (
                  <Button
                    key={c.id}
                    size="xs"
                    variant={cacheAlgo === c.id ? "default" : "outline"}
                    onClick={() => patchPipeline({ cacheAlgo: c.id })}
                    className="text-[10px] font-mono h-5 px-1.5"
                  >
                    {c.shortName}
                  </Button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-muted-foreground font-mono">Pattern</div>
              <div className="flex flex-wrap gap-1">
                {CACHE_PATTERNS.map((pt) => (
                  <Button
                    key={pt}
                    size="xs"
                    variant={cachePattern === pt ? "default" : "outline"}
                    onClick={() => patchPipeline({ cachePattern: pt })}
                    className="text-[9px] font-mono h-5 px-1.5"
                  >
                    {pt}
                  </Button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-muted-foreground font-mono">Invalidation</div>
              <div className="flex flex-wrap gap-1">
                {INVALIDATIONS.map((inv) => (
                  <Button
                    key={inv}
                    size="xs"
                    variant={cacheInvalidation === inv ? "default" : "outline"}
                    onClick={() => patchPipeline({ cacheInvalidation: inv })}
                    className="text-[9px] font-mono h-5 px-1.5"
                  >
                    {inv}
                  </Button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-muted-foreground font-mono">Stampede Protection</div>
              <div className="flex flex-wrap gap-1">
                {STAMPEDE_MODES.map((sm) => (
                  <Button
                    key={sm}
                    size="xs"
                    variant={stampedeMode === sm ? "default" : "outline"}
                    onClick={() => patchPipeline({ stampedeMode: sm })}
                    className="text-[9px] font-mono h-5 px-1.5"
                  >
                    {sm === "singleflight-xfetch" ? "xfetch" : sm}
                  </Button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-muted-foreground font-mono">
                Request Key (Read / Write)
              </div>
              <div className="flex flex-wrap gap-1">
                {CACHE_KEYS.map((k) => (
                  <Button
                    key={k}
                    size="xs"
                    variant={cacheKey === k ? "default" : "outline"}
                    onClick={() => {
                      setCacheKey(k);
                      patchPipeline({ cacheKey: k });
                    }}
                    className="text-[9px] font-mono h-5 px-1.5"
                  >
                    {k}
                  </Button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Trace Log */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Pipeline Request Trace</CardTitle>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-56 pr-3">
            {traces.length === 0 ? (
              <div className="h-44 flex items-center justify-center text-xs text-muted-foreground">
                Click &ldquo;Read 1×&rdquo;, &ldquo;Burst 8×&rdquo;, or &ldquo;Write DB&rdquo; to trace requests through all 6 stages.
              </div>
            ) : (
              <div className="space-y-1.5">
                <AnimatePresence initial={false}>
                  {traces.map((t, i) => (
                    <motion.div
                      key={`${i}-${t.message}`}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="flex items-center justify-between rounded-md border px-3 py-1.5 text-xs font-mono bg-muted/20"
                    >
                      <div className="flex items-center gap-2.5">
                        <Badge
                          variant={
                            t.finalStatus === 200 ? "secondary" : "destructive"
                          }
                          className="h-5 px-1.5 text-[10px]"
                        >
                          {t.finalStatus}
                        </Badge>
                        <span>{t.message}</span>
                      </div>
                      <span className="text-muted-foreground">
                        stage: {t.stoppedAt}
                      </span>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}
          </ScrollArea>
        </CardContent>
      </Card>
    </motion.div>
  );
}
