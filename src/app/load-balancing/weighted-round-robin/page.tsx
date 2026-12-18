import { LBPlayground } from "@/components/lb-playground";

export default function WeightedRoundRobinPage() {
  return (
    <LBPlayground
      algorithm="weighted-round-robin"
      pros={[
        "Matches traffic share to heterogeneous server sizes (e.g. 4-core vs 1-core).",
        "Smooth WRR interleaves requests instead of sending all weight-4 requests back-to-back.",
        "Great for gradual canary rollouts (e.g. weight 1 vs weight 9).",
      ]}
      cons={[
        "Weights are static — doesn't automatically react to real-time CPU or latency spikes.",
        "Requires manual tuning as cluster capacity changes.",
      ]}
    />
  );
}
