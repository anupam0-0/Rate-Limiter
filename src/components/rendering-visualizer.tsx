"use client";

import * as React from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Clock,
  Cpu,
  Database,
  Globe,
  Laptop,
  Layers,
  Play,
  RotateCcw,
  Server,
  Sparkles,
  Zap,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export type RenderingMethodId =
  | "csr"
  | "ssr"
  | "ssg"
  | "isr"
  | "streaming-ssr"
  | "rsc"
  | "ppr"
  | "islands"
  | "resumability";

export type ArchNodeId = "browser" | "cdn" | "server" | "db";

export interface RenderingStep {
  phase: "build" | "edge" | "server" | "browser";
  label: string;
  detail: string;
  activeNodes: ArchNodeId[];
  packetLabel?: string;
}

export interface VisualBlock {
  label: string;
  tone: "shell" | "js" | "data" | "interactive" | "stream" | "zero-js";
}

export interface RenderingMethod {
  id: RenderingMethodId;
  name: string;
  shortName: string;
  badge: string;
  tagline: string;
  analogy: string;
  whenBuilt: string;
  seo: "Weak" | "Strong" | "Great";
  freshness: string;
  jsPayload: string;
  metrics: {
    ttfb: number; // 1-100 (lower = faster)
    fcp: number;
    tti: number;
    jsBundle: number;
    ttfbLabel: string;
    fcpLabel: string;
    ttiLabel: string;
    jsLabel: string;
  };
  steps: RenderingStep[];
  visualBlocks: VisualBlock[];
  pros: string[];
  cons: string[];
  bestFor: string[];
}

export const RENDERING_METHODS: RenderingMethod[] = [
  {
    id: "csr",
    name: "Client-Side Rendering",
    shortName: "CSR",
    badge: "Browser",
    tagline:
      "Server sends an empty HTML shell + JS bundle. The browser downloads JS, fetches data, and builds the UI.",
    analogy: "Like getting flat-pack furniture: fast delivery, but you assemble it at home before using it.",
    whenBuilt: "In Browser",
    seo: "Weak",
    freshness: "Real-time",
    jsPayload: "Large",
    metrics: {
      ttfb: 18,
      fcp: 72,
      tti: 82,
      jsBundle: 90,
      ttfbLabel: "Fast (~30ms)",
      fcpLabel: "Slow (waits for JS)",
      ttiLabel: "Slow (JS + API)",
      jsLabel: "Heavy",
    },
    steps: [
      {
        phase: "edge",
        label: "1. Blank HTML + JS Bundle",
        detail: "CDN returns a tiny <div id='root'></div> and a large JS bundle.",
        activeNodes: ["cdn", "browser"],
        packetLabel: "HTML shell + app.js",
      },
      {
        phase: "browser",
        label: "2. Parse & Execute JS",
        detail: "User sees a blank screen or spinner while the browser parses JavaScript.",
        activeNodes: ["browser"],
        packetLabel: "JS eval",
      },
      {
        phase: "server",
        label: "3. Fetch Data from API",
        detail: "React/Vue mounts and fires fetch() requests to the backend API / DB.",
        activeNodes: ["browser", "server", "db"],
        packetLabel: "GET /api/data",
      },
      {
        phase: "browser",
        label: "4. Render Interactive UI",
        detail: "Browser renders the DOM and attaches event listeners. Now interactive!",
        activeNodes: ["browser"],
        packetLabel: "UI Ready",
      },
    ],
    visualBlocks: [
      { label: "Empty HTML", tone: "shell" },
      { label: "Large JS Bundle", tone: "js" },
      { label: "API Fetch", tone: "data" },
      { label: "Interactive UI", tone: "interactive" },
    ],
    pros: [
      "Rich, app-like transitions with zero full-page reloads",
      "Very cheap static hosting (just CDN files)",
      "Great for private, behind-login dashboards",
    ],
    cons: [
      "Slow First Contentful Paint (blank screen on slow devices)",
      "Larger JS bundle downloaded before anything renders",
      "Poor SEO unless pre-rendered",
    ],
    bestFor: ["Admin dashboards", "SaaS editors (Figma-like)", "Internal tools"],
  },
  {
    id: "ssr",
    name: "Server-Side Rendering",
    shortName: "SSR",
    badge: "Per Request",
    tagline:
      "Server fetches data and builds full HTML on every request, then the browser hydrates it with JS.",
    analogy: "Like a restaurant cooking your meal fresh to order—ready to look at immediately, garnished at the table.",
    whenBuilt: "Server (per request)",
    seo: "Strong",
    freshness: "Real-time",
    jsPayload: "Medium–Large",
    metrics: {
      ttfb: 58,
      fcp: 36,
      tti: 64,
      jsBundle: 70,
      ttfbLabel: "Moderate (DB wait)",
      fcpLabel: "Fast (HTML ready)",
      ttiLabel: "Waits for hydration",
      jsLabel: "Medium",
    },
    steps: [
      {
        phase: "server",
        label: "1. Request Hits Server",
        detail: "Browser requests /page; origin server wakes up and queries the database.",
        activeNodes: ["browser", "server", "db"],
        packetLabel: "GET /page → DB",
      },
      {
        phase: "server",
        label: "2. Render Full HTML",
        detail: "Server runs React/framework templates and builds complete HTML.",
        activeNodes: ["server"],
        packetLabel: "HTML string",
      },
      {
        phase: "browser",
        label: "3. Fast First Paint",
        detail: "Browser displays the HTML immediately (good SEO & FCP), but clicks don't work yet.",
        activeNodes: ["server", "browser"],
        packetLabel: "Full HTML",
      },
      {
        phase: "browser",
        label: "4. Hydration",
        detail: "Browser downloads JS and attaches event handlers to the existing HTML.",
        activeNodes: ["browser"],
        packetLabel: "Hydrated",
      },
    ],
    visualBlocks: [
      { label: "Server DB + HTML", tone: "data" },
      { label: "Visible HTML", tone: "shell" },
      { label: "JS Download", tone: "js" },
      { label: "Hydrated UI", tone: "interactive" },
    ],
    pros: [
      "Always fresh, user-specific data on every load",
      "Fast First Contentful Paint and strong SEO",
      "Works even before JS finishes loading (for reading)",
    ],
    cons: [
      "Higher TTFB because server waits for DB before sending bytes",
      "Higher server compute cost under traffic spikes",
      "Hydration gap: UI looks ready before buttons respond",
    ],
    bestFor: ["E-commerce product pages", "Social feeds", "Personalized portals"],
  },
  {
    id: "ssg",
    name: "Static Site Generation",
    shortName: "SSG",
    badge: "Build Time",
    tagline:
      "HTML pages are pre-built once at deploy time and served straight from a global CDN.",
    analogy: "Like printing a newspaper in the morning—everyone gets the exact same copy instantly.",
    whenBuilt: "Build Time",
    seo: "Great",
    freshness: "Until next build",
    jsPayload: "Small–Medium",
    metrics: {
      ttfb: 10,
      fcp: 14,
      tti: 30,
      jsBundle: 45,
      ttfbLabel: "Instant (~15ms)",
      fcpLabel: "Instant",
      ttiLabel: "Very Fast",
      jsLabel: "Small",
    },
    steps: [
      {
        phase: "build",
        label: "1. Pre-render at Build Time",
        detail: "CI/CD fetches CMS/DB data once and generates static .html files.",
        activeNodes: ["server", "db"],
        packetLabel: "npm run build",
      },
      {
        phase: "edge",
        label: "2. Push to Global CDN",
        detail: "Static HTML, CSS, and JS are replicated to edge PoPs worldwide.",
        activeNodes: ["cdn"],
        packetLabel: "Deploy to Edge",
      },
      {
        phase: "browser",
        label: "3. Instant Edge Hit",
        detail: "Browser fetches pre-built HTML from the nearest CDN node—zero origin compute.",
        activeNodes: ["cdn", "browser"],
        packetLabel: "200 OK (CDN HIT)",
      },
    ],
    visualBlocks: [
      { label: "Build-Time HTML", tone: "shell" },
      { label: "CDN Edge Hit", tone: "data" },
      { label: "Light Hydration", tone: "interactive" },
    ],
    pros: [
      "Fastest possible TTFB and FCP from edge caches",
      "Scales effortlessly to millions of users at tiny cost",
      "Rock-solid reliability (no origin DB in the request path)",
    ],
    cons: [
      "Content goes stale until you rebuild and redeploy",
      "Long build times for sites with 50,000+ pages",
      "Cannot personalize per-user at HTML level",
    ],
    bestFor: ["Marketing sites", "Documentation", "Blogs & portfolios"],
  },
  {
    id: "isr",
    name: "Incremental Static Regeneration",
    shortName: "ISR",
    badge: "Hybrid Static",
    tagline:
      "Serves static pages from CDN cache and silently regenerates them in the background after a TTL or webhook.",
    analogy: "Like a bakery keeping fresh pastries on the counter and quietly baking a new batch every 10 minutes.",
    whenBuilt: "Build + Background",
    seo: "Great",
    freshness: "Eventual (TTL / On-demand)",
    jsPayload: "Small–Medium",
    metrics: {
      ttfb: 14,
      fcp: 18,
      tti: 34,
      jsBundle: 45,
      ttfbLabel: "Instant (Cached)",
      fcpLabel: "Instant",
      ttiLabel: "Very Fast",
      jsLabel: "Small",
    },
    steps: [
      {
        phase: "edge",
        label: "1. Serve Cached Static Page",
        detail: "User gets the cached HTML immediately from CDN (stale-while-revalidate).",
        activeNodes: ["cdn", "browser"],
        packetLabel: "Cached HTML",
      },
      {
        phase: "server",
        label: "2. TTL Expired → Background Rebuild",
        detail: "After revalidate window (e.g. 60s), server fetches fresh DB data asynchronously.",
        activeNodes: ["server", "db"],
        packetLabel: "Revalidate async",
      },
      {
        phase: "edge",
        label: "3. Swap Cache Atomically",
        detail: "New HTML replaces the old cache entry for all future visitors.",
        activeNodes: ["server", "cdn"],
        packetLabel: "Update Edge Cache",
      },
    ],
    visualBlocks: [
      { label: "Cached HTML", tone: "shell" },
      { label: "Stale-While-Revalidate", tone: "stream" },
      { label: "Fresh Cache Swap", tone: "interactive" },
    ],
    pros: [
      "SSG speed without rebuilding the entire site",
      "Supports on-demand revalidation via CMS webhooks",
      "Handles huge catalogs (millions of pages built lazily)",
    ],
    cons: [
      "One user may briefly see slightly stale content before swap",
      "Trickier cache invalidation across personalized routes",
    ],
    bestFor: ["E-commerce catalogs", "News & media", "Large content sites"],
  },
  {
    id: "streaming-ssr",
    name: "Streaming SSR",
    shortName: "Streaming",
    badge: "Progressive",
    tagline:
      "Server sends the fast page shell immediately, then streams slower data chunks as Suspense boundaries resolve.",
    analogy: "Like serving appetizers right away while the main course is still grilling in the kitchen.",
    whenBuilt: "Server (Chunked Stream)",
    seo: "Strong",
    freshness: "Real-time",
    jsPayload: "Medium",
    metrics: {
      ttfb: 22,
      fcp: 24,
      tti: 50,
      jsBundle: 60,
      ttfbLabel: "Fast (Shell first)",
      fcpLabel: "Fast (Fallback UI)",
      ttiLabel: "Progressive",
      jsLabel: "Medium",
    },
    steps: [
      {
        phase: "server",
        label: "1. Flush Shell Immediately",
        detail: "Server sends layout, header, and <Suspense> fallbacks without waiting for slow APIs.",
        activeNodes: ["server", "browser"],
        packetLabel: "Chunk 1: Shell",
      },
      {
        phase: "server",
        label: "2. Slow Queries Run in Parallel",
        detail: "Server awaits slow DB/AI calls while user already reads the page.",
        activeNodes: ["server", "db"],
        packetLabel: "Await slow query",
      },
      {
        phase: "browser",
        label: "3. Stream & Swap Chunks",
        detail: "Resolved HTML + tiny inline script streams down the same HTTP connection and swaps fallbacks.",
        activeNodes: ["server", "browser"],
        packetLabel: "Chunk 2: Data",
      },
    ],
    visualBlocks: [
      { label: "Shell + Skeleton", tone: "shell" },
      { label: "Stream Chunk 1", tone: "stream" },
      { label: "Stream Chunk 2", tone: "stream" },
      { label: "Selective Hydration", tone: "interactive" },
    ],
    pros: [
      "Dramatically lowers TTFB compared to blocking SSR",
      "Prevents one slow API from holding up the whole page",
      "Enables selective hydration (click priority)",
    ],
    cons: [
      "Requires streaming-capable runtime & HTTP/2+",
      "Loading skeletons can cause minor layout shifts if poorly sized",
    ],
    bestFor: ["AI chat / search results", "Dashboards with slow widgets", "Product pages with reviews"],
  },
  {
    id: "rsc",
    name: "React Server Components",
    shortName: "RSC",
    badge: "Zero-Bundle",
    tagline:
      "Server Components run only on the server and send rendered UI (zero JS), while Client Components handle clicks.",
    analogy: "Like having a chef prep all ingredients in the back kitchen—only the finished bites reach the table.",
    whenBuilt: "Server (0 KB JS) + Client",
    seo: "Great",
    freshness: "Real-time or Cached",
    jsPayload: "Minimal",
    metrics: {
      ttfb: 28,
      fcp: 24,
      tti: 32,
      jsBundle: 25,
      ttfbLabel: "Fast",
      fcpLabel: "Fast",
      ttiLabel: "Fast (Less JS)",
      jsLabel: "Tiny (Client only)",
    },
    steps: [
      {
        phase: "server",
        label: "1. Run Server Components",
        detail: "Server Components query DB directly, format markdown/dates, and keep heavy libraries on the server.",
        activeNodes: ["server", "db"],
        packetLabel: "Server-only logic",
      },
      {
        phase: "server",
        label: "2. Serialize RSC Payload",
        detail: "Server outputs HTML + lightweight RSC tree; zero Server Component JS is bundled.",
        activeNodes: ["server", "browser"],
        packetLabel: "HTML + RSC stream",
      },
      {
        phase: "browser",
        label: "3. Hydrate Only 'use client' Leaves",
        detail: "Browser only hydrates interactive leaf components (buttons, forms, charts).",
        activeNodes: ["browser"],
        packetLabel: "Minimal Hydration",
      },
    ],
    visualBlocks: [
      { label: "Server UI (0 KB JS)", tone: "zero-js" },
      { label: "RSC Payload", tone: "stream" },
      { label: "Client Leaves (JS)", tone: "interactive" },
    ],
    pros: [
      "Slashes client JS bundle size (heavy SDKs stay on server)",
      "Direct, secure DB access inside components without extra API routes",
      "Composes seamlessly with Streaming SSR",
    ],
    cons: [
      "Mental model split between Server and Client boundaries",
      "Server Components cannot use useState, useEffect, or browser APIs",
    ],
    bestFor: ["Content-heavy apps with rich UI", "Next.js App Router apps", "Data-driven platforms"],
  },
  {
    id: "ppr",
    name: "Partial Prerendering",
    shortName: "PPR",
    badge: "Best of Both",
    tagline:
      "Serves a static HTML shell instantly from the edge while streaming dynamic personalized holes in the same request.",
    analogy: "Like a pre-printed concert ticket with a blank spot where your seat number is stamped live at the gate.",
    whenBuilt: "Static Shell + Dynamic Stream",
    seo: "Great",
    freshness: "Shell Static / Holes Live",
    jsPayload: "Minimal",
    metrics: {
      ttfb: 12,
      fcp: 15,
      tti: 30,
      jsBundle: 28,
      ttfbLabel: "Instant (Edge shell)",
      fcpLabel: "Instant",
      ttiLabel: "Fast",
      jsLabel: "Tiny",
    },
    steps: [
      {
        phase: "edge",
        label: "1. Instant Static Shell",
        detail: "CDN edge serves the pre-rendered layout, nav, and static product info at ~15ms.",
        activeNodes: ["cdn", "browser"],
        packetLabel: "Static Shell (0ms wait)",
      },
      {
        phase: "server",
        label: "2. Stream Dynamic Holes",
        detail: "In parallel, origin server resolves user cart, auth, or live price inside <Suspense>.",
        activeNodes: ["server", "db"],
        packetLabel: "Live User Data",
      },
      {
        phase: "browser",
        label: "3. Seamless Single-Request Fill",
        detail: "Dynamic chunks stream into the page—no extra client-side waterfall needed.",
        activeNodes: ["server", "browser"],
        packetLabel: "Dynamic Holes Filled",
      },
    ],
    visualBlocks: [
      { label: "Static Edge Shell", tone: "shell" },
      { label: "Live Cart / Auth Stream", tone: "stream" },
      { label: "Interactive UI", tone: "interactive" },
    ],
    pros: [
      "Static TTFB speed + dynamic per-user personalization",
      "Single HTTP request (no client-side fetch waterfall)",
      "No need to choose 'all static' or 'all dynamic' per route",
    ],
    cons: [
      "Requires careful <Suspense> boundary placement",
      "Newer pattern mostly tied to modern frameworks (e.g., Next.js)",
    ],
    bestFor: ["E-commerce (static product + live cart)", "Marketing pages with logged-in nav", "SaaS storefronts"],
  },
  {
    id: "islands",
    name: "Islands Architecture",
    shortName: "Islands",
    badge: "Isolated JS",
    tagline:
      "Ships 100% static HTML for the page, and hydrates only small, independent interactive widgets ('islands').",
    analogy: "Like a calm ocean of static text with a few solar-powered interactive islands that boot independently.",
    whenBuilt: "Static HTML + Isolated JS",
    seo: "Great",
    freshness: "Build or SSR",
    jsPayload: "Ultra-Low",
    metrics: {
      ttfb: 14,
      fcp: 16,
      tti: 20,
      jsBundle: 18,
      ttfbLabel: "Instant",
      fcpLabel: "Instant",
      ttiLabel: "Near Instant",
      jsLabel: "Ultra-Low",
    },
    steps: [
      {
        phase: "edge",
        label: "1. Deliver Pure Static HTML",
        detail: "90% of the page (headers, articles, footers) has zero JavaScript attached.",
        activeNodes: ["cdn", "browser"],
        packetLabel: "Static HTML",
      },
      {
        phase: "browser",
        label: "2. Lazy-Hydrate Islands",
        detail: "Only interactive widgets (carousel, search bar) load JS—often only when visible or idle.",
        activeNodes: ["browser"],
        packetLabel: "Island JS (onVisible)",
      },
    ],
    visualBlocks: [
      { label: "Static HTML Ocean (0 JS)", tone: "zero-js" },
      { label: "Island 1 (Carousel)", tone: "interactive" },
      { label: "Island 2 (Search)", tone: "interactive" },
    ],
    pros: [
      "Tiny JS footprint and blazing-fast Lighthouse scores",
      "Can mix frameworks (e.g., React + Svelte islands) on one page",
      "Unused widgets below the fold never even download JS",
    ],
    cons: [
      "Sharing state across separate islands requires external stores/events",
      "Less natural for highly interconnected full-screen SPAs",
    ],
    bestFor: ["Docs & blogs (Astro)", "Content & marketing sites", "Editorial media"],
  },
  {
    id: "resumability",
    name: "Resumability",
    shortName: "Resumable",
    badge: "0 Hydration",
    tagline:
      "Serializes app state and event listeners into HTML on the server so the browser resumes instantly with zero hydration.",
    analogy: "Like saving a video game checkpoint on the server and pressing 'Continue' in the browser without replaying the intro.",
    whenBuilt: "Server + Serialized State",
    seo: "Great",
    freshness: "Real-time or Cached",
    jsPayload: "O(1) Lazy",
    metrics: {
      ttfb: 22,
      fcp: 20,
      tti: 16,
      jsBundle: 12,
      ttfbLabel: "Fast",
      fcpLabel: "Fast",
      ttiLabel: "Instant (No Hydration)",
      jsLabel: "O(1) Tiny",
    },
    steps: [
      {
        phase: "server",
        label: "1. Render & Serialize State",
        detail: "Server renders HTML and embeds serialized state + handler pointers in attributes.",
        activeNodes: ["server", "db"],
        packetLabel: "HTML + State JSON",
      },
      {
        phase: "browser",
        label: "2. Ready Immediately (No Hydration)",
        detail: "Browser paints HTML and registers a tiny (~1 KB) global event listener—no component tree re-run.",
        activeNodes: ["server", "browser"],
        packetLabel: "O(1) Boot",
      },
      {
        phase: "browser",
        label: "3. Lazy-Load Handler on Click",
        detail: "Only when the user clicks a button does the browser fetch that single handler's JS chunk.",
        activeNodes: ["browser"],
        packetLabel: "Fetch onClick.js",
      },
    ],
    visualBlocks: [
      { label: "HTML + Serialized State", tone: "zero-js" },
      { label: "1 KB Global Listener", tone: "shell" },
      { label: "Lazy JS on Interaction", tone: "interactive" },
    ],
    pros: [
      "Eliminates hydration bottleneck completely (O(1) startup time)",
      "App startup speed stays flat even as the page grows huge",
      "Instant interactivity on low-end mobile devices",
    ],
    cons: [
      "Requires specialized framework & compiler (e.g., Qwik)",
      "Smaller ecosystem compared to React/Next.js",
    ],
    bestFor: ["Huge e-commerce storefronts", "Mobile-first web apps", "Performance-critical sites"],
  },
];

const ARCH_NODES: Array<{
  id: ArchNodeId;
  label: string;
  sub: string;
  icon: typeof Laptop;
}> = [
  { id: "browser", label: "Browser", sub: "User Device", icon: Laptop },
  { id: "cdn", label: "CDN / Edge", sub: "Global PoP", icon: Globe },
  { id: "server", label: "Origin Server", sub: "Compute / SSR", icon: Server },
  { id: "db", label: "Database / API", sub: "Source of Truth", icon: Database },
];

function blockToneClass(tone: VisualBlock["tone"]) {
  switch (tone) {
    case "shell":
      return "border-sky-500/40 bg-sky-500/10 text-sky-300";
    case "js":
      return "border-amber-500/40 bg-amber-500/10 text-amber-300";
    case "data":
      return "border-violet-500/40 bg-violet-500/10 text-violet-300";
    case "stream":
      return "border-cyan-500/40 bg-cyan-500/10 text-cyan-300";
    case "zero-js":
      return "border-emerald-500/40 bg-emerald-500/10 text-emerald-300";
    case "interactive":
      return "border-emerald-400/60 bg-emerald-500/15 text-emerald-200 font-medium";
  }
}

export function RenderingVisualizer() {
  const [selectedId, setSelectedId] = React.useState<RenderingMethodId>("ssr");
  const [activeStepIdx, setActiveStepIdx] = React.useState<number>(0);
  const [isPlaying, setIsPlaying] = React.useState<boolean>(false);

  const method = React.useMemo(
    () => RENDERING_METHODS.find((m) => m.id === selectedId) ?? RENDERING_METHODS[0],
    [selectedId]
  );

  const selectMethod = (id: RenderingMethodId) => {
    setSelectedId(id);
    setActiveStepIdx(0);
    setIsPlaying(false);
  };

  // Auto-advance step animation when playing
  React.useEffect(() => {
    if (!isPlaying) return;
    if (activeStepIdx >= method.steps.length - 1) {
      const doneTimer = setTimeout(() => setIsPlaying(false), 1200);
      return () => clearTimeout(doneTimer);
    }
    const timer = setTimeout(() => {
      setActiveStepIdx((prev) => prev + 1);
    }, 1300);
    return () => clearTimeout(timer);
  }, [isPlaying, activeStepIdx, method.steps.length]);

  const handlePlay = () => {
    setActiveStepIdx(0);
    setIsPlaying(true);
  };

  const currentStep = method.steps[activeStepIdx] ?? method.steps[0];

  return (
    <div className="space-y-6">
      {/* Method Selector Pills */}
      <div className="flex flex-wrap gap-2">
        {RENDERING_METHODS.map((item) => {
          const isSelected = item.id === selectedId;
          return (
            <Button
              key={item.id}
              variant={isSelected ? "default" : "outline"}
              size="sm"
              onClick={() => selectMethod(item.id)}
              className="gap-2 cursor-pointer"
            >
              <span>{item.shortName}</span>
              <Badge
                variant={isSelected ? "secondary" : "outline"}
                className="text-[10px] px-1.5 py-0"
              >
                {item.badge}
              </Badge>
            </Button>
          );
        })}
      </div>

      {/* Main Hero Explanation + Interactive Diagram */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Interactive Architecture & Packet Flow */}
        <Card className="lg:col-span-7">
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="text-lg flex items-center gap-2">
                  {method.name}
                  <Badge variant="outline" className="font-mono text-xs">
                    {method.shortName}
                  </Badge>
                </CardTitle>
                <CardDescription className="mt-1">
                  {method.tagline}
                </CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  onClick={handlePlay}
                  disabled={isPlaying}
                  className="gap-1.5 cursor-pointer"
                >
                  <Play className="size-3.5" />
                  {isPlaying ? "Simulating..." : "Simulate"}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setIsPlaying(false);
                    setActiveStepIdx(0);
                  }}
                  aria-label="Reset simulation"
                  className="cursor-pointer"
                >
                  <RotateCcw className="size-3.5" />
                </Button>
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-5">
            {/* Simple Analogy Banner */}
            <div className="rounded-lg border bg-muted/40 px-3.5 py-2.5 text-xs text-muted-foreground flex items-start gap-2">
              <Sparkles className="size-4 text-amber-400 shrink-0 mt-0.5" />
              <span>
                <strong className="text-foreground">Mental Model: </strong>
                {method.analogy}
              </span>
            </div>

            {/* 4-Node Architecture Flow Diagram */}
            <div className="rounded-xl border bg-background/60 p-4 space-y-4">
              <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                <span className="uppercase tracking-wider font-medium">
                  Live Request Path
                </span>
                {currentStep.packetLabel && (
                  <Badge variant="secondary" className="font-mono text-[11px]">
                    {currentStep.packetLabel}
                  </Badge>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {ARCH_NODES.map((node) => {
                  const Icon = node.icon;
                  const isActive = currentStep.activeNodes.includes(node.id);
                  return (
                    <motion.div
                      key={node.id}
                      animate={{
                        scale: isActive ? 1.03 : 1,
                        opacity: isActive ? 1 : 0.45,
                      }}
                      transition={{ duration: 0.25 }}
                      className={`rounded-xl border p-3 flex flex-col items-center text-center gap-1.5 transition-colors ${
                        isActive
                          ? "border-cyan-500/70 bg-cyan-500/10 shadow-sm"
                          : "border-border bg-card"
                      }`}
                    >
                      <div
                        className={`size-8 rounded-lg border flex items-center justify-center ${
                          isActive
                            ? "border-cyan-400/50 bg-cyan-500/20 text-cyan-300"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        <Icon className="size-4" />
                      </div>
                      <div className="text-xs font-semibold">{node.label}</div>
                      <div className="text-[10px] text-muted-foreground">
                        {node.sub}
                      </div>
                    </motion.div>
                  );
                })}
              </div>

              {/* Clickable Step Timeline */}
              <div className="space-y-2 pt-1">
                {method.steps.map((step, idx) => {
                  const isCurrent = idx === activeStepIdx;
                  const isPast = idx < activeStepIdx;
                  return (
                    <button
                      key={step.label}
                      type="button"
                      onClick={() => {
                        setIsPlaying(false);
                        setActiveStepIdx(idx);
                      }}
                      className={`w-full text-left rounded-lg border px-3 py-2 transition-colors cursor-pointer ${
                        isCurrent
                          ? "border-cyan-500/60 bg-cyan-500/10"
                          : isPast
                          ? "border-emerald-500/30 bg-emerald-500/5 opacity-85"
                          : "border-border/60 bg-card/50 opacity-65 hover:opacity-100"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold">
                          {step.label}
                        </span>
                        <Badge
                          variant="outline"
                          className="text-[10px] uppercase tracking-wider"
                        >
                          {step.phase}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {step.detail}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Browser Payload Visualisation */}
            <div className="space-y-2">
              <div className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                <Layers className="size-3.5" />
                What arrives in the browser (sequence):
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {method.visualBlocks.map((block, idx) => (
                  <React.Fragment key={block.label}>
                    <motion.div
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.05 }}
                      className={`rounded-md border px-2.5 py-1 text-xs ${blockToneClass(
                        block.tone
                      )}`}
                    >
                      {block.label}
                    </motion.div>
                    {idx < method.visualBlocks.length - 1 && (
                      <span className="text-xs text-muted-foreground">→</span>
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Right: Speed Waterfall & Trade-offs */}
        <div className="lg:col-span-5 space-y-6">
          {/* Performance Waterfall */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Clock className="size-4 text-cyan-400" />
                Speed & Payload Profile
              </CardTitle>
              <CardDescription>
                Shorter bars mean faster load or lighter browser work.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3.5">
              {[
                {
                  label: "TTFB (First Byte)",
                  value: method.metrics.ttfb,
                  text: method.metrics.ttfbLabel,
                  color: "bg-sky-500",
                },
                {
                  label: "FCP (Visible UI)",
                  value: method.metrics.fcp,
                  text: method.metrics.fcpLabel,
                  color: "bg-cyan-500",
                },
                {
                  label: "TTI (Clickable)",
                  value: method.metrics.tti,
                  text: method.metrics.ttiLabel,
                  color: "bg-emerald-500",
                },
                {
                  label: "Client JS Bundle",
                  value: method.metrics.jsBundle,
                  text: method.metrics.jsLabel,
                  color: "bg-amber-500",
                },
              ].map((bar) => (
                <div key={bar.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium">{bar.label}</span>
                    <span className="text-muted-foreground font-mono text-[11px]">
                      {bar.text}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                    <motion.div
                      key={`${method.id}-${bar.label}`}
                      initial={{ width: 0 }}
                      animate={{ width: `${bar.value}%` }}
                      transition={{ duration: 0.4, ease: "easeOut" }}
                      className={`h-full rounded-full ${bar.color}`}
                    />
                  </div>
                </div>
              ))}

              <div className="grid grid-cols-3 gap-2 pt-2 border-t text-center">
                <div className="rounded-lg bg-muted/40 p-2">
                  <div className="text-[10px] text-muted-foreground">SEO</div>
                  <div className="text-xs font-semibold mt-0.5">
                    {method.seo}
                  </div>
                </div>
                <div className="rounded-lg bg-muted/40 p-2">
                  <div className="text-[10px] text-muted-foreground">
                    Freshness
                  </div>
                  <div className="text-xs font-semibold mt-0.5 truncate">
                    {method.freshness}
                  </div>
                </div>
                <div className="rounded-lg bg-muted/40 p-2">
                  <div className="text-[10px] text-muted-foreground">
                    JS Cost
                  </div>
                  <div className="text-xs font-semibold mt-0.5">
                    {method.jsPayload}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Pros / Cons / Best For */}
          <AnimatePresence mode="wait">
            <motion.div
              key={method.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
            >
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Zap className="size-4 text-emerald-400" />
                    Trade-offs & When to Use
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 text-xs">
                  <div>
                    <div className="font-semibold text-emerald-400 mb-1">
                      Pros
                    </div>
                    <ul className="space-y-1 text-muted-foreground list-disc pl-4">
                      {method.pros.map((p) => (
                        <li key={p}>{p}</li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <div className="font-semibold text-rose-400 mb-1">Cons</div>
                    <ul className="space-y-1 text-muted-foreground list-disc pl-4">
                      {method.cons.map((c) => (
                        <li key={c}>{c}</li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <div className="font-semibold text-sky-400 mb-1.5">
                      Best For
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {method.bestFor.map((useCase) => (
                        <Badge key={useCase} variant="secondary">
                          {useCase}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Quick Comparison Matrix */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Cpu className="size-4 text-sky-400" />
            All 9 Rendering Methods at a Glance
          </CardTitle>
          <CardDescription>
            Click any row to inspect its interactive flow diagram above.
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b text-left text-muted-foreground">
                <th className="py-2 pr-4 font-medium">Method</th>
                <th className="py-2 pr-4 font-medium">Where HTML is Built</th>
                <th className="py-2 pr-4 font-medium">TTFB</th>
                <th className="py-2 pr-4 font-medium">Client JS</th>
                <th className="py-2 pr-4 font-medium">SEO</th>
                <th className="py-2 font-medium">Best Used For</th>
              </tr>
            </thead>
            <tbody>
              {RENDERING_METHODS.map((row) => {
                const isSelected = row.id === selectedId;
                return (
                  <tr
                    key={row.id}
                    onClick={() => selectMethod(row.id)}
                    className={`border-b last:border-0 cursor-pointer transition-colors ${
                      isSelected
                        ? "bg-cyan-500/10"
                        : "hover:bg-muted/40"
                    }`}
                  >
                    <td className="py-2.5 pr-4 font-semibold whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <span>{row.shortName}</span>
                        <span className="text-muted-foreground font-normal hidden sm:inline">
                          ({row.name})
                        </span>
                      </div>
                    </td>
                    <td className="py-2.5 pr-4 text-muted-foreground">
                      {row.whenBuilt}
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-[11px]">
                      {row.metrics.ttfbLabel}
                    </td>
                    <td className="py-2.5 pr-4">{row.jsPayload}</td>
                    <td className="py-2.5 pr-4">
                      <Badge
                        variant={row.seo === "Weak" ? "outline" : "secondary"}
                        className="text-[10px]"
                      >
                        {row.seo}
                      </Badge>
                    </td>
                    <td className="py-2.5 text-muted-foreground">
                      {row.bestFor[0]}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
