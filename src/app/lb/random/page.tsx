import { LBPlayground } from "@/components/lb-playground";

export default function RandomLoadBalancerPage() {
  return (
    <LBPlayground
      algorithm="random"
      pros={[
        "Stateless and O(1) — works great across multiple independent load-balancer replicas.",
        "Power of Two Choices (P2C) achieves near-optimal load balance with only 2 samples.",
        "Avoids thundering-herd synchronization across distributed routers.",
      ]}
      cons={[
        "Pure uniform random can cause short-term imbalance at low request volumes.",
        "No session affinity for stateful backends.",
      ]}
    />
  );
}
