"use client";

import * as React from "react";
import { motion } from "motion/react";
import { Power, RotateCcw, Search } from "lucide-react";

import type {
  KeyPlacement,
  RingNode,
  VirtualPoint,
} from "@/lib/resilience/consistent-hash";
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

const firstVal = (v: number | readonly number[]) =>
  Array.isArray(v) ? v[0] : (v as number);

function polar(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

export default function ConsistentHashPage() {
  const [nodes, setNodes] = React.useState<RingNode[]>([]);
  const [vnodesPerNode, setVnodesPerNode] = React.useState(4);
  const [ring, setRing] = React.useState<VirtualPoint[]>([]);
  const [placements, setPlacements] = React.useState<KeyPlacement[]>([]);
  const [customKey, setCustomKey] = React.useState("user:101");

  const fetchRing = React.useCallback(async (key?: string) => {
    const q = key ? `?key=${encodeURIComponent(key)}` : "";
    const res = await fetch(`/api/resilience/consistent-hash${q}`, {
      cache: "no-store",
    });
    if (!res.ok) return;
    const data = await res.json();
    setNodes(data.nodes ?? []);
    setVnodesPerNode(data.vnodesPerNode ?? 4);
    setRing(data.ring ?? []);
    setPlacements(data.placements ?? []);
  }, []);

  React.useEffect(() => {
    const initial = setTimeout(() => fetchRing(customKey), 0);
    return () => clearTimeout(initial);
  }, [fetchRing, customKey]);

  const patchRing = async (payload: Record<string, unknown>) => {
    const res = await fetch("/api/resilience/consistent-hash", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...payload, key: customKey }),
    });
    if (res.ok) {
      const data = await res.json();
      setNodes(data.nodes ?? []);
      setVnodesPerNode(data.vnodesPerNode ?? 4);
      setRing(data.ring ?? []);
      setPlacements(data.placements ?? []);
    }
  };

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
              Consistent Hashing Ring
            </h1>
            <Badge variant="secondary" className="font-mono">
              O(log V) lookup
            </Badge>
            <Badge variant="outline" className="font-mono">
              ~1/N key remap
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground max-w-2xl">
            Maps both virtual server nodes and keys onto a 360° hash ring.
            Toggle a node on/off to see only neighboring keys move instead of
            reshuffling the entire cluster.
          </p>
        </div>

        <Button
          variant="outline"
          onClick={() => patchRing({ reset: true })}
          className="gap-1.5"
        >
          <RotateCcw className="size-3.5" />
          Reset Ring
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Ring SVG */}
        <Card className="lg:col-span-7">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Hash Ring Topology</CardTitle>
            <CardDescription>
              {ring.length} virtual nodes · {placements.length} tracked keys
            </CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center py-4">
            <svg viewBox="0 0 320 320" className="w-full max-w-[320px] overflow-visible">
              <circle
                cx={160}
                cy={160}
                r={115}
                fill="none"
                stroke="currentColor"
                strokeOpacity={0.18}
                strokeWidth={2}
              />

              {/* Virtual Nodes */}
              {ring.map((pt) => {
                const pos = polar(160, 160, 115, pt.angle);
                return (
                  <g key={`${pt.nodeId}-${pt.vnodeIndex}`}>
                    <circle
                      cx={pos.x}
                      cy={pos.y}
                      r={6.5}
                      fill={pt.color}
                      stroke="var(--background)"
                      strokeWidth={2}
                    />
                  </g>
                );
              })}

              {/* Key Placements */}
              {placements.map((k) => {
                const pos = polar(160, 160, 88, k.angle);
                const isCustom = k.key === customKey;
                return (
                  <g key={k.key}>
                    <circle
                      cx={pos.x}
                      cy={pos.y}
                      r={isCustom ? 5.5 : 3.5}
                      fill={k.color}
                      opacity={isCustom ? 1 : 0.75}
                    />
                    {isCustom && (
                      <text
                        x={pos.x}
                        y={pos.y - 10}
                        textAnchor="middle"
                        className="fill-foreground text-[10px] font-mono font-bold"
                      >
                        {k.key}
                      </text>
                    )}
                  </g>
                );
              })}

              <text
                x={160}
                y={156}
                textAnchor="middle"
                className="fill-muted-foreground text-[11px] font-mono"
              >
                0..2³²-1
              </text>
              <text
                x={160}
                y={172}
                textAnchor="middle"
                className="fill-foreground text-xs font-mono font-semibold"
              >
                {ring.length} vnodes
              </text>
            </svg>
          </CardContent>
        </Card>

        {/* Controls */}
        <Card className="lg:col-span-5">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Cluster & Key Lookup</CardTitle>
            <CardDescription>
              Toggle nodes or adjust virtual nodes per server
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="lookup-key" className="text-xs">
                Test Key Lookup
              </Label>
              <div className="flex gap-2">
                <Input
                  id="lookup-key"
                  value={customKey}
                  onChange={(e) => setCustomKey(e.target.value)}
                  className="font-mono text-xs h-8"
                />
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => fetchRing(customKey)}
                >
                  <Search className="size-3.5" />
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <Label>Virtual Nodes per Server</Label>
                <span className="font-mono font-semibold">{vnodesPerNode}</span>
              </div>
              <Slider
                min={1}
                max={12}
                step={1}
                value={[vnodesPerNode]}
                onValueChange={(v) => patchRing({ vnodes: firstVal(v) })}
              />
            </div>

            <div className="space-y-2 pt-2 border-t">
              <div className="text-xs font-medium text-muted-foreground">
                Cluster Nodes
              </div>
              <div className="grid grid-cols-2 gap-2">
                {nodes.map((node) => (
                  <Button
                    key={node.id}
                    variant={node.active ? "outline" : "secondary"}
                    size="sm"
                    onClick={() => patchRing({ toggleNode: node.id })}
                    className="justify-between font-mono text-xs"
                  >
                    <span className="flex items-center gap-1.5">
                      <span
                        className="size-2.5 rounded-full"
                        style={{ backgroundColor: node.color }}
                      />
                      {node.name}
                    </span>
                    <Power
                      className={`size-3 ${
                        node.active ? "text-emerald-500" : "text-muted-foreground"
                      }`}
                    />
                  </Button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Key Table */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Key Ownership Table</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {placements.map((p) => (
              <div
                key={p.key}
                className="flex items-center justify-between rounded-lg border px-3 py-2 text-xs font-mono bg-muted/20"
              >
                <span className="truncate font-semibold">{p.key}</span>
                <Badge
                  variant="outline"
                  className="text-[10px]"
                  style={{ borderColor: p.color, color: p.color }}
                >
                  {p.nodeName}
                </Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
