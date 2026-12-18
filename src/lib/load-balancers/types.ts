export type LoadBalancerId =
  | "round-robin"
  | "weighted-round-robin"
  | "least-connections"
  | "ip-hash"
  | "random";

export interface BackendServer {
  id: string;
  name: string;
  region: string;
  weight: number;
  healthy: boolean;
  activeConnections: number;
  totalRequests: number;
  lastAssignedAt: number | null;
}

export interface RouteDecision {
  allowed: boolean;
  algorithm: LoadBalancerId;
  serverId: string | null;
  serverName: string | null;
  reason: string;
  clientIp: string;
  timestamp: number;
  servers: BackendServer[];
}

export interface LoadBalancerMeta {
  id: LoadBalancerId;
  name: string;
  shortName: string;
  href: string;
  tagline: string;
  timeComplexity: string;
  sessionAffinity: string;
  healthAware: string;
  usedBy: string;
}

export const LOAD_BALANCERS: LoadBalancerMeta[] = [
  {
    id: "round-robin",
    name: "Round Robin",
    shortName: "Round Robin",
    href: "/load-balancing/round-robin",
    tagline:
      "Distributes requests sequentially across all healthy servers in equal rotation.",
    timeComplexity: "O(1)",
    sessionAffinity: "None",
    healthAware: "Skips unhealthy nodes",
    usedBy: "NGINX default, AWS ELB, DNS",
  },
  {
    id: "weighted-round-robin",
    name: "Weighted Round Robin",
    shortName: "Weighted RR",
    href: "/load-balancing/weighted-round-robin",
    tagline:
      "Smoothly distributes requests proportional to each server's configured capacity weight.",
    timeComplexity: "O(n)",
    sessionAffinity: "None",
    healthAware: "Skips unhealthy nodes",
    usedBy: "NGINX smooth WRR, HAProxy, Envoy",
  },
  {
    id: "least-connections",
    name: "Least Connections",
    shortName: "Least Conn",
    href: "/load-balancing/least-connections",
    tagline:
      "Routes each new request to the healthy backend with the fewest active in-flight connections.",
    timeComplexity: "O(n)",
    sessionAffinity: "None",
    healthAware: "Adapts to slow nodes",
    usedBy: "HAProxy, AWS ALB, Envoy",
  },
  {
    id: "ip-hash",
    name: "IP Hash",
    shortName: "IP Hash",
    href: "/load-balancing/ip-hash",
    tagline:
      "Deterministically maps a client IP to the same healthy backend for sticky sessions.",
    timeComplexity: "O(1)",
    sessionAffinity: "Sticky per IP",
    healthAware: "Re-hashes on failure",
    usedBy: "NGINX ip_hash, Stateful caches",
  },
  {
    id: "random",
    name: "Random / Power of 2",
    shortName: "Random / P2C",
    href: "/load-balancing/random",
    tagline:
      "Picks randomly—or samples two servers and picks the less-loaded one (Power of Two Choices).",
    timeComplexity: "O(1)",
    sessionAffinity: "None",
    healthAware: "Skips unhealthy nodes",
    usedBy: "Envoy, Linkerd, Netflix Ribbon",
  },
];
