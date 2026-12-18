import type { LearnGuide } from "./types";

export const LOAD_BALANCER_GUIDES: Record<string, LearnGuide> = {
  "/load-balancing": {
    heading: "What is Load Balancing?",
    paragraphs: [
      "A load balancer sits in front of multiple backend servers and distributes incoming requests across healthy instances so no single server gets overwhelmed.",
      "If a server fails health checks, the load balancer automatically routes around it (and returns 503 if all servers are down).",
    ],
    tableHeading: "The 5 Algorithms (Compared)",
    table: {
      headers: ["Algorithm", "How It Picks a Server", "Best For"],
      rows: [
        ["Round Robin", "Cycles 1 -> 2 -> 3 -> 4 in order", "Uniform servers & similar request costs"],
        ["Weighted RR", "Sends more traffic to higher-weight servers", "Mixed hardware (e.g., 2x CPU instances)"],
        ["Least Connections", "Picks server with fewest active requests", "Variable request durations (slow DB/AI calls)"],
        ["IP Hash", "Hashes client IP to a fixed server", "Session stickiness / local in-memory state"],
        ["Random / P2C", "Picks 2 random servers, chooses less busy one", "Stateless distributed LBs (avoids herd effects)"],
      ],
    },
    howToRead: [
      { label: "Toggle Server Health", detail: "Click any server to mark it DOWN and watch traffic reroute automatically." },
      { label: "Request Counters", detail: "Compare how evenly or proportionally each algorithm distributes load." },
    ],
  },
  "/load-balancing/round-robin": {
    heading: "What is Round Robin?",
    paragraphs: [
      "Round Robin is the simplest load-balancing algorithm: it maintains a rotating pointer and sends each new request to the next healthy server in sequence.",
      "It works great when all servers have identical capacity and requests take roughly the same time.",
    ],
    flowHeading: "How Round Robin Routes",
    flowItems: [
      {
        title: "Sequential Rotation",
        body: "   Req 1 -> Server 1\n   Req 2 -> Server 2\n   Req 3 -> Server 3\n   Req 4 -> Server 4 (wraps back to Server 1)",
      },
    ],
    howToRead: [
      { label: "Active Pointer", detail: "Watch the highlight step clockwise through healthy servers." },
      { label: "Unhealthy Skip", detail: "Mark a server down to see Round Robin skip over it." },
    ],
  },
  "/load-balancing/weighted-round-robin": {
    heading: "What is Weighted Round Robin?",
    paragraphs: [
      "When servers have different sizes (e.g., one 8-core machine and three 2-core machines), plain Round Robin overloads the smaller servers.",
      "Smooth Weighted Round Robin assigns each server a weight and interleaves requests proportionally—avoiding bursts of consecutive hits to the heaviest server.",
    ],
    flowHeading: "Proportional Distribution",
    flowItems: [
      {
        title: "Weights: S1=4, S2=2, S3=1, S4=1",
        body: "   Out of 8 requests: S1 gets 4, S2 gets 2, S3 gets 1, S4 gets 1 (interleaved smoothly)",
      },
    ],
    howToRead: [
      { label: "Weight Sliders / Badges", detail: "Adjust weights and send a burst to verify traffic matches the ratio." },
    ],
  },
  "/load-balancing/least-connections": {
    heading: "What is Least Connections?",
    paragraphs: [
      "Round Robin doesn't know if Server 1 is stuck on slow 5-second queries while Server 2 is idle. Least Connections checks how many active in-flight requests each server currently has and picks the least busy one.",
    ],
    flowHeading: "Dynamic Queue-Aware Routing",
    flowItems: [
      {
        title: "Routing Decision",
        body: "   S1: 4 active | S2: 1 active | S3: 3 active\n   New request ──► routed to S2 (fewest active connections)",
      },
    ],
    howToRead: [
      { label: "Active Connections", detail: "Simulate slow requests and watch new traffic avoid congested servers." },
    ],
  },
  "/load-balancing/ip-hash": {
    heading: "What is IP Hash?",
    paragraphs: [
      "IP Hash computes hash(clientIP) % serverCount so the same client IP consistently lands on the same backend server—useful for sticky sessions or warm per-node caches.",
      "Note the classic flaw: if a server goes down or is added, % N shifts almost every client to a different server (which Consistent Hashing solves).",
    ],
    flowHeading: "Deterministic Client Mapping",
    flowItems: [
      {
        title: "Sticky Mapping",
        body: "   192.168.1.10 ──► hash % 4 = 1 ──► always Server 2 (until cluster size changes)",
      },
    ],
    howToRead: [
      { label: "Client IP Input", detail: "Send multiple requests with the same IP to confirm stickiness, then change IP." },
    ],
  },
  "/load-balancing/random": {
    heading: "What is Random / Power of Two Choices (P2C)?",
    paragraphs: [
      "Pure Random picks any healthy server uniformly—simple, stateless, and requires zero coordination across multiple load balancer nodes.",
      "Power of Two Choices (P2C) improves on pure random by sampling 2 random servers and picking the one with fewer active connections, dramatically reducing tail latency.",
    ],
    flowHeading: "P2C vs Pure Random",
    flowItems: [
      {
        title: "Power of Two Choices",
        body: "   Pick 2 random: [S1 (5 active), S3 (1 active)] ──► Route to S3",
      },
    ],
    howToRead: [
      { label: "Send Burst", detail: "Compare load spread under Random vs P2C mode." },
    ],
  },
};
