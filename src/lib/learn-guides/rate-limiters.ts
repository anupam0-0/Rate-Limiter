import type { LearnGuide } from "./types";

export const RATE_LIMITER_GUIDES: Record<string, LearnGuide> = {
  "/rate-limit": {
    heading: "What is Rate Limiting?",
    paragraphs: [
      "Rate limiting controls how many requests a client can send to an API within a given time. Without it, a single noisy user or bot can exhaust your CPU, database connections, or downstream quotas.",
      "Different algorithms trade off memory usage, burst tolerance, and boundary accuracy.",
    ],
    flowHeading: "The 5 Algorithms (Compared)",
    flowIntro: "Incoming burst of 6 requests (limit = 5):",
    flowItems: [
      {
        title: "1. Token Bucket (Burst-friendly)",
        body: "   Bucket holds 5 tokens, refills at steady rate\n   6 requests arrive ──► 5 allowed (bucket=0) + 1 rejected (429)",
      },
      {
        title: "2. Leaky Bucket (Smooth outflow)",
        body: "   Queue holds 5 requests, drains at fixed rate\n   6 requests arrive ──► 5 queued/drained smoothly + 1 overflow (429)",
      },
      {
        title: "3. Fixed Window Counter (Fastest, boundary spike risk)",
        body: "   [00:00–00:10] counter = 5 ──► reset at 00:10 ──► [00:10–00:20] counter = 5\n   Boundary burst: 5 at 00:09 + 5 at 00:10 = 10 in 2 seconds!",
      },
      {
        title: "4. Sliding Window Log (Exact, higher memory)",
        body: "   Stores timestamp of each allowed request, prunes older than window\n   Count(now - window .. now) < limit ──► exact, zero boundary spikes",
      },
      {
        title: "5. Sliding Window Counter (Exact-ish, O(1) memory)",
        body: "   weighted = prevCount * overlap% + currCount\n   Approximates sliding window using just 2 counters",
      },
    ],
    tableHeading: "Trade-off Summary",
    table: {
      headers: ["Algorithm", "Memory", "Bursts", "Boundary Accuracy"],
      rows: [
        ["Token Bucket", "O(1)", "Allows bursts up to capacity", "Smooth refill"],
        ["Leaky Bucket", "O(1) / O(N)", "Smooths bursts to constant rate", "Constant drain"],
        ["Fixed Window", "O(1)", "Allows 2x burst across edge", "Edge spike possible"],
        ["Sliding Log", "O(N) timestamps", "Strictly capped", "100% exact"],
        ["Sliding Counter", "O(1) (2 counters)", "Strictly capped", "Very close approximation"],
      ],
    },
    howToRead: [
      { label: "Send 1x / Burst", detail: "Fire requests to watch all 5 algorithms decide 200 OK vs 429 Too Many Requests side by side." },
      { label: "Green vs Red", detail: "Green means allowed; red (429) means the limiter rejected the request." },
    ],
  },
  "/token-bucket": {
    heading: "What is Token Bucket?",
    paragraphs: [
      "Token Bucket is the most widely used rate limiter (used by AWS API Gateway, Stripe, and Envoy). A bucket holds up to capacity tokens and refills at a steady rate.",
      "Each incoming request consumes 1 token. If tokens are available, the request is allowed; if the bucket is empty, the request is rejected with 429.",
    ],
    flowHeading: "How Token Bucket Works",
    flowIntro: "Capacity = 5 tokens, Refill = 1 token/sec:",
    flowItems: [
      {
        title: "1. Steady traffic (1 req/sec)",
        body: "   Refill adds 1 token ──► Request takes 1 token ──► 200 OK (always stays healthy)",
      },
      {
        title: "2. Sudden burst (5 requests at once)",
        body: "   Bucket full (5) ──► 5 requests allowed immediately ──► Bucket=0 ──► 6th gets 429",
      },
    ],
    howToRead: [
      { label: "Bucket Level", detail: "Shows remaining tokens available for immediate bursts." },
      { label: "Capacity & Refill Rate", detail: "Higher capacity allows larger bursts; higher refill rate recovers faster." },
    ],
  },
  "/leaky-bucket": {
    heading: "What is Leaky Bucket?",
    paragraphs: [
      "Leaky Bucket models a queue that drains at a constant, predictable rate—like water dripping from a hole at the bottom of a bucket.",
      "Unlike Token Bucket, it does not allow bursts to pass straight through to your backend; instead, bursts fill the queue and are smoothed out over time.",
    ],
    flowHeading: "How Leaky Bucket Works",
    flowIntro: "Queue capacity = 5, Drain rate = 1 req/sec:",
    flowItems: [
      {
        title: "1. Burst arrives (5 requests)",
        body: "   Queue fills: [1, 2, 3, 4, 5] ──► Drains 1/sec smoothly to backend",
      },
      {
        title: "2. Queue full (6th request)",
        body: "   Bucket overflows ──► Request rejected immediately with 429",
      },
    ],
    howToRead: [
      { label: "Queue Fill", detail: "Shows how full the bucket is before overflow (429) occurs." },
      { label: "Leak / Drain Rate", detail: "Controls how fast queued requests leave the bucket." },
    ],
  },
  "/fixed-window": {
    heading: "What is Fixed Window Counter?",
    paragraphs: [
      "Fixed Window divides time into discrete, fixed-size buckets (e.g., 10-second windows) and keeps a single integer counter per window.",
      "It is ultra-fast and uses O(1) memory, but has a classic flaw: a client can send a full limit at the end of window 1 and another full limit at the start of window 2.",
    ],
    flowHeading: "The Boundary Spike Problem",
    flowIntro: "Limit = 5 requests per 10s window:",
    flowItems: [
      {
        title: "1. Normal window",
        body: "   [00:00..00:10] ──► 5 allowed ──► 6th rejected (429) ──► resets at 00:10",
      },
      {
        title: "2. Boundary burst (2x traffic)",
        body: "   5 reqs at 00:09 + 5 reqs at 00:10 = 10 reqs in 2 seconds!",
      },
    ],
    howToRead: [
      { label: "Window Timer", detail: "Shows when the current window resets back to 0." },
      { label: "Counter", detail: "Tracks requests used in the active window." },
    ],
  },
  "/sliding-window-log": {
    heading: "What is Sliding Window Log?",
    paragraphs: [
      "Sliding Window Log stores the exact timestamp of every allowed request in a sorted list (often a Redis Sorted Set).",
      "On each new request, timestamps older than (now - windowSize) are evicted. If the remaining log size is below the limit, the request is allowed. Zero boundary spikes, at the cost of O(N) memory.",
    ],
    flowHeading: "How Sliding Log Works",
    flowIntro: "Window = 10s, Limit = 3:",
    flowItems: [
      {
        title: "1. Request arrives at t = 12s",
        body: "   Log: [t=1s, t=5s, t=9s] ──► Prune < 2s (drop t=1s) ──► Remaining = 2 < 3 ──► 200 OK",
      },
      {
        title: "2. Next request at t = 12.1s",
        body: "   Log: [t=5s, t=9s, t=12s] ──► Count = 3 == Limit ──► 429 Too Many Requests",
      },
    ],
    howToRead: [
      { label: "Timestamp Log", detail: "Each dot/entry is an active request timestamp inside the rolling window." },
      { label: "Automatic Pruning", detail: "Watch old timestamps expire continuously rather than all at once." },
    ],
  },
  "/sliding-window-counter": {
    heading: "What is Sliding Window Counter?",
    paragraphs: [
      "Sliding Window Counter blends Fixed Window's O(1) memory with Sliding Log's smoothness. It keeps only two counters: the previous window's count and the current window's count.",
      "The effective count is weighted by how much of the previous window overlaps the rolling window.",
    ],
    flowHeading: "The Weighted Formula",
    flowIntro: "Window = 10s, Limit = 10, currently 30% into current window (70% overlap with previous):",
    flowItems: [
      {
        title: "Weighted Calculation",
        body: "   prevCount = 8, currCount = 3\n   estimated = (8 * 0.70) + 3 = 8.6 < 10 ──► 200 OK",
      },
    ],
    howToRead: [
      { label: "Previous vs Current Window", detail: "See how the previous window's weight shrinks as time advances." },
      { label: "Estimated Count", detail: "Combines both windows to prevent boundary spikes with only 2 integers." },
    ],
  },
};
