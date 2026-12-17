import { CachePlayground } from "@/components/cache-playground";

export default function ClockCachePage() {
  return (
    <CachePlayground
      algorithm="clock"
      pros={[
        "Approximates LRU with a single reference bit per slot — no pointer chasing.",
        "No lock contention on cache hits (just sets refBit = 1).",
        "Widely used in OS kernels and database buffer pools.",
      ]}
      cons={[
        "Worst-case eviction scan may sweep the entire ring if all refBits are 1.",
      ]}
    />
  );
}
