import { RateLimitPlayground } from "@/components/rate-limit-playground";

export default function TokenBucketPage() {
  return (
    <RateLimitPlayground
      algorithm="token-bucket"
      pros={[
        "Allows short bursts up to bucket capacity without penalizing idle users.",
        "O(1) time and O(1) memory per key — stores only token count and last refill timestamp.",
        "Easy to tune separate burst capacity and sustained average rate.",
      ]}
      cons={[
        "Requires atomic read-modify-write (e.g., Redis Lua script) in distributed setups.",
        "Large burst capacity can briefly spike downstream services.",
      ]}
    />
  );
}
