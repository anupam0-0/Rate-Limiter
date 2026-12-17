"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { BookOpen } from "lucide-react";

import { LEARN_GUIDES_BY_PATH } from "@/lib/learn-guides";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

function CacheInvalidationSvg() {
  return (
    <section className="space-y-3">
      <h3 className="text-base font-semibold tracking-tight text-sidebar-foreground/90">
        Visual Flow Diagram
      </h3>
      <div className="overflow-x-auto">
        <svg
          viewBox="0 0 920 296"
          className="w-full min-w-[640px] h-auto"
          role="img"
          aria-label="Cache invalidation strategies comparison diagram"
        >
          {/* Row 1: TTL */}
          <text x="8" y="30" className="fill-foreground text-[12px] font-semibold">1. TTL Expiry</text>
          <text x="8" y="48" className="fill-muted-foreground text-[11px]">Wait out timer</text>
          <rect x="165" y="16" width="90" height="40" rx="6" fill="#10b981" fillOpacity="0.15" stroke="#10b981" />
          <text x="210" y="40" textAnchor="middle" className="fill-foreground text-[11px] font-mono">DB: v2</text>
          <line x1="255" y1="36" x2="345" y2="36" stroke="currentColor" strokeOpacity="0.4" strokeDasharray="3 3" />
          <text x="300" y="29" textAnchor="middle" className="fill-muted-foreground text-[10px]">no signal</text>
          <rect x="345" y="16" width="205" height="40" rx="6" fill="#f59e0b" fillOpacity="0.15" stroke="#f59e0b" />
          <text x="447" y="33" textAnchor="middle" className="fill-foreground text-[11px] font-mono">api / html / rec = v1</text>
          <text x="447" y="48" textAnchor="middle" className="fill-amber-400 text-[10px] font-mono">STALE until 0.0s</text>
          <line x1="550" y1="36" x2="640" y2="36" stroke="currentColor" strokeOpacity="0.4" />
          <text x="595" y="29" textAnchor="middle" className="fill-muted-foreground text-[10px]">6s</text>
          <rect x="640" y="16" width="270" height="40" rx="6" fill="currentColor" fillOpacity="0.06" stroke="currentColor" strokeOpacity="0.25" strokeDasharray="3 3" />
          <text x="775" y="40" textAnchor="middle" className="fill-muted-foreground text-[11px] font-mono">All PURGED (MISS)</text>

          {/* Row 2: Active Purge */}
          <text x="8" y="102" className="fill-foreground text-[12px] font-semibold">2. Active Purge</text>
          <text x="8" y="120" className="fill-muted-foreground text-[11px]">Delete 1 key</text>
          <rect x="165" y="88" width="90" height="40" rx="6" fill="#10b981" fillOpacity="0.15" stroke="#10b981" />
          <text x="210" y="112" textAnchor="middle" className="fill-foreground text-[11px] font-mono">DB: v2</text>
          <line x1="255" y1="108" x2="345" y2="108" stroke="#38bdf8" strokeWidth="1.5" />
          <text x="300" y="101" textAnchor="middle" className="fill-sky-400 text-[10px] font-mono">DEL api</text>
          <rect x="345" y="88" width="205" height="40" rx="6" fill="currentColor" fillOpacity="0.06" stroke="currentColor" strokeOpacity="0.25" strokeDasharray="3 3" />
          <text x="447" y="112" textAnchor="middle" className="fill-muted-foreground text-[11px] font-mono">api = PURGED</text>
          <rect x="570" y="88" width="340" height="40" rx="6" fill="#f59e0b" fillOpacity="0.15" stroke="#f59e0b" />
          <text x="740" y="105" textAnchor="middle" className="fill-foreground text-[11px] font-mono">html &amp; rec = v1</text>
          <text x="740" y="120" textAnchor="middle" className="fill-amber-400 text-[10px] font-mono">STALE (missed derived keys)</text>

          {/* Row 3: Write-Through */}
          <text x="8" y="174" className="fill-foreground text-[12px] font-semibold">3. Write-Through</text>
          <text x="8" y="192" className="fill-muted-foreground text-[11px]">Overwrite 1 key</text>
          <rect x="165" y="160" width="90" height="40" rx="6" fill="#10b981" fillOpacity="0.15" stroke="#10b981" />
          <text x="210" y="184" textAnchor="middle" className="fill-foreground text-[11px] font-mono">DB: v2</text>
          <line x1="255" y1="180" x2="345" y2="180" stroke="#10b981" strokeWidth="1.5" />
          <text x="300" y="173" textAnchor="middle" className="fill-emerald-400 text-[10px] font-mono">SET v2</text>
          <rect x="345" y="160" width="205" height="40" rx="6" fill="#10b981" fillOpacity="0.15" stroke="#10b981" />
          <text x="447" y="184" textAnchor="middle" className="fill-emerald-400 text-[11px] font-mono">api = v2 (FRESH)</text>
          <rect x="570" y="160" width="340" height="40" rx="6" fill="#f59e0b" fillOpacity="0.15" stroke="#f59e0b" />
          <text x="740" y="177" textAnchor="middle" className="fill-foreground text-[11px] font-mono">html &amp; rec = v1</text>
          <text x="740" y="192" textAnchor="middle" className="fill-amber-400 text-[10px] font-mono">STALE (still outdated)</text>

          {/* Row 4: Surrogate Tag */}
          <text x="8" y="246" className="fill-foreground text-[12px] font-semibold">4. Surrogate Tag</text>
          <text x="8" y="264" className="fill-muted-foreground text-[11px]">Purge by tag</text>
          <rect x="165" y="232" width="90" height="42" rx="6" fill="#10b981" fillOpacity="0.15" stroke="#10b981" />
          <text x="210" y="257" textAnchor="middle" className="fill-foreground text-[11px] font-mono">DB: v2</text>
          <line x1="255" y1="253" x2="365" y2="253" stroke="#a78bfa" strokeWidth="1.5" />
          <text x="310" y="246" textAnchor="middle" className="fill-violet-400 text-[10px] font-mono">PURGE tag</text>
          <rect x="365" y="232" width="545" height="42" rx="6" fill="#a78bfa" fillOpacity="0.15" stroke="#a78bfa" />
          <text x="637" y="250" textAnchor="middle" className="fill-foreground text-[11px] font-mono">api + html + rec (tag: product:42)</text>
          <text x="637" y="265" textAnchor="middle" className="fill-violet-300 text-[10px] font-mono">All PURGED together — zero stale keys</text>
        </svg>
      </div>
    </section>
  );
}

function CacheStampedeSvg() {
  return (
    <section className="space-y-3">
      <h3 className="text-base font-semibold tracking-tight text-sidebar-foreground/90">
        Visual Flow Diagram
      </h3>
      <div className="overflow-x-auto">
        <svg
          viewBox="0 0 920 232"
          className="w-full min-w-[640px] h-auto"
          role="img"
          aria-label="Cache stampede thundering herd vs singleflight and XFetch diagram"
        >
          {/* Row 1: Unprotected (Thundering Herd) */}
          <text x="8" y="30" className="fill-foreground text-[12px] font-semibold">1. Unprotected</text>
          <text x="8" y="48" className="fill-muted-foreground text-[11px]">Thundering Herd</text>
          <rect x="165" y="16" width="115" height="42" rx="6" fill="currentColor" fillOpacity="0.06" stroke="currentColor" strokeOpacity="0.25" />
          <text x="222" y="41" textAnchor="middle" className="fill-foreground text-[11px] font-mono">50 Clients</text>
          <line x1="280" y1="28" x2="365" y2="28" stroke="#ef4444" strokeWidth="1.2" />
          <line x1="280" y1="37" x2="365" y2="37" stroke="#ef4444" strokeWidth="1.5" />
          <line x1="280" y1="46" x2="365" y2="46" stroke="#ef4444" strokeWidth="1.2" />
          <text x="322" y="21" textAnchor="middle" className="fill-red-400 text-[10px] font-mono">50 MISSES</text>
          <rect x="365" y="16" width="150" height="42" rx="6" fill="#f59e0b" fillOpacity="0.15" stroke="#f59e0b" />
          <text x="440" y="34" textAnchor="middle" className="fill-foreground text-[11px] font-mono">Cache (TTL = 0)</text>
          <text x="440" y="49" textAnchor="middle" className="fill-amber-400 text-[10px] font-mono">Expired key</text>
          <line x1="515" y1="28" x2="625" y2="28" stroke="#ef4444" strokeWidth="1.2" />
          <line x1="515" y1="37" x2="625" y2="37" stroke="#ef4444" strokeWidth="1.5" />
          <line x1="515" y1="46" x2="625" y2="46" stroke="#ef4444" strokeWidth="1.2" />
          <text x="570" y="21" textAnchor="middle" className="fill-red-400 text-[10px] font-mono">50 DB queries</text>
          <rect x="625" y="16" width="285" height="42" rx="6" fill="#ef4444" fillOpacity="0.15" stroke="#ef4444" />
          <text x="767" y="34" textAnchor="middle" className="fill-red-400 text-[11px] font-mono">DB Overloaded (50x work)</text>
          <text x="767" y="49" textAnchor="middle" className="fill-muted-foreground text-[10px] font-mono">CPU &amp; connection pool spike</text>

          {/* Row 2: Singleflight */}
          <text x="8" y="106" className="fill-foreground text-[12px] font-semibold">2. Singleflight</text>
          <text x="8" y="124" className="fill-muted-foreground text-[11px]">Coalesce misses</text>
          <rect x="165" y="92" width="115" height="42" rx="6" fill="currentColor" fillOpacity="0.06" stroke="currentColor" strokeOpacity="0.25" />
          <text x="222" y="117" textAnchor="middle" className="fill-foreground text-[11px] font-mono">50 Clients</text>
          <line x1="280" y1="113" x2="365" y2="113" stroke="#38bdf8" strokeWidth="1.5" />
          <text x="322" y="105" textAnchor="middle" className="fill-sky-400 text-[10px] font-mono">1 leader</text>
          <rect x="365" y="92" width="150" height="42" rx="6" fill="#38bdf8" fillOpacity="0.15" stroke="#38bdf8" />
          <text x="440" y="110" textAnchor="middle" className="fill-foreground text-[11px] font-mono">Singleflight Lock</text>
          <text x="440" y="125" textAnchor="middle" className="fill-sky-400 text-[10px] font-mono">49 wait for leader</text>
          <line x1="515" y1="113" x2="625" y2="113" stroke="#10b981" strokeWidth="1.5" />
          <text x="570" y="105" textAnchor="middle" className="fill-emerald-400 text-[10px] font-mono">1 DB query</text>
          <rect x="625" y="92" width="285" height="42" rx="6" fill="#10b981" fillOpacity="0.15" stroke="#10b981" />
          <text x="767" y="110" textAnchor="middle" className="fill-emerald-400 text-[11px] font-mono">DB Safe (1x) · Shared to 50</text>
          <text x="767" y="125" textAnchor="middle" className="fill-muted-foreground text-[10px] font-mono">All 50 receive the same result</text>

          {/* Row 3: XFetch */}
          <text x="8" y="182" className="fill-foreground text-[12px] font-semibold">3. XFetch</text>
          <text x="8" y="200" className="fill-muted-foreground text-[11px]">Early refresh</text>
          <rect x="165" y="168" width="115" height="42" rx="6" fill="#10b981" fillOpacity="0.15" stroke="#10b981" />
          <text x="222" y="186" textAnchor="middle" className="fill-foreground text-[11px] font-mono">Cache (TTL &gt; 0)</text>
          <text x="222" y="201" textAnchor="middle" className="fill-emerald-400 text-[10px] font-mono">Still warm</text>
          <line x1="280" y1="189" x2="365" y2="189" stroke="#a78bfa" strokeWidth="1.5" />
          <text x="322" y="181" textAnchor="middle" className="fill-violet-400 text-[10px] font-mono">early trigger</text>
          <rect x="365" y="168" width="150" height="42" rx="6" fill="#a78bfa" fillOpacity="0.15" stroke="#a78bfa" />
          <text x="440" y="186" textAnchor="middle" className="fill-foreground text-[11px] font-mono">Async Refresh</text>
          <text x="440" y="201" textAnchor="middle" className="fill-violet-300 text-[10px] font-mono">Before TTL hits 0</text>
          <line x1="515" y1="189" x2="625" y2="189" stroke="#10b981" strokeWidth="1.5" />
          <text x="570" y="181" textAnchor="middle" className="fill-emerald-400 text-[10px] font-mono">1 bg query</text>
          <rect x="625" y="168" width="285" height="42" rx="6" fill="#10b981" fillOpacity="0.15" stroke="#10b981" />
          <text x="767" y="186" textAnchor="middle" className="fill-emerald-400 text-[11px] font-mono">Zero Stampede at Expiry</text>
          <text x="767" y="201" textAnchor="middle" className="fill-muted-foreground text-[10px] font-mono">Readers always see a cache HIT</text>
        </svg>
      </div>
      <iframe
        src="https://tenor.com/embed/14453655854622546823"
        title="Thundering Herd Stampede GIF"
        className="w-full mt-10 h-auto sm:h-96 rounded-lg pointer-events-none"
        tabIndex={-1}
      />
    </section>
  );
}

export function ExcalidrawHint({ text }: { text: string }) {
  return (
    <svg
      viewBox="0 0 309.8843095414593 48.2934069142824"
      className="hidden sm:block h-7 w-auto text-muted-foreground pointer-events-none select-none shrink-0"
      aria-hidden="true"
    >
      <defs>
        <style>{`@font-face { font-family: "Excalifont"; src: url(data:font/woff2;base64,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); unicode-range: U+20-7e,U+a0-a3,U+a5-a6,U+a8-ab,U+ad-b1,U+b4,U+b6-b8,U+ba-ff,U+131,U+152-153,U+2bc,U+2c6,U+2da,U+2dc,U+304,U+308,U+2013-2014,U+2018-201a,U+201c-201e,U+2020,U+2022,U+2024-2026,U+2030,U+2039-203a,U+20ac,U+2122,U+2212; }`}</style>
      </defs>
      <g transform="translate(10 10) rotate(0 103.84375 14.1467034571412)">
        <text
          x="0"
          y="19.941193193186205"
          fontFamily="Excalifont, Xiaolai, sans-serif, Segoe UI Emoji"
          fontSize="22.634725531425886px"
          fill="currentColor"
          textAnchor="start"
          style={{ whiteSpace: "pre" }}
          direction="ltr"
          dominantBaseline="alphabetic"
        >
          {text}
        </text>
      </g>
      <g strokeLinecap="round">
        <g transform="translate(223.6875 22.86326375772478) rotate(0 38.09840477072959 -2.6658616362445287)">
          <path
            d="M0 0 C4.22 -0.91, 12.63 -5.45, 25.33 -5.43 C38.03 -5.41, 67.72 -0.82, 76.2 0.1"
            stroke="currentColor"
            strokeWidth="1.5"
            fill="none"
            strokeDasharray="8 9"
          />
        </g>
        <g transform="translate(223.6875 22.86326375772478) rotate(0 38.09840477072959 -2.6658616362445287)">
          <path
            d="M51.8 5.56 C57.58 4.26, 63.37 2.97, 76.2 0.1"
            stroke="currentColor"
            strokeWidth="1.5"
            fill="none"
          />
        </g>
        <g transform="translate(223.6875 22.86326375772478) rotate(0 38.09840477072959 -2.6658616362445287)">
          <path
            d="M54 -11.4 C59.26 -8.67, 64.52 -5.95, 76.2 0.1"
            stroke="currentColor"
            strokeWidth="1.5"
            fill="none"
          />
        </g>
      </g>
    </svg>
  );
}

export function LearnButton() {
  const pathname = usePathname();
  const guide = LEARN_GUIDES_BY_PATH[pathname];

  if (!guide) return null;

  return (
    <div className="flex items-center gap-1.5">
      <ExcalidrawHint text="click to learn more " />
      <Dialog>
        <DialogTrigger
          render={
            <Button
              variant="ghost"
              size="sm"
              className="gap-1.5 shrink-0 border-0 p-0 h-auto text-sm text-muted-foreground hover:bg-transparent dark:hover:bg-transparent"
            />
          }
        >
          <BookOpen className="size-4" />
          Learn
        </DialogTrigger>
        <DialogContent className="sm:max-w-3xl lg:max-w-5xl xl:max-w-5xl max-h-[90vh] overflow-y-auto bg-sidebar text-sidebar-foreground border-sidebar-border p-6 sm:p-8">
          <DialogTitle className="sr-only">{guide.heading}</DialogTitle>

          <div className="space-y-8 text-[15px] leading-relaxed text-sidebar-foreground/85">
            <section className="space-y-3">
              <h3 className="text-base font-semibold tracking-tight text-sidebar-foreground/90">
                {guide.heading}
              </h3>
              {guide.paragraphs.map((p) => (
                <p key={p} className="text-muted-foreground">
                  {p}
                </p>
              ))}
              {guide.bullets && guide.bullets.length > 0 && (
                <ul className="list-disc pl-5 space-y-1.5 text-muted-foreground">
                  {guide.bullets.map((b) => (
                    <li key={b.label}>
                      <code className="font-mono text-[0.9em] text-sidebar-foreground/85">
                        {b.label}
                      </code>{" "}
                      — {b.detail}
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {guide.flowItems && guide.flowItems.length > 0 && (
              <section className="space-y-3">
                <h3 className="text-base font-semibold tracking-tight text-sidebar-foreground/90">
                  {guide.flowHeading ?? "How It Works"}
                </h3>
                <pre className="overflow-x-auto rounded-lg border border-sidebar-border bg-muted/30 p-4 font-mono text-[11px] sm:text-xs leading-relaxed text-sidebar-foreground/85">
                  {guide.flowIntro ? `${guide.flowIntro}\n\n` : null}
                  {guide.flowItems.map((item, idx) => (
                    <React.Fragment key={item.title}>
                      {idx > 0 ? "\n\n" : null}
                      <span className="text-[#e5c07b]/90">{item.title}</span>
                      {`\n${item.body}`}
                    </React.Fragment>
                  ))}
                </pre>
              </section>
            )}

            {guide.table && (
              <section className="space-y-3">
                <h3 className="text-base font-semibold tracking-tight text-sidebar-foreground/90">
                  {guide.tableHeading ?? "Comparison"}
                </h3>
                <div className="overflow-x-auto rounded-lg border border-sidebar-border">
                  <table className="w-full text-left text-[15px] leading-relaxed border-collapse">
                    <thead>
                      <tr className="border-b border-sidebar-border bg-muted/40">
                        {guide.table.headers.map((h) => (
                          <th
                            key={h}
                            className="p-3 font-semibold text-sidebar-foreground/90"
                          >
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-sidebar-border text-muted-foreground">
                      {guide.table.rows.map((row) => (
                        <tr key={row[0]}>
                          {row.map((cell, cIdx) => (
                            <td
                              key={`${row[0]}-${cIdx}`}
                              className={
                                cIdx === 0
                                  ? "p-3 font-medium text-sidebar-foreground/85 whitespace-nowrap"
                                  : "p-3"
                              }
                            >
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            <section className="space-y-3">
              <h3 className="text-base font-semibold tracking-tight text-sidebar-foreground/90">
                How to Read This Page
              </h3>
              <ul className="list-disc pl-5 space-y-2 text-muted-foreground">
                {guide.howToRead.map((item) => (
                  <li key={item.label}>
                    <strong className="font-medium text-sidebar-foreground/85">
                      {item.label}:
                    </strong>{" "}
                    {item.detail}
                  </li>
                ))}
              </ul>
            </section>

            {pathname === "/cache/invalidation" && <CacheInvalidationSvg />}
            {pathname === "/caching/stampede" && <CacheStampedeSvg />}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
