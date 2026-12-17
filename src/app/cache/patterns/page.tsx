"use client";

import * as React from "react";
import { motion, AnimatePresence } from "motion/react";
import { BookOpen, Database, HardDrive, Pencil, RotateCcw } from "lucide-react";

import {
  CachePatternDiagram,
  type CachePatternId,
  type PatternAction,
} from "@/components/cache-pattern-diagram";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

type PatternId =
  | "cache-aside"
  | "read-through"
  | "write-through"
  | "write-behind"
  | "write-around";

const PATTERNS: Array<{
  id: PatternId;
  name: string;
  tagline: string;
  consistency: string;
  writeLatency: string;
}> = [
  {
    id: "cache-aside",
    name: "Cache-Aside (Lazy)",
    tagline: "App checks cache first; on miss, reads DB and populates cache.",
    consistency: "Eventual",
    writeLatency: "Fast (DB only)",
  },
  {
    id: "read-through",
    name: "Read-Through",
    tagline: "App asks cache; cache provider itself loads from DB on miss.",
    consistency: "Eventual",
    writeLatency: "Fast (DB only)",
  },
  {
    id: "write-through",
    name: "Write-Through",
    tagline: "Writes go synchronously to both Cache and DB before returning.",
    consistency: "Strong",
    writeLatency: "Slower (2 hops)",
  },
  {
    id: "write-behind",
    name: "Write-Behind (Write-Back)",
    tagline: "Writes update Cache immediately and flush asynchronously to DB.",
    consistency: "Eventual (risk on crash)",
    writeLatency: "Fastest (Cache only)",
  },
  {
    id: "write-around",
    name: "Write-Around",
    tagline: "Writes bypass cache directly to DB; cache loads lazily on read.",
    consistency: "Stale until TTL/purge",
    writeLatency: "Fast (DB only)",
  },
];

export default function CachePatternsPage() {
  const [pattern, setPattern] = React.useState<CachePatternId>("cache-aside");
  const [cacheVal, setCacheVal] = React.useState<string | null>(null);
  const [dbVal, setDbVal] = React.useState<string>("v1");
  const [dirtyQueue, setDirtyQueue] = React.useState<number>(0);
  const [steps, setSteps] = React.useState<string[]>([]);
  const [lastAction, setLastAction] = React.useState<PatternAction>("idle");
  const [pulseKey, setPulseKey] = React.useState(0);
  const versionRef = React.useRef(1);

  const meta = PATTERNS.find((p) => p.id === pattern)!;

  const simulateRead = () => {
    const log: string[] = [];
    if (pattern === "cache-aside") {
      if (cacheVal) {
        log.push(`1. App → Cache HIT (${cacheVal})`);
        setLastAction("read-hit");
      } else {
        log.push(`1. App → Cache MISS`);
        log.push(`2. App → DB read (${dbVal})`);
        log.push(`3. App → Cache SET (${dbVal})`);
        setCacheVal(dbVal);
        setLastAction("read-miss");
      }
    } else if (pattern === "read-through") {
      if (cacheVal) {
        log.push(`1. App → Cache HIT (${cacheVal})`);
        setLastAction("read-hit");
      } else {
        log.push(`1. App → Cache MISS`);
        log.push(`2. Cache Provider → DB read (${dbVal}) & auto-populate`);
        setCacheVal(dbVal);
        setLastAction("read-miss");
      }
    } else {
      if (cacheVal) {
        log.push(
          `1. App → Cache HIT (${cacheVal})${
            cacheVal !== dbVal ? " [STALE vs DB!]" : ""
          }`
        );
        setLastAction("read-hit");
      } else {
        log.push(`1. App → Cache MISS → loaded ${dbVal} from DB`);
        setCacheVal(dbVal);
        setLastAction("read-miss");
      }
    }
    setPulseKey((k) => k + 1);
    setSteps(log);
  };

  const simulateWrite = () => {
    versionRef.current += 1;
    const next = `v${versionRef.current}`;
    const log: string[] = [];

    if (pattern === "cache-aside") {
      setDbVal(next);
      setCacheVal(null);
      log.push(`1. App → DB write (${next})`);
      log.push(`2. App → Cache DEL (invalidate)`);
    } else if (pattern === "read-through" || pattern === "write-around") {
      setDbVal(next);
      log.push(`1. App → DB write (${next}) bypassing cache`);
      log.push(`2. Cache still holds ${cacheVal ?? "empty"} until read/TTL`);
    } else if (pattern === "write-through") {
      setCacheVal(next);
      setDbVal(next);
      log.push(`1. App → Cache write (${next})`);
      log.push(`2. Cache → DB synchronous write (${next})`);
    } else if (pattern === "write-behind") {
      setCacheVal(next);
      setDirtyQueue((q) => q + 1);
      log.push(`1. App → Cache write (${next}) — returned immediately!`);
      log.push(`2. Queued async DB flush (DB still at ${dbVal})`);
    }
    setLastAction("write");
    setPulseKey((k) => k + 1);
    setSteps(log);
  };

  const flushBehind = React.useCallback(() => {
    setDbVal(cacheVal ?? dbVal);
    setDirtyQueue(0);
    setLastAction("flush");
    setPulseKey((k) => k + 1);
    setSteps((prev) => [
      ...prev,
      `Async worker flushed ${cacheVal ?? dbVal} → Database`,
    ]);
  }, [cacheVal, dbVal]);

  React.useEffect(() => {
    if (pattern !== "write-behind" || dirtyQueue === 0) return;
    const timer = setTimeout(() => {
      flushBehind();
    }, 2500);
    return () => clearTimeout(timer);
  }, [pattern, dirtyQueue, flushBehind]);

  const resetAll = () => {
    versionRef.current = 1;
    setCacheVal(null);
    setDbVal("v1");
    setDirtyQueue(0);
    setLastAction("idle");
    setSteps([]);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div className="space-y-1.5">
          <Badge variant="outline" className="font-mono text-xs">
            Read & Write Strategies
          </Badge>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">
            Cache Patterns
          </h1>
          <p className="text-sm text-muted-foreground max-w-2xl">
            Step through how Reads and Writes interact with your Cache and
            Database under each caching pattern.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button onClick={simulateRead} className="gap-1.5">
            <BookOpen className="size-3.5" />
            Read Key
          </Button>
          <Button
            variant="secondary"
            onClick={simulateWrite}
            className="gap-1.5"
          >
            <Pencil className="size-3.5" />
            Write New Value
          </Button>
          <Button variant="outline" onClick={resetAll} className="gap-1.5">
            <RotateCcw className="size-3.5" />
            Reset
          </Button>
        </div>
      </div>

      {/* Pattern Selector */}
      <div className="flex flex-wrap gap-2">
        {PATTERNS.map((p) => (
          <Button
            key={p.id}
            size="sm"
            variant={pattern === p.id ? "default" : "outline"}
            onClick={() => {
              setPattern(p.id);
              resetAll();
            }}
          >
            {p.name}
          </Button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">{meta.name}</CardTitle>
              <div className="flex gap-2">
                <Badge variant="secondary" className="font-mono text-[10px]">
                  {meta.consistency}
                </Badge>
                <Badge variant="outline" className="font-mono text-[10px]">
                  {meta.writeLatency}
                </Badge>
              </div>
            </div>
            <CardDescription>{meta.tagline}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <CachePatternDiagram
              pattern={pattern}
              action={lastAction}
              pulseKey={pulseKey}
              cacheVal={cacheVal}
              dbVal={dbVal}
              dirtyQueue={dirtyQueue}
            />
            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-xl border p-4 bg-muted/20 space-y-1">
                <div className="text-xs text-muted-foreground flex items-center gap-1.5">
                  <HardDrive className="size-3.5" /> Cache State
                </div>
                <div className="text-2xl font-mono font-bold">
                  {cacheVal ?? "EMPTY"}
                </div>
                {dirtyQueue > 0 && (
                  <Button size="xs" variant="secondary" onClick={flushBehind}>
                    Flush {dirtyQueue} dirty write(s) to DB
                  </Button>
                )}
              </div>

              <div className="rounded-xl border p-4 bg-muted/20 space-y-1">
                <div className="text-xs text-muted-foreground flex items-center gap-1.5">
                  <Database className="size-3.5" /> Database State
                </div>
                <div className="text-2xl font-mono font-bold text-emerald-500">
                  {dbVal}
                </div>
                {cacheVal && cacheVal !== dbVal && (
                  <Badge variant="destructive" className="text-[10px] font-mono">
                    Out of sync!
                  </Badge>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="text-base">Execution Steps</CardTitle>
          </CardHeader>
          <CardContent>
            {steps.length === 0 ? (
              <div className="text-xs text-muted-foreground py-8 text-center">
                Click <strong>Read Key</strong> or <strong>Write New Value</strong>.
              </div>
            ) : (
              <div className="space-y-2">
                <AnimatePresence mode="popLayout">
                  {steps.map((s, i) => (
                    <motion.div
                      key={`${s}-${i}`}
                      initial={{ opacity: 0, x: -6 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="rounded-md border px-3 py-2 text-xs font-mono bg-muted/20"
                    >
                      {s}
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </motion.div>
  );
}
