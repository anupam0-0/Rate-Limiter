export interface RingNode {
  id: string;
  name: string;
  color: string;
  active: boolean;
}

export interface VirtualPoint {
  hash: number;
  angle: number; // 0..360
  nodeId: string;
  nodeName: string;
  color: string;
  vnodeIndex: number;
}

export interface KeyPlacement {
  key: string;
  hash: number;
  angle: number;
  nodeId: string;
  nodeName: string;
  color: string;
}

function fnv1a(str: string): number {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

const DEFAULT_NODES: RingNode[] = [
  { id: "node-a", name: "Node A", color: "#10b981", active: true },
  { id: "node-b", name: "Node B", color: "#38bdf8", active: true },
  { id: "node-c", name: "Node C", color: "#a78bfa", active: true },
  { id: "node-d", name: "Node D", color: "#f59e0b", active: false },
];

const SAMPLE_KEYS = [
  "user:101",
  "user:204",
  "order:881",
  "session:x9",
  "cart:442",
  "auth:771",
  "item:305",
  "pay:912",
];

export class ConsistentHashRing {
  private nodes: RingNode[] = DEFAULT_NODES.map((n) => ({ ...n }));
  private vnodesPerNode = 4;
  private seed = 0;

  private buildRing(): VirtualPoint[] {
    const points: VirtualPoint[] = [];
    for (const node of this.nodes) {
      if (!node.active) continue;
      for (let v = 0; v < this.vnodesPerNode; v++) {
        const vnodeKey =
          this.seed === 0
            ? `${node.id}#vn${v}`
            : `${node.id}#vn${v}#${this.seed}`;
        const hash = fnv1a(vnodeKey);
        const angle = (hash / 0xffffffff) * 360;
        points.push({
          hash,
          angle,
          nodeId: node.id,
          nodeName: node.name,
          color: node.color,
          vnodeIndex: v,
        });
      }
    }
    points.sort((a, b) => a.hash - b.hash);
    return points;
  }

  lookup(key: string, ring = this.buildRing()): KeyPlacement | null {
    if (ring.length === 0) return null;
    const hash = fnv1a(key);
    const angle = (hash / 0xffffffff) * 360;
    const target = ring.find((p) => p.hash >= hash) ?? ring[0];
    return {
      key,
      hash,
      angle,
      nodeId: target.nodeId,
      nodeName: target.nodeName,
      color: target.color,
    };
  }

  snapshot(customKey?: string) {
    const ring = this.buildRing();
    const keys = customKey && !SAMPLE_KEYS.includes(customKey)
      ? [customKey, ...SAMPLE_KEYS]
      : SAMPLE_KEYS;
    const placements = keys
      .map((k) => this.lookup(k, ring))
      .filter((p): p is KeyPlacement => p !== null);

    return {
      nodes: this.nodes.map((n) => ({ ...n })),
      vnodesPerNode: this.vnodesPerNode,
      seed: this.seed,
      ring,
      placements,
    };
  }

  toggleNode(nodeId: string) {
    const node = this.nodes.find((n) => n.id === nodeId);
    if (node) node.active = !node.active;
  }

  setVnodes(count: number) {
    this.vnodesPerNode = Math.max(1, Math.min(12, Math.round(count)));
  }

  shuffle() {
    let next = Math.floor(Math.random() * 1_000_000) + 1;
    if (next === this.seed) {
      next = (next % 1_000_000) + 1;
    }
    this.seed = next;
  }

  reset() {
    this.nodes = DEFAULT_NODES.map((n) => ({ ...n }));
    this.vnodesPerNode = 4;
    this.seed = 0;
  }
}
