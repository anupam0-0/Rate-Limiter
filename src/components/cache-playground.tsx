"use client";

import * as React from "react";
import { motion, AnimatePresence } from "motion/react";
import { Play, RotateCcw, Send } from "lucide-react";

import {
  CACHE_ALGORITHMS,
  type CacheAccessResult,
  type CacheAlgorithmId,
  type CacheSnapshot,
} from "@/lib/cache/types";
import {
  ThroughputChart,
  type ThroughputSample,
} from "@/components/throughput-chart";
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
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";

const firstVal = (v: number | readonly number[]) =>
  Array.isArray(v) ? v[0] : (v as number);

const QUICK_KEYS = ["A", "B", "C", "D", "E", "F", "G", "H"];
const SAMPLE_WORKLOAD = ["A", "B", "C", "A", "D", "E", "A", "B", "F", "A"];

interface CachePlaygroundProps {
  algorithm: CacheAlgorithmId;
  pros: string[];
  cons: string[];
}

export function CachePlayground({ algorithm, pros, cons }: CachePlaygroundProps) {
  const meta = CACHE_ALGORITHMS.find((c) => c.id === algorithm)!;
  const [snap, setSnap] = React.useState<CacheSnapshot | null>(null);
  const [keyInput, setKeyInput] = React.useState("A");
  const [logs, setLogs] = React.useState<CacheAccessResult[]>([]);
  const [samples, setSamples] = React.useState<ThroughputSample[]>(() =>
    Array.from({ length: 24 }, () => ({ ok: 0, blocked: 0 }))
  );

  const fetchSnap = React.useCallback(async () => {
    try {
      const res = await fetch(`/api/cache/${algorithm}?key=playground`, {
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        setSnap(data.snapshot);
      }
    } catch {
      // Ignore transient/aborted poll errors
    }
  }, [algorithm]);

  React.useEffect(() => {
    const initial = setTimeout(fetchSnap, 0);
    return () => clearTimeout(initial);
  }, [fetchSnap]);

  const accessKeys = async (keys: string[]) => {
    const res = await fetch(`/api/cache/${algorithm}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: "playground", keys }),
    });
    if (!res.ok) return;
    const data = await res.json();
    setSnap(data.snapshot);
    const results: CacheAccessResult[] = data.results ?? [data.result];
    const hits = results.filter((r) => r.hit).length;
    const misses = results.length - hits;
    setSamples((prev) => [...prev.slice(1), { ok: hits, blocked: misses }]);
    setLogs((prev) => [...results.reverse(), ...prev].slice(0, 40));
  };

  const patchCache = async (payload: Record<string, unknown>) => {
    const res = await fetch(`/api/cache/${algorithm}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: "playground", ...payload }),
    });
    if (res.ok) {
      const data = await res.json();
      setSnap(data.snapshot);
    }
  };

  const capacity = snap?.capacity ?? 5;
  const slots = snap?.slots ?? [];

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight">
              {meta.name}
            </h1>
            <Badge variant="secondary" className="font-mono">
              {meta.timeComplexity}
            </Badge>
            <Badge variant="outline" className="font-mono">
              {meta.evictionRule}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground max-w-2xl">
            {meta.tagline}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0 md:justify-end">
          <Button
            onClick={() => accessKeys(SAMPLE_WORKLOAD)}
            className="gap-1.5"
          >
            <Play className="size-3.5" />
            Run Workload (10×)
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              patchCache({ reset: true });
              setLogs([]);
              setSamples(Array.from({ length: 24 }, () => ({ ok: 0, blocked: 0 })));
            }}
            className="gap-1.5"
          >
            <RotateCcw className="size-3.5" />
            Reset
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Cache Slots Visualizer */}
        <Card className="lg:col-span-7">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Live Cache Slots</CardTitle>
              <div className="flex items-center gap-3 font-mono text-xs">
                <span className="text-emerald-500">
                  {snap?.hits ?? 0} Hits
                </span>
                <span className="text-destructive">
                  {snap?.misses ?? 0} Misses
                </span>
                <Badge variant="secondary" className="font-mono">
                  {snap?.hitRate ?? 0}% Hit Rate
                </Badge>
              </div>
            </div>
            <CardDescription>
              Capacity: {slots.length} / {capacity} · Evictions:{" "}
              {snap?.evictions ?? 0}
              {algorithm === "arc" && ` · Adaptive p=${snap?.p ?? 0}`}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 min-h-28">
              <AnimatePresence mode="popLayout">
                {slots.map((slot, idx) => {
                  const isHand =
                    algorithm === "clock" && snap?.clockHand === idx;
                  return (
                    <motion.div
                      key={slot.key}
                      layout
                      initial={{ scale: 0.85, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.8, opacity: 0 }}
                      transition={{ type: "spring", stiffness: 360, damping: 24 }}
                      className={`relative rounded-xl border p-3 flex flex-col justify-between bg-muted/20 ${
                        isHand ? "border-amber-500 ring-1 ring-amber-500/40" : ""
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-lg font-bold">
                          {slot.key}
                        </span>
                        {slot.tier && (
                          <Badge variant="outline" className="text-[10px] font-mono h-4 px-1">
                            {slot.tier}
                          </Badge>
                        )}
                        {slot.refBit !== undefined && (
                          <Badge
                            variant={slot.refBit === 1 ? "secondary" : "outline"}
                            className="text-[10px] font-mono h-4 px-1"
                          >
                            r:{slot.refBit}
                          </Badge>
                        )}
                      </div>
                      <div className="text-[11px] font-mono text-muted-foreground mt-2 flex justify-between">
                        <span>hits: {slot.hits}</span>
                        {isHand && <span className="text-amber-400">◀ hand</span>}
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
              {slots.length === 0 && (
                <div className="col-span-full flex items-center justify-center text-xs text-muted-foreground border border-dashed rounded-xl h-28">
                  Cache is empty — click a key on the right or run the sample workload.
                </div>
              )}
            </div>

            {algorithm === "arc" && (
              <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                <div className="rounded-lg border p-2 bg-muted/20">
                  Ghost B1 (recency):{" "}
                  <span className="text-muted-foreground">
                    {snap?.ghostB1?.join(", ") || "empty"}
                  </span>
                </div>
                <div className="rounded-lg border p-2 bg-muted/20">
                  Ghost B2 (frequency):{" "}
                  <span className="text-muted-foreground">
                    {snap?.ghostB2?.join(", ") || "empty"}
                  </span>
                </div>
              </div>
            )}

            <ThroughputChart
              samples={samples}
              okLabel="Hit"
              blockedLabel="Miss"
              onClear={() =>
                setSamples(Array.from({ length: 24 }, () => ({ ok: 0, blocked: 0 })))
              }
            />
          </CardContent>
        </Card>

        {/* Controls */}
        <Card className="lg:col-span-5">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Access Keys & Capacity</CardTitle>
            <CardDescription>
              Click any key to trigger a cache GET/SET
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-2">
              <Label className="text-xs">Quick Keys</Label>
              <div className="grid grid-cols-4 gap-2">
                {QUICK_KEYS.map((k) => (
                  <Button
                    key={k}
                    variant="outline"
                    size="sm"
                    onClick={() => accessKeys([k])}
                    className="font-mono font-bold"
                  >
                    {k}
                  </Button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="custom-cache-key" className="text-xs">
                Custom Key
              </Label>
              <div className="flex gap-2">
                <Input
                  id="custom-cache-key"
                  value={keyInput}
                  onChange={(e) => setKeyInput(e.target.value)}
                  className="font-mono text-xs h-8"
                />
                <Button
                  size="sm"
                  onClick={() => {
                    if (keyInput.trim()) accessKeys([keyInput.trim()]);
                  }}
                  className="gap-1"
                >
                  <Send className="size-3" />
                  Access
                </Button>
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t">
              <div className="flex justify-between text-xs">
                <Label>Cache Capacity</Label>
                <span className="font-mono font-semibold">{capacity} slots</span>
              </div>
              <Slider
                min={2}
                max={10}
                step={1}
                value={[capacity]}
                onValueChange={(v) => patchCache({ capacity: firstVal(v) })}
              />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Bottom Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Access & Eviction Log</CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-52 pr-3">
              {logs.length === 0 ? (
                <div className="h-40 flex items-center justify-center text-xs text-muted-foreground">
                  No cache accesses yet.
                </div>
              ) : (
                <div className="space-y-1.5">
                  <AnimatePresence initial={false}>
                    {logs.map((entry, idx) => (
                      <motion.div
                        key={`${entry.key}-${idx}`}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="flex items-center justify-between rounded-md border px-3 py-1.5 text-xs font-mono bg-muted/20"
                      >
                        <div className="flex items-center gap-2.5">
                          <Badge
                            variant={entry.hit ? "secondary" : "destructive"}
                            className="h-5 px-1.5 text-[10px]"
                          >
                            {entry.hit ? "HIT" : "MISS"}
                          </Badge>
                          <span>{entry.reason}</span>
                        </div>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              )}
            </ScrollArea>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Engineering Trade-offs</CardTitle>
            <CardDescription>Used by: {meta.usedBy}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-xs">
            <div>
              <div className="font-semibold text-emerald-500 mb-1.5">
                Strengths
              </div>
              <ul className="space-y-1 text-muted-foreground list-disc pl-4">
                {pros.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </div>
            <div>
              <div className="font-semibold text-amber-500 mb-1.5">
                Limitations
              </div>
              <ul className="space-y-1 text-muted-foreground list-disc pl-4">
                {cons.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </div>
          </CardContent>
        </Card>
      </div>
    </motion.div>
  );
}
