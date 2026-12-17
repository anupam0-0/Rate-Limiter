"use client";

import * as React from "react";
import { motion } from "motion/react";
import { Clock, Pencil, RotateCcw, Tag } from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

type InvalidationStrategy = "ttl" | "purge" | "write-through" | "surrogate-tag";

interface CachedEntry {
  key: string;
  tag: string;
  value: string | null;
  expiresAt: number;
}

export default function CacheInvalidationPage() {
  const [strategy, setStrategy] = React.useState<InvalidationStrategy>("ttl");
  const [dbVersion, setDbVersion] = React.useState(1);
  const [now, setNow] = React.useState(0);
  const [entries, setEntries] = React.useState<CachedEntry[]>([
    { key: "api:product:42", tag: "product:42", value: "v1", expiresAt: 0 },
    { key: "html:product:42", tag: "product:42", value: "v1", expiresAt: 0 },
    { key: "rec:product:42", tag: "product:42", value: "v1", expiresAt: 0 },
  ]);

  React.useEffect(() => {
    const t = setInterval(() => {
      const curr = Date.now();
      setNow(curr);
      setEntries((prev) =>
        prev.map((e) =>
          e.expiresAt > 0 && curr >= e.expiresAt
            ? { ...e, value: null, expiresAt: 0 }
            : e
        )
      );
    }, 200);
    return () => clearInterval(t);
  }, []);

  const populateAll = () => {
    const curr = Date.now();
    const val = `v${dbVersion}`;
    setNow(curr);
    setEntries((prev) =>
      prev.map((e) => ({
        ...e,
        value: val,
        expiresAt: strategy === "ttl" ? curr + 6000 : 0,
      }))
    );
  };

  const updateDatabase = () => {
    const nextVer = dbVersion + 1;
    setDbVersion(nextVer);
    const nextVal = `v${nextVer}`;
    const curr = Date.now();

    if (strategy === "ttl") {
      // Cache stays stale until TTL expires
      return;
    }
    if (strategy === "purge") {
      setEntries((prev) =>
        prev.map((e, i) => (i === 0 ? { ...e, value: null, expiresAt: 0 } : e))
      );
    } else if (strategy === "write-through") {
      setEntries((prev) =>
        prev.map((e, i) =>
          i === 0 ? { ...e, value: nextVal, expiresAt: 0 } : e
        )
      );
    } else if (strategy === "surrogate-tag") {
      // Purges all keys sharing tag "product:42"
      setEntries((prev) =>
        prev.map((e) =>
          e.tag === "product:42" ? { ...e, value: null, expiresAt: 0 } : e
        )
      );
    }
    setNow(curr);
  };

  const reset = () => {
    setDbVersion(1);
    setEntries([
      { key: "api:product:42", tag: "product:42", value: "v1", expiresAt: 0 },
      { key: "html:product:42", tag: "product:42", value: "v1", expiresAt: 0 },
      { key: "rec:product:42", tag: "product:42", value: "v1", expiresAt: 0 },
    ]);
  };

  const dbStr = `v${dbVersion}`;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div className="space-y-1.5">
          <Badge variant="outline" className="font-mono text-xs">
            Freshness & Stale Data Control
          </Badge>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">
            Cache Invalidation
          </h1>
          <p className="text-sm text-muted-foreground max-w-2xl">
            Compare how <strong>TTL Expiry</strong>, <strong>Active Purge</strong>,{" "}
            <strong>Write-Through Update</strong>, and{" "}
            <strong>Surrogate Tag Invalidation</strong> keep multiple cached
            representations in sync with the database.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button onClick={updateDatabase} className="gap-1.5">
            <Pencil className="size-3.5" />
            Update DB (→ v{dbVersion + 1})
          </Button>
          <Button variant="secondary" onClick={populateAll} className="gap-1.5">
            <Clock className="size-3.5" />
            Warm Cache
          </Button>
          <Button variant="outline" onClick={reset} className="gap-1.5">
            <RotateCcw className="size-3.5" />
            Reset
          </Button>
        </div>
      </div>

      {/* Strategy Tabs */}
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant={strategy === "ttl" ? "default" : "outline"}
          onClick={() => setStrategy("ttl")}
        >
          1. TTL Expiry
        </Button>
        <Button
          size="sm"
          variant={strategy === "purge" ? "default" : "outline"}
          onClick={() => setStrategy("purge")}
        >
          2. Active Purge (Single Key)
        </Button>
        <Button
          size="sm"
          variant={strategy === "write-through" ? "default" : "outline"}
          onClick={() => setStrategy("write-through")}
        >
          3. Write-Through Update
        </Button>
        <Button
          size="sm"
          variant={strategy === "surrogate-tag" ? "default" : "outline"}
          onClick={() => setStrategy("surrogate-tag")}
        >
          4. Surrogate-Key / Tag Purge
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">
              Database Version:{" "}
              <span className="font-mono text-emerald-500">{dbStr}</span>
            </CardTitle>
            <Badge variant="outline" className="font-mono text-xs">
              Tag: product:42
            </Badge>
          </div>
          <CardDescription>
            Click <strong>Update DB</strong> to see which cached keys become
            stale vs. purged/updated
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-3">
          {entries.map((entry) => {
            const stale = entry.value !== null && entry.value !== dbStr;
            const ttlLeft =
              entry.expiresAt > 0 ? Math.max(0, entry.expiresAt - now) : 0;

            return (
              <div
                key={entry.key}
                className={`rounded-xl border p-4 space-y-2 ${
                  stale
                    ? "border-amber-500 bg-amber-500/10"
                    : entry.value === null
                    ? "border-dashed bg-muted/10"
                    : "border-emerald-500/40 bg-emerald-500/5"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold">
                    {entry.key}
                  </span>
                  <Badge
                    variant={
                      stale
                        ? "destructive"
                        : entry.value === null
                        ? "outline"
                        : "secondary"
                    }
                    className="text-[10px] font-mono"
                  >
                    {stale ? "STALE" : entry.value === null ? "PURGED" : "FRESH"}
                  </Badge>
                </div>

                <div className="text-2xl font-mono font-bold">
                  {entry.value ?? "MISS"}
                </div>

                <div className="flex items-center justify-between text-[11px] font-mono text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Tag className="size-3" /> {entry.tag}
                  </span>
                  {ttlLeft > 0 && <span>{(ttlLeft / 1000).toFixed(1)}s</span>}
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </motion.div>
  );
}
