import type { LearnGuide } from "./types";

export const RESILIENCE_AND_PIPELINE_GUIDES: Record<string, LearnGuide> = {
  "/resilience/circuit-breaker": {
    heading: "What is a Circuit Breaker?",
    paragraphs: [
      "A Circuit Breaker prevents your service from repeatedly calling a failing downstream dependency (like a crashed database or payment API), failing fast instead of piling up timeouts.",
    ],
    flowHeading: "The 3 States (FSM)",
    flowItems: [
      {
        title: "1. CLOSED (Normal)",
        body: "   Requests pass through. If failures hit threshold ──► trips to OPEN",
      },
      {
        title: "2. OPEN (Fail Fast)",
        body: "   Requests immediately return 503 without calling downstream. After cooldown ──► HALF-OPEN",
      },
      {
        title: "3. HALF-OPEN (Probe)",
        body: "   Allows a test request: success ──► CLOSED | failure ──► back to OPEN",
      },
    ],
    howToRead: [
      { label: "Force Fail / Recover", detail: "Trip the breaker OPEN, wait for the cooldown, and watch HALF-OPEN probe recovery." },
    ],
  },
  "/resilience/consistent-hash": {
    heading: "What is Consistent Hashing?",
    paragraphs: [
      "Traditional modulo hashing (hash(key) % N) remaps almost every key when a node is added or removed. Consistent Hashing maps both servers (with virtual nodes) and keys onto a 0..360 degree ring.",
      "Each key walks clockwise to the first virtual node it encounters. Adding or removing a node only affects ~1/N of the keys.",
    ],
    flowHeading: "Clockwise Lookup Rule",
    flowItems: [
      {
        title: "Ring Placement",
        body: "   Key 'user:101' hashes to 142 deg ──► walks clockwise ──► hits Node B vnode at 165 deg",
      },
    ],
    howToRead: [
      { label: "Toggle Nodes & Shuffle", detail: "Toggle Node C off to see only Node C's keys move; click Shuffle Ring to re-seed vnode positions." },
    ],
  },
  "/resilience/retry-jitter": {
    heading: "What is Retry with Exponential Backoff & Jitter?",
    paragraphs: [
      "If 100 clients fail at the same time and all retry after the exact same fixed delay (e.g., 1s, 2s, 4s), they create synchronized retry waves that keep knocking the server back down.",
      "Adding random jitter spreads retries smoothly across time.",
    ],
    tableHeading: "Jitter Strategies",
    table: {
      headers: ["Strategy", "Formula", "Effect"],
      rows: [
        ["None / Fixed", "baseDelay", "Synchronized spikes"],
        ["Exponential", "min(cap, base * 2^attempt)", "Still synchronized across clients"],
        ["Full Jitter", "random(0, min(cap, base * 2^attempt))", "Best spread, lowest collision rate"],
        ["Equal Jitter", "half + random(0, half)", "Guarantees minimum wait + spread"],
        ["Decorrelated", "min(cap, random(base, prev * 3))", "Smooth, stateful progression"],
      ],
    },
    howToRead: [
      { label: "Timeline Chart", detail: "Compare tightly stacked retry spikes (Exponential) vs evenly spread dots (Full Jitter)." },
    ],
  },
  "/resilience/bulkhead": {
    heading: "What is Bulkhead Isolation?",
    paragraphs: [
      "Named after watertight compartments in a ship's hull: if one compartment floods, the rest of the ship stays afloat.",
      "Bulkhead limits concurrent requests per downstream pool (e.g., Auth, Search, Payments) so a slow Payments endpoint cannot consume all threads and take down Auth.",
    ],
    howToRead: [
      { label: "Pool Bars", detail: "Saturate one pool to 429 while verifying other pools remain unaffected." },
    ],
  },
  "/pipeline": {
    heading: "What is the End-to-End Request Pipeline?",
    paragraphs: [
      "Real-world distributed systems combine all of these patterns in sequence: Rate Limiter -> Cache -> Load Balancer -> Circuit Breaker -> Bulkhead + Retry -> Database.",
      "Use this playground to see how a single configuration change in one stage affects downstream load and latency.",
    ],
    flowHeading: "6-Stage Request Path",
    flowItems: [
      {
        title: "Full Request Lifecycle",
        body: "   Client ──► Rate Limiter (429?) ──► Cache (HIT?) ──► Load Balancer ──► Circuit Breaker ──► Bulkhead/Retry ──► DB",
      },
    ],
    howToRead: [
      { label: "Read 1x / Burst 8x / Write DB", detail: "Watch the animated trace and inspect which stage handled or stopped each request." },
      { label: "Request Key (item:A..E)", detail: "Switch keys to test cache evictions, hits, and invalidations." },
    ],
  },
};
