"use client";

import * as React from "react";
import { motion } from "motion/react";

interface UseCaseSvgProps {
  nodes: [string, string, string];
  edges: [string, string];
  accent?: "emerald" | "sky" | "amber" | "violet";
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
  idSuffix,
}: UseCaseSvgProps) {
  const color = ACCENT_HEX[accent];
  const markerId = `uc-arrow-${idSuffix}`;

  return (
    <div className="w-full rounded-lg border bg-background/60 p-2">
      <svg
        viewBox="0 0 360 86"
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label={`${nodes[0]} to ${nodes[1]} to ${nodes[2]}`}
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

        {/* Node 1 */}
        <g transform="translate(4, 24)">
          <rect
            width="86"
            height="38"
            rx="7"
            fill="var(--card)"
            stroke="var(--border)"
            strokeWidth="1.2"
          />
          <text
            x="43"
            y="23"
            textAnchor="middle"
            className="fill-foreground text-[9.5px] font-mono font-semibold"
          >
            {nodes[0]}
          </text>
        </g>

        {/* Edge 1 */}
        <line
          x1="90"
          y1="43"
          x2="132"
          y2="43"
          stroke={color}
          strokeWidth="1.6"
          markerEnd={`url(#${markerId})`}
        />
        <text
          x="111"
          y="35"
          textAnchor="middle"
          className="fill-muted-foreground text-[8px] font-mono"
        >
          {edges[0]}
        </text>

        {/* Node 2 (Highlighted Pattern) */}
        <g transform="translate(136, 20)">
          <rect
            width="88"
            height="46"
            rx="8"
            fill="var(--card)"
            stroke={color}
            strokeWidth="1.8"
          />
          <text
            x="44"
            y="27"
            textAnchor="middle"
            className="fill-foreground text-[9.5px] font-mono font-bold"
          >
            {nodes[1]}
          </text>
        </g>

        {/* Edge 2 */}
        <line
          x1="224"
          y1="43"
          x2="266"
          y2="43"
          stroke={color}
          strokeWidth="1.6"
          markerEnd={`url(#${markerId})`}
        />
        <text
          x="245"
          y="35"
          textAnchor="middle"
          className="fill-muted-foreground text-[8px] font-mono"
        >
          {edges[1]}
        </text>

        {/* Node 3 */}
        <g transform="translate(270, 24)">
          <rect
            width="86"
            height="38"
            rx="7"
            fill="var(--card)"
            stroke="var(--border)"
            strokeWidth="1.2"
          />
          <text
            x="43"
            y="23"
            textAnchor="middle"
            className="fill-foreground text-[9.5px] font-mono font-semibold"
          >
            {nodes[2]}
          </text>
        </g>

        {/* Subtle flowing pulse */}
        <motion.circle
          r="2.8"
          cy="43"
          fill={color}
          animate={{ cx: [90, 132, 224, 266], opacity: [0, 1, 1, 0] }}
          transition={{
            duration: 2.2,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
      </svg>
    </div>
  );
}
