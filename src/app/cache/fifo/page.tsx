import { CachePlayground } from "@/components/cache-playground";

export default function FIFOCachePage() {
  return (
    <CachePlayground
      algorithm="fifo"
      pros={[
        "Minimal metadata — just a simple queue.",
        "Very low CPU overhead on cache hits (no list reordering).",
      ]}
      cons={[
        "Evicts frequently used keys simply because they were inserted early.",
        "Subject to Belady's Anomaly (increasing capacity can sometimes increase misses).",
      ]}
    />
  );
}
