"use client";

export type PillarId =
  | "rate-limit"
  | "lb"
  | "cache"
  | "resilience"
  | "queues"
  | "database"
  | "consensus"
  | "routing"
  | "observability"
  | "rendering";

function HalftonePattern({ id, color }: { id: string; color: string }) {
  return (
    <defs>
      <pattern
        id={`ht-bg-${id}`}
        width="8"
        height="8"
        patternUnits="userSpaceOnUse"
      >
        <circle cx="4" cy="4" r="0.9" fill={color} fillOpacity="0.14" />
      </pattern>
      <pattern
        id={`ht-fill-${id}`}
        width="7"
        height="7"
        patternUnits="userSpaceOnUse"
      >
        <circle cx="3.5" cy="3.5" r="1.75" fill={color} fillOpacity="0.55" />
      </pattern>
      <pattern
        id={`ht-dense-${id}`}
        width="5"
        height="5"
        patternUnits="userSpaceOnUse"
      >
        <circle cx="2.5" cy="2.5" r="1.4" fill={color} fillOpacity="0.8" />
      </pattern>
    </defs>
  );
}

export function PillarSvg({ id }: { id: PillarId }) {
  return (
    <div className="w-full flex-1 flex items-center justify-center p-1 overflow-hidden">
      {id === "rate-limit" && (
        <svg viewBox="52 14 176 156" className="w-full h-full" aria-hidden="true">
          <HalftonePattern id="rl" color="#10b981" />
          <rect x="-20" y="-20" width="320" height="220" fill="url(#ht-bg-rl)" />

          {/* Halftone Gauge Arc */}
          <path
            d="M 74 128 A 74 74 0 1 1 206 128"
            fill="none"
            stroke="url(#ht-dense-rl)"
            strokeWidth="16"
            strokeLinecap="round"
          />
          <path
            d="M 74 128 A 74 74 0 1 1 206 128"
            fill="none"
            stroke="#10b981"
            strokeOpacity="0.35"
            strokeWidth="1.5"
            strokeLinecap="round"
          />

          {/* Inner Halftone Ring */}
          <circle
            cx="140"
            cy="96"
            r="46"
            fill="url(#ht-fill-rl)"
            fillOpacity="0.35"
            stroke="#10b981"
            strokeOpacity="0.35"
            strokeWidth="1.2"
            strokeDasharray="3 4"
          />

          {/* Gauge Needle */}
          <line
            x1="140"
            y1="96"
            x2="180"
            y2="56"
            stroke="#10b981"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <circle cx="140" cy="96" r="8" fill="#10b981" />
          <circle cx="140" cy="96" r="3.5" fill="var(--card)" />
        </svg>
      )}

      {id === "lb" && (
        <svg viewBox="18 20 244 140" className="w-full h-full" aria-hidden="true">
          <HalftonePattern id="lb" color="#38bdf8" />
          <rect x="-20" y="-20" width="320" height="220" fill="url(#ht-bg-lb)" />

          {/* 1 Incoming Connection (Left) */}
          <circle cx="32" cy="90" r="6" fill="#38bdf8" />
          <line
            x1="38"
            y1="90"
            x2="104"
            y2="90"
            stroke="#38bdf8"
            strokeWidth="2"
          />

          {/* Center Server Box (Halftone) */}
          <rect
            x="104"
            y="50"
            width="72"
            height="80"
            rx="10"
            fill="url(#ht-fill-lb)"
            stroke="#38bdf8"
            strokeWidth="1.8"
          />
          {/* Server Rack Lines */}
          {[68, 90, 112].map((y) => (
            <g key={y}>
              <line
                x1="118"
                y1={y}
                x2="152"
                y2={y}
                stroke="#38bdf8"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <circle cx="162" cy={y} r="2.2" fill="#38bdf8" />
            </g>
          ))}

          {/* 4 Outgoing Connections (Right) */}
          {[36, 72, 108, 144].map((y) => (
            <g key={y}>
              <path
                d={`M 176 90 C 208 90, 212 ${y}, 244 ${y}`}
                fill="none"
                stroke="#38bdf8"
                strokeOpacity="0.85"
                strokeWidth="1.8"
              />
              <circle cx="248" cy={y} r="5.5" fill="url(#ht-dense-lb)" stroke="#38bdf8" strokeWidth="1.5" />
            </g>
          ))}
        </svg>
      )}

      {id === "cache" && (
        <svg viewBox="56 18 168 144" className="w-full h-full" aria-hidden="true">
          <HalftonePattern id="cache" color="#ef4444" />
          <rect x="-20" y="-20" width="320" height="220" fill="url(#ht-bg-cache)" />

          {/* Redis-style 3-layer isometric diamond stack */}
          {/* Bottom layer */}
          <path
            d="M 140 100 L 204 124 L 140 148 L 76 124 Z"
            fill="url(#ht-fill-cache)"
            stroke="#ef4444"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          {/* Middle layer */}
          <path
            d="M 140 76 L 204 100 L 140 124 L 76 100 Z"
            fill="var(--card)"
            stroke="#ef4444"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path
            d="M 140 76 L 204 100 L 140 124 L 76 100 Z"
            fill="url(#ht-fill-cache)"
            fillOpacity="0.65"
          />
          {/* Top layer */}
          <path
            d="M 140 52 L 204 76 L 140 100 L 76 76 Z"
            fill="var(--card)"
            stroke="#ef4444"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d="M 140 52 L 204 76 L 140 100 L 76 76 Z"
            fill="url(#ht-dense-cache)"
            fillOpacity="0.75"
          />

          {/* Signature Redis top-face glyphs (circle, square, triangle, star) */}
          <ellipse cx="140" cy="65" rx="9" ry="5" fill="#ef4444" fillOpacity="0.85" />
          <polygon points="108,76 122,71 128,77 114,82" fill="#ef4444" fillOpacity="0.85" />
          <polygon points="164,71 176,77 158,80" fill="#ef4444" fillOpacity="0.85" />
          <polygon
            points="140,80 143,85 149,85 144,88 146,93 140,90 134,93 136,88 131,85 137,85"
            fill="#ef4444"
          />
        </svg>
      )}

      {id === "resilience" && (
        <svg viewBox="56 14 168 156" className="w-full h-full" aria-hidden="true">
          <HalftonePattern id="res" color="#a78bfa" />
          <rect x="-20" y="-20" width="320" height="220" fill="url(#ht-bg-res)" />

          {/* Outer Halftone Shield */}
          <path
            d="M 140 22 L 202 46 L 202 92 C 202 128 176 150 140 162 C 104 150 78 128 78 92 L 78 46 Z"
            fill="url(#ht-fill-res)"
            stroke="#a78bfa"
            strokeWidth="2"
            strokeLinejoin="round"
          />

          {/* Inner Dense Halftone Shield */}
          <path
            d="M 140 38 L 186 56 L 186 90 C 186 118 166 136 140 146 C 114 136 94 118 94 90 L 94 56 Z"
            fill="url(#ht-dense-res)"
            fillOpacity="0.65"
            stroke="#a78bfa"
            strokeOpacity="0.6"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />

          {/* Center Check Mark */}
          <path
            d="M 122 92 L 135 105 L 160 76"
            fill="none"
            stroke="#a78bfa"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}

      {id === "queues" && (
        <svg viewBox="36 16 208 148" className="w-full h-full" aria-hidden="true">
          <HalftonePattern id="queues" color="#f472b6" />
          <rect x="-20" y="-20" width="320" height="220" fill="url(#ht-bg-queues)" />

          {/* 3 Partitioned Queue Lanes */}
          {[42, 82, 122].map((y, row) => (
            <g key={y}>
              <rect
                x="56"
                y={y}
                width="148"
                height="24"
                rx="5"
                fill="var(--card)"
                stroke="#f472b6"
                strokeOpacity="0.45"
                strokeWidth="1.2"
              />
              {[0, 1, 2].map((col) => (
                <rect
                  key={col}
                  x={64 + col * 36 + (row === 1 ? 12 : 0)}
                  y={y + 4}
                  width="26"
                  height="16"
                  rx="3"
                  fill={col === 2 ? "url(#ht-dense-queues)" : "url(#ht-fill-queues)"}
                  stroke="#f472b6"
                  strokeWidth="1.2"
                />
              ))}
              <line x1="208" y1={y + 12} x2="228" y2={y + 12} stroke="#f472b6" strokeWidth="1.5" />
              <circle cx="232" cy={y + 12} r="4" fill="#f472b6" />
            </g>
          ))}
        </svg>
      )}

      {id === "database" && (
        <svg viewBox="36 14 208 152" className="w-full h-full" aria-hidden="true">
          <HalftonePattern id="db" color="#22d3ee" />
          <rect x="-20" y="-20" width="320" height="220" fill="url(#ht-bg-db)" />

          {/* Primary DB (Top) */}
          <path
            d="M 104 34 L 104 66 Q 140 78 176 66 L 176 34"
            fill="url(#ht-dense-db)"
            stroke="#22d3ee"
            strokeWidth="1.6"
          />
          <ellipse cx="140" cy="34" rx="36" ry="10" fill="var(--card)" stroke="#22d3ee" strokeWidth="1.6" />
          <ellipse cx="140" cy="34" rx="36" ry="10" fill="url(#ht-fill-db)" />

          {/* Replication Lines */}
          <path d="M 122 72 L 90 106" fill="none" stroke="#22d3ee" strokeWidth="1.5" strokeDasharray="3 3" />
          <path d="M 158 72 L 190 106" fill="none" stroke="#22d3ee" strokeWidth="1.5" strokeDasharray="3 3" />

          {/* 2 Replica DBs (Bottom) */}
          {[90, 190].map((cx) => (
            <g key={cx}>
              <path
                d={`M ${cx - 30} 112 L ${cx - 30} 138 Q ${cx} 148 ${cx + 30} 138 L ${cx + 30} 112`}
                fill="url(#ht-fill-db)"
                stroke="#22d3ee"
                strokeWidth="1.5"
              />
              <ellipse cx={cx} cy="112" rx="30" ry="8" fill="var(--card)" stroke="#22d3ee" strokeWidth="1.5" />
              <ellipse cx={cx} cy="112" rx="30" ry="8" fill="url(#ht-fill-db)" fillOpacity="0.6" />
            </g>
          ))}
        </svg>
      )}

      {id === "consensus" && (
        <svg viewBox="44 14 192 152" className="w-full h-full" aria-hidden="true">
          <HalftonePattern id="con" color="#fb923c" />
          <rect x="-20" y="-20" width="320" height="220" fill="url(#ht-bg-con)" />

          {/* Quorum Mesh Links */}
          {[
            [140, 40, 82, 86],
            [140, 40, 198, 86],
            [140, 40, 102, 140],
            [140, 40, 178, 140],
            [82, 86, 198, 86],
            [82, 86, 102, 140],
            [198, 86, 178, 140],
            [102, 140, 178, 140],
          ].map(([x1, y1, x2, y2], i) => (
            <line
              key={i}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="#fb923c"
              strokeOpacity={i < 4 ? 0.65 : 0.25}
              strokeWidth="1.4"
              strokeDasharray={i >= 4 ? "3 3" : undefined}
            />
          ))}

          {/* Follower Nodes */}
          {[
            [82, 86],
            [198, 86],
            [102, 140],
            [178, 140],
          ].map(([cx, cy], i) => (
            <circle
              key={i}
              cx={cx}
              cy={cy}
              r="14"
              fill="var(--card)"
              stroke="#fb923c"
              strokeWidth="1.6"
            />
          ))}
          {[
            [82, 86],
            [198, 86],
            [102, 140],
            [178, 140],
          ].map(([cx, cy], i) => (
            <circle key={`f-${i}`} cx={cx} cy={cy} r="14" fill="url(#ht-fill-con)" />
          ))}

          {/* Elected Leader Node (Top) */}
          <circle cx="140" cy="40" r="19" fill="var(--card)" stroke="#fb923c" strokeWidth="2.2" />
          <circle cx="140" cy="40" r="19" fill="url(#ht-dense-con)" />
          <circle cx="140" cy="40" r="6" fill="#fb923c" />
        </svg>
      )}

      {id === "routing" && (
        <svg viewBox="28 18 224 144" className="w-full h-full" aria-hidden="true">
          <HalftonePattern id="route" color="#818cf8" />
          <rect x="-20" y="-20" width="320" height="220" fill="url(#ht-bg-route)" />

          {/* Incoming Stream */}
          <rect x="40" y="76" width="52" height="28" rx="6" fill="url(#ht-dense-route)" stroke="#818cf8" strokeWidth="1.6" />
          <line x1="92" y1="90" x2="124" y2="90" stroke="#818cf8" strokeWidth="2" />
          <circle cx="126" cy="90" r="6" fill="#818cf8" />

          {/* Stable 90% Path */}
          <path d="M 132 90 C 156 90, 158 54, 184 54" fill="none" stroke="#818cf8" strokeWidth="2.4" />
          <rect x="184" y="38" width="60" height="32" rx="6" fill="url(#ht-fill-route)" stroke="#818cf8" strokeWidth="1.6" />

          {/* Canary 10% Path */}
          <path d="M 132 90 C 156 90, 158 126, 184 126" fill="none" stroke="#818cf8" strokeOpacity="0.65" strokeWidth="1.5" strokeDasharray="4 3" />
          <rect x="184" y="110" width="60" height="32" rx="6" fill="var(--card)" stroke="#818cf8" strokeOpacity="0.7" strokeWidth="1.4" strokeDasharray="3 3" />
          <rect x="184" y="110" width="60" height="32" rx="6" fill="url(#ht-bg-route)" />
        </svg>
      )}

      {id === "observability" && (
        <svg viewBox="34 18 212 144" className="w-full h-full" aria-hidden="true">
          <HalftonePattern id="obs" color="#34d399" />
          <rect x="-20" y="-20" width="320" height="220" fill="url(#ht-bg-obs)" />

          {/* Distributed Trace Waterfall Bars */}
          {[
            { x: 48, y: 34, w: 184, dense: true },
            { x: 64, y: 64, w: 86, dense: false },
            { x: 96, y: 94, w: 112, dense: true },
            { x: 142, y: 124, w: 66, dense: false },
          ].map((bar, i) => (
            <g key={i}>
              {i > 0 && (
                <path
                  d={`M ${bar.x - 10} ${bar.y - 14} L ${bar.x - 10} ${bar.y + 10} L ${bar.x} ${bar.y + 10}`}
                  fill="none"
                  stroke="#34d399"
                  strokeOpacity="0.45"
                  strokeWidth="1.2"
                />
              )}
              <rect
                x={bar.x}
                y={bar.y}
                width={bar.w}
                height="20"
                rx="4"
                fill="var(--card)"
                stroke="#34d399"
                strokeWidth="1.5"
              />
              <rect
                x={bar.x}
                y={bar.y}
                width={bar.w}
                height="20"
                rx="4"
                fill={bar.dense ? "url(#ht-dense-obs)" : "url(#ht-fill-obs)"}
              />
            </g>
          ))}
        </svg>
      )}

      {id === "rendering" && (
        <svg viewBox="36 18 208 144" className="w-full h-full" aria-hidden="true">
          <HalftonePattern id="ren" color="#22d3ee" />
          <rect x="-20" y="-20" width="320" height="220" fill="url(#ht-bg-ren)" />

          {/* Browser Window Shell */}
          <rect
            x="48"
            y="28"
            width="184"
            height="124"
            rx="10"
            fill="var(--card)"
            stroke="#22d3ee"
            strokeOpacity="0.65"
            strokeWidth="1.5"
          />
          <line
            x1="48"
            y1="48"
            x2="232"
            y2="48"
            stroke="#22d3ee"
            strokeOpacity="0.35"
            strokeWidth="1.2"
          />
          <circle cx="62" cy="38" r="2.5" fill="#22d3ee" fillOpacity="0.7" />
          <circle cx="72" cy="38" r="2.5" fill="#22d3ee" fillOpacity="0.45" />
          <circle cx="82" cy="38" r="2.5" fill="#22d3ee" fillOpacity="0.25" />

          {/* Static Header Block */}
          <rect
            x="60"
            y="58"
            width="160"
            height="22"
            rx="4"
            fill="url(#ht-fill-ren)"
            stroke="#22d3ee"
            strokeOpacity="0.4"
            strokeWidth="1"
          />

          {/* Interactive Island / Streamed Hole */}
          <rect
            x="60"
            y="88"
            width="92"
            height="52"
            rx="6"
            fill="url(#ht-dense-ren)"
            stroke="#22d3ee"
            strokeWidth="1.5"
          />
          <rect
            x="160"
            y="88"
            width="60"
            height="22"
            rx="4"
            fill="url(#ht-fill-ren)"
            stroke="#22d3ee"
            strokeOpacity="0.5"
            strokeWidth="1"
            strokeDasharray="3 3"
          />
          <rect
            x="160"
            y="118"
            width="60"
            height="22"
            rx="4"
            fill="url(#ht-fill-ren)"
            stroke="#22d3ee"
            strokeOpacity="0.5"
            strokeWidth="1"
          />
        </svg>
      )}
    </div>
  );
}
