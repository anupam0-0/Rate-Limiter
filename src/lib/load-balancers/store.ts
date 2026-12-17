import { LoadBalancerEngine } from "./engines";
import type { LoadBalancerId } from "./types";

const globalForLB = globalThis as unknown as {
  __loadBalancers?: Map<string, LoadBalancerEngine>;
};

const lbStore = globalForLB.__loadBalancers ?? new Map<string, LoadBalancerEngine>();
if (!globalForLB.__loadBalancers) {
  globalForLB.__loadBalancers = lbStore;
}

export function getLoadBalancer(
  algorithm: LoadBalancerId,
  clientKey = "playground"
): LoadBalancerEngine {
  const key = `${algorithm}:${clientKey}`;
  let lb = lbStore.get(key);
  if (!lb) {
    lb = new LoadBalancerEngine(algorithm);
    lbStore.set(key, lb);
  }
  return lb;
}

export function isValidLoadBalancer(value: string): value is LoadBalancerId {
  return (
    value === "round-robin" ||
    value === "weighted-round-robin" ||
    value === "least-connections" ||
    value === "ip-hash" ||
    value === "random"
  );
}
