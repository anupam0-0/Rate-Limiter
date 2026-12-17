import { LBPlayground } from "@/components/lb-playground";

export default function RoundRobinPage() {
  return (
    <LBPlayground
      algorithm="round-robin"
      pros={[
        "Dead simple O(1) rotation — no connection tracking or hashing needed.",
        "Evenly spreads requests across identical stateless backend instances.",
        "Zero hot-spotting when all servers have equal hardware and request cost.",
      ]}
      cons={[
        "Assumes all servers have identical capacity and all requests take equal time.",
        "Can overload a slower server if long-lived requests pile up on it.",
      ]}
    />
  );
}
