import { CachePlayground } from "@/components/cache-playground";

export default function ARCCachePage() {
  return (
    <CachePlayground
      algorithm="arc"
      pros={[
        "Self-tunes between recency (T1) and frequency (T2) automatically.",
        "Scan-resistant without manual threshold tuning.",
        "Outperforms both LRU and LFU on mixed workloads.",
      ]}
      cons={[
        "Higher metadata overhead due to ghost lists B1 and B2.",
        "More complex to implement than LRU.",
      ]}
    />
  );
}
