import { RateLimitPlayground } from "@/components/rate-limit-playground";

export default function SlidingWindowLogPage() {
  return (
    <RateLimitPlayground
      algorithm="sliding-window-log"
      pros={[
        "100% accurate — no boundary spikes at any point in time.",
        "Fair enforcement across any rolling window.",
        "Provides exact Retry-After based on the oldest active timestamp.",
      ]}
      cons={[
        "O(limit) memory per key because every accepted timestamp must be stored.",
        "Higher CPU/memory cost at very high limits (e.g. 10,000 req/min).",
      ]}
    />
  );
}
