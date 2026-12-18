import { LBPlayground } from "@/components/lb-playground";

export default function LeastConnectionsPage() {
  return (
    <LBPlayground
      algorithm="least-connections"
      pros={[
        "Naturally adapts when some requests are slow (e.g. heavy DB queries or WebSockets).",
        "Prevents slow nodes from accumulating a backlog.",
        "Ideal for long-lived or variable-latency workloads.",
      ]}
      cons={[
        "Requires tracking active in-flight connections across the load balancer.",
        "Newly joined empty servers can receive a brief burst until connections balance out.",
      ]}
    />
  );
}
