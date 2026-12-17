import { CachePlayground } from "@/components/cache-playground";

export default function LFUCachePage() {
  return (
    <CachePlayground
      algorithm="lfu"
      pros={[
        "Protects genuinely popular keys from one-off sequential scans.",
        "Great for skewed Zipfian distributions (80/20 workloads).",
      ]}
      cons={[
        "Cache pollution from historically popular keys that are no longer needed.",
        "Requires frequency decay/aging in long-running production caches.",
      ]}
    />
  );
}
