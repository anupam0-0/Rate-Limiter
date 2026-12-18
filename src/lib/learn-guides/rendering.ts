import type { LearnGuide } from "./types";

export const RENDERING_GUIDES: Record<string, LearnGuide> = {
  "/rendering": {
    heading: "Frontend Rendering Methods — How HTML & JS Reach the User",
    paragraphs: [
      "Every frontend framework answers two questions: where is HTML created (build time, server, or browser) and how much JavaScript does the browser need to make it interactive?",
      "Classic SPAs (CSR) push all work to the browser, while SSG and ISR pre-build HTML at the edge. Modern patterns like Streaming SSR, RSC, PPR, Islands, and Resumability shrink the JavaScript cost and eliminate the wait between seeing a page and clicking it.",
    ],
    bullets: [
      {
        label: "TTFB (Time to First Byte)",
        detail: "How fast the browser receives the first byte of HTML from the CDN or server.",
      },
      {
        label: "FCP (First Contentful Paint)",
        detail: "When the user first sees real content on screen.",
      },
      {
        label: "TTI (Time to Interactive)",
        detail: "When JavaScript finishes hydrating (or resuming) and buttons actually respond to clicks.",
      },
    ],
    howToRead: [
      {
        label: "Method Pills",
        detail: "Switch between any of the 9 rendering methods or click a row in the comparison table.",
      },
      {
        label: "Simulate Button",
        detail: "Watch the request travel across Browser, CDN/Edge, Origin Server, and Database step by step.",
      },
      {
        label: "Waterfall Bars",
        detail: "Compare TTFB, FCP, TTI, and Client JS size—shorter bars mean faster or lighter delivery.",
      },
    ],
  },
};
