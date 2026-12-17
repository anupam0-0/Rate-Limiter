import { CachePlayground } from "@/components/cache-playground";

export default function LRUCachePage() {
  return (
    <CachePlayground
      algorithm="lru"
      pros={[
        "O(1) get and put using a HashMap + Doubly Linked List.",
        "Excels on temporal locality (recently used items stay hot).",
        "Simple and predictable behavior.",
      ]}
      cons={[
        "Scan pollution: a sequential scan of N cold keys can flush out hot keys.",
        "Ignores long-term frequency.",
      ]}
    />
  );
}
