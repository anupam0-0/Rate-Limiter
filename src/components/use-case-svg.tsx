"use client";

import * as React from "react";
import { motion } from "motion/react";

export type DiagramVariant =
  | "bucket"
  | "timeline"
  | "ring"
  | "fsm"
  | "fanout"
  | "coalesce"
  | "cache-arc";

interface UseCaseSvgProps {
  nodes: [string, string, string];
  edges: [string, string];
  accent?: "emerald" | "sky" | "amber" | "violet";
  variant: DiagramVariant;
  metric?: string;
  idSuffix: string;
}

const ACCENT_HEX = {
  emerald: "#10b981",
  sky: "#38bdf8",
  amber: "#f59e0b",
  violet: "#a78bfa",
};

export function UseCaseSvg({
  nodes,
  edges,
  accent = "emerald",
  variant,
  metric,
  idSuffix,
}: UseCaseSvgProps) {
  const color = ACCENT_HEX[accent];
  const markerId = `uc-arrow-${idSuffix}`;

  return (
    <div className="w-full rounded-lg border bg-background/60 p-2">
      <svg
        viewBox="0 0 360 100"
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label={`${nodes[0]} ${nodes[1]} ${nodes[2]}`}
      >
        <defs>
          <marker
            id={markerId}
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="5"
            markerHeight="5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill={color} />
          </marker>
        </defs>

        {variant === "bucket" && (
          <>
            <text x="48" y="34" textAnchor="middle" className="fill-foreground text-[9px] font-mono font-semibold">
              {nodes[0]}
            </text>
            <line x1="88" y1="31" x2="146" y2="31" stroke={color} strokeWidth="1.6" markerEnd={`url(#${markerId})`} />
            <text x="117" y="24" textAnchor="middle" className="fill-muted-foreground text-[7.5px] font-mono">
              {edges[0]}
            </text>
            {/* Bucket shape */}
            <path d="M 152 16 L 152 68 Q 152 74 158 74 L 202 74 Q 208 74 208 68 L 208 16" fill="none" stroke={color} strokeWidth="2" />
            <rect x="155" y="42" width="50" height="29" rx="3" fill={color} fillOpacity="0.25" />
            {[0, 1, 2].map((i) => (
              <rect key={i} x={160 + i * 14} y="50" width="10" height="14" rx="2" fill={color} />
            ))}
            <text x="180" y="11" textAnchor="middle" className="fill-foreground text-[8.5px] font-mono font-bold">
              {nodes[1]}
            </text>
            <line x1="212" y1="48" x2="266" y2="48" stroke={color} strokeWidth="1.6" markerEnd={`url(#${markerId})`} />
            <text x="239" y="40" textAnchor="middle" className="fill-muted-foreground text-[7.5px] font-mono">
              {edges[1]}
            </text>
            <rect x="270" y="30" width="84" height="36" rx="7" fill="var(--card)" stroke="var(--border)" />
            <text x="312" y="51" textAnchor="middle" className="fill-foreground text-[9px] font-mono font-semibold">
              {nodes[2]}
            </text>
          </>
        )}

        {variant === "timeline" && (
          <>
            <text x="180" y="14" textAnchor="middle" className="fill-foreground text-[9px] font-mono font-bold">
              {nodes[0]} → {nodes[1]} → {nodes[2]}
            </text>
            <rect x="20" y="26" width="320" height="36" rx="8" fill="var(--card)" stroke={color} strokeOpacity="0.5" />
            <line x1="34" y1="44" x2="326" y2="44" stroke="var(--border)" strokeWidth="1.2" />
            {[54, 96, 128, 174, 212, 248, 294].map((cx, i) => (
              <motion.circle
                key={cx}
                cx={cx}
                cy="44"
                r={i % 3 === 0 ? 5 : 3.5}
                fill={i === 6 ? "#ef4444" : color}
                animate={{ opacity: [0.5, 1, 0.5] }}
                transition={{ duration: 1.6, delay: i * 0.15, repeat: Infinity }}
              />
            ))}
            <text x="40" y="74" className="fill-muted-foreground text-[7.5px] font-mono">
              {edges[0]}
            </text>
            <text x="320" y="74" textAnchor="end" className="fill-muted-foreground text-[7.5px] font-mono">
              {edges[1]}
            </text>
          </>
        )}

        {variant === "ring" && (
          <>
            <circle cx="180" cy="46" r="32" fill="none" stroke={color} strokeOpacity="0.35" strokeWidth="2" />
            {[0, 72, 144, 216, 288].map((deg, i) => {
              const rad = ((deg - 90) * Math.PI) / 180;
              const cx = 180 + 32 * Math.cos(rad);
              const cy = 46 + 32 * Math.sin(rad);
              return (
                <circle
                  key={deg}
                  cx={cx}
                  cy={cy}
                  r={i === 0 ? 5.5 : 4}
                  fill={i === 0 ? color : "var(--card)"}
                  stroke={color}
                  strokeWidth="1.5"
                />
              );
            })}
            <text x="180" y="49" textAnchor="middle" className="fill-foreground text-[8.5px] font-mono font-bold">
              {nodes[1]}
            </text>
            <rect x="8" y="28" width="90" height="34" rx="7" fill="var(--card)" stroke="var(--border)" />
            <text x="53" y="49" textAnchor="middle" className="fill-foreground text-[9px] font-mono font-semibold">
              {nodes[0]}
            </text>
            <line x1="98" y1="45" x2="142" y2="45" stroke={color} strokeWidth="1.5" markerEnd={`url(#${markerId})`} />
            <rect x="262" y="28" width="90" height="34" rx="7" fill="var(--card)" stroke="var(--border)" />
            <text x="307" y="49" textAnchor="middle" className="fill-foreground text-[9px] font-mono font-semibold">
              {nodes[2]}
            </text>
            <line x1="216" y1="45" x2="258" y2="45" stroke={color} strokeWidth="1.5" markerEnd={`url(#${markerId})`} />
          </>
        )}

        {variant === "fsm" && (
          <>
            {[
              { x: 14, label: "CLOSED", sub: nodes[0], stroke: "#10b981" },
              { x: 136, label: "OPEN", sub: nodes[1], stroke: "#ef4444" },
              { x: 258, label: "HALF-OPEN", sub: nodes[2], stroke: "#f59e0b" },
            ].map((s) => (
              <g key={s.label} transform={`translate(${s.x}, 20)`}>
                <rect width="88" height="46" rx="9" fill="var(--card)" stroke={s.stroke} strokeWidth="1.6" />
                <text x="44" y="19" textAnchor="middle" className="fill-foreground text-[8.5px] font-mono font-bold">
                  {s.label}
                </text>
                <text x="44" y="34" textAnchor="middle" className="fill-muted-foreground text-[7.5px] font-mono">
                  {s.sub}
                </text>
              </g>
            ))}
            <line x1="102" y1="43" x2="132" y2="43" stroke={color} strokeWidth="1.5" markerEnd={`url(#${markerId})`} />
            <line x1="224" y1="43" x2="254" y2="43" stroke={color} strokeWidth="1.5" markerEnd={`url(#${markerId})`} />
            <path d="M 302 20 Q 180 2 58 20" fill="none" stroke="#10b981" strokeWidth="1.3" strokeDasharray="3 2" markerEnd={`url(#${markerId})`} />
          </>
        )}

        {variant === "fanout" && (
          <>
            <rect x="8" y="30" width="84" height="34" rx="7" fill="var(--card)" stroke="var(--border)" />
            <text x="50" y="50" textAnchor="middle" className="fill-foreground text-[9px] font-mono font-semibold">
              {nodes[0]}
            </text>
            <line x1="92" y1="47" x2="128" y2="47" stroke={color} strokeWidth="1.6" markerEnd={`url(#${markerId})`} />
            <rect x="132" y="26" width="86" height="42" rx="8" fill="var(--card)" stroke={color} strokeWidth="1.8" />
            <text x="175" y="50" textAnchor="middle" className="fill-foreground text-[9px] font-mono font-bold">
              {nodes[1]}
            </text>
            {[12, 42, 72].map((y, i) => (
              <g key={y}>
                <line x1="218" y1="47" x2="262" y2={y + 10} stroke={color} strokeOpacity={i === 1 ? 0.5 : 1} strokeWidth="1.4" markerEnd={`url(#${markerId})`} />
                <rect x="266" y={y} width="86" height="20" rx="5" fill="var(--card)" stroke="var(--border)" />
                <text x="309" y={y + 13} textAnchor="middle" className="fill-foreground text-[8px] font-mono">
                  {nodes[2]} #{i + 1}
                </text>
              </g>
            ))}
          </>
        )}

        {variant === "coalesce" && (
          <>
            {[12, 32, 52, 72].map((y, i) => (
              <g key={y}>
                <rect x="10" y={y} width="72" height="14" rx="4" fill="var(--card)" stroke="var(--border)" />
                <text x="46" y={y + 10} textAnchor="middle" className="fill-muted-foreground text-[7.5px] font-mono">
                  Req #{i + 1}
                </text>
                <line x1="82" y1={y + 7} x2="136" y2="48" stroke={color} strokeOpacity="0.65" strokeWidth="1.2" />
              </g>
            ))}
            <rect x="138" y="28" width="88" height="40" rx="8" fill="var(--card)" stroke={color} strokeWidth="1.8" />
            <text x="182" y="51" textAnchor="middle" className="fill-foreground text-[9px] font-mono font-bold">
              {nodes[1]}
            </text>
            <line x1="226" y1="48" x2="266" y2="48" stroke={color} strokeWidth="1.8" markerEnd={`url(#${markerId})`} />
            <rect x="270" y="30" width="84" height="36" rx="7" fill="var(--card)" stroke="var(--border)" />
            <text x="312" y="51" textAnchor="middle" className="fill-foreground text-[9px] font-mono font-semibold">
              {nodes[2]}
            </text>
          </>
        )}

        {variant === "cache-arc" && (
          <>
            <rect x="6" y="34" width="86" height="36" rx="7" fill="var(--card)" stroke="var(--border)" />
            <text x="49" y="55" textAnchor="middle" className="fill-foreground text-[9px] font-mono font-semibold">
              {nodes[0]}
            </text>
            <line x1="92" y1="52" x2="132" y2="52" stroke={color} strokeWidth="1.6" markerEnd={`url(#${markerId})`} />
            <rect x="136" y="30" width="88" height="44" rx="8" fill="var(--card)" stroke={color} strokeWidth="1.8" />
            <text x="180" y="55" textAnchor="middle" className="fill-foreground text-[9px] font-mono font-bold">
              {nodes[1]}
            </text>
            <line x1="224" y1="52" x2="264" y2="52" stroke={color} strokeOpacity="0.65" strokeDasharray="3 2" strokeWidth="1.5" markerEnd={`url(#${markerId})`} />
            <rect x="268" y="34" width="86" height="36" rx="7" fill="var(--card)" stroke="var(--border)" />
            <text x="311" y="55" textAnchor="middle" className="fill-foreground text-[9px] font-mono font-semibold">
              {nodes[2]}
            </text>
            <path d="M 180 30 Q 114 4 49 34" fill="none" stroke={color} strokeWidth="1.4" strokeDasharray="3 2" markerEnd={`url(#${markerId})`} />
            <text x="114" y="13" textAnchor="middle" className="fill-muted-foreground text-[7.5px] font-mono">
              {edges[0]}
            </text>
          </>
        )}

        {metric && (
          <g transform="translate(126, 84)">
            <rect width="108" height="14" rx="7" fill="var(--muted)" />
            <text x="54" y="10" textAnchor="middle" className="fill-foreground text-[7.5px] font-mono font-semibold">
              {metric}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}
