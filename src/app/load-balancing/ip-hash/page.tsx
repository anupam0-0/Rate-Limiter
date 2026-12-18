import { LBPlayground } from "@/components/lb-playground";

export default function IpHashPage() {
  return (
    <LBPlayground
      algorithm="ip-hash"
      pros={[
        "Provides sticky sessions without storing session tables in the load balancer.",
        "Improves local in-memory cache hit rates on backend nodes.",
        "Deterministic O(1) lookup.",
      ]}
      cons={[
        "Clients behind a shared corporate NAT or mobile carrier IP all hash to one server.",
        "Adding or removing a server shifts modulo mappings (mitigated by consistent hashing).",
      ]}
    />
  );
}
