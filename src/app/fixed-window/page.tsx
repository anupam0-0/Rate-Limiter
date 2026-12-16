import { RateLimitPlayground } from "@/components/rate-limit-playground";

export default function FixedWindowPage() {
  return (
    <RateLimitPlayground
      algorithm="fixed-window"
      pros={[
        "Simplest to implement — a single counter + TTL (e.g., Redis INCR + EXPIRE).",
        "O(1) time and O(1) memory per key.",
        "Predictable reset timestamp for clients.",
      ]}
      cons={[
        "Boundary burst problem: up to 2× the limit can pass across adjacent window edges.",
        "Traffic tends to cluster right after each window reset.",
      ]}
    />
  );
}
