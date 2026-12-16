import { RateLimitPlayground } from "@/components/rate-limit-playground";

export default function LeakyBucketPage() {
  return (
    <RateLimitPlayground
      algorithm="leaky-bucket"
      pros={[
        "Smooths bursty traffic into a predictable, constant outflow rate.",
        "Protects downstream databases and third-party APIs from sudden spikes.",
        "O(1) memory per key when modeled via water-level + last-leak timestamp.",
      ]}
      cons={[
        "Recent requests wait behind older queued requests, adding latency.",
        "Does not reward idle users with burst credits like Token Bucket.",
      ]}
    />
  );
}
