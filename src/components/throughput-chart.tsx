"use client";

import * as React from "react";
import { motion } from "motion/react";
import { RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";

export interface ThroughputSample {
  ok: number;
  blocked: number;
}

interface ThroughputChartProps {
  samples: ThroughputSample[];
  okLabel?: string;
  blockedLabel?: string;
  onClear?: () => void;
}

export function ThroughputChart({
  samples,
  okLabel = "200 OK",
  blockedLabel = "429 / 503",
  onClear,
}: ThroughputChartProps) {
  const maxVal = Math.max(
    1,
    ...samples.map((s) => s.ok + s.blocked)
  );

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-[11px] font-mono text-muted-foreground">
        <span>Live Request Timeline (last {samples.length} ticks)</span>
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1">
            <span className="size-2 rounded-xs bg-emerald-500 inline-block" />
            {okLabel}
          </span>
          <span className="flex items-center gap-1">
            <span className="size-2 rounded-xs bg-destructive inline-block" />
            {blockedLabel}
          </span>
          {onClear && (
            <Button
              type="button"
              variant="ghost"
              size="xs"
              onClick={onClear}
              className="h-5 px-1.5 text-[10px] gap-1 text-muted-foreground hover:text-foreground"
              title="Clear timeline"
            >
              <RotateCcw className="size-2.5" />
              Clear
            </Button>
          )}
        </div>
      </div>

      <div className="h-20 w-full rounded-lg border bg-muted/20 px-2 py-2 flex items-end gap-1">
        {samples.map((s, idx) => {
          const okPct = (s.ok / maxVal) * 100;
          const blockedPct = (s.blocked / maxVal) * 100;
          return (
            <div
              key={idx}
              className="flex-1 h-full flex flex-col justify-end gap-0.5 min-w-0"
              title={`${s.ok} ok, ${s.blocked} blocked`}
            >
              {s.blocked > 0 && (
                <motion.div
                  initial={{ height: 0 }}
                  animate={{ height: `${Math.max(8, blockedPct)}%` }}
                  transition={{ type: "spring", stiffness: 260, damping: 24 }}
                  className="w-full rounded-t-xs bg-destructive/85"
                />
              )}
              {s.ok > 0 && (
                <motion.div
                  initial={{ height: 0 }}
                  animate={{ height: `${Math.max(8, okPct)}%` }}
                  transition={{ type: "spring", stiffness: 260, damping: 24 }}
                  className="w-full rounded-xs bg-emerald-500/85"
                />
              )}
              {s.ok === 0 && s.blocked === 0 && (
                <div className="w-full h-[2px] rounded-full bg-border/60" />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
