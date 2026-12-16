import { RateLimitPlayground } from "@/components/rate-limit-playground";

export default function SlidingWindowCounterPage() {
  return (
    <RateLimitPlayground
      algorithm="sliding-window-counter"
      pros={[
        "O(1) memory — stores only two integers (previous and current window counts).",
        "Eliminates the Fixed Window boundary spike using overlap weighting.",
        "Near-exact accuracy (~99.9% in production benchmarks like Cloudflare).",
      ]}
      cons={[
        "Assumes requests in the previous window were evenly distributed (an approximation).",
        "Slightly more complex math than Fixed Window.",
      ]}
    />
  );
}
