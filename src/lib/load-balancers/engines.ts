import type { BackendServer, LoadBalancerId, RouteDecision } from "./types";

interface InternalServer extends BackendServer {
  currentWeight: number;
  completionTimes: number[];
}

function defaultServers(): InternalServer[] {
  return [
    {
      id: "srv-1",
      name: "Server A",
      region: "us-east",
      weight: 4,
      healthy: true,
      activeConnections: 0,
      totalRequests: 0,
      lastAssignedAt: null,
      currentWeight: 0,
      completionTimes: [],
    },
    {
      id: "srv-2",
      name: "Server B",
      region: "us-west",
      weight: 2,
      healthy: true,
      activeConnections: 0,
      totalRequests: 0,
      lastAssignedAt: null,
      currentWeight: 0,
      completionTimes: [],
    },
    {
      id: "srv-3",
      name: "Server C",
      region: "eu-central",
      weight: 2,
      healthy: true,
      activeConnections: 0,
      totalRequests: 0,
      lastAssignedAt: null,
      currentWeight: 0,
      completionTimes: [],
    },
    {
      id: "srv-4",
      name: "Server D",
      region: "ap-south",
      weight: 1,
      healthy: true,
      activeConnections: 0,
      totalRequests: 0,
      lastAssignedAt: null,
      currentWeight: 0,
      completionTimes: [],
    },
  ];
}

function fnv1aHash(str: string): number {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export class LoadBalancerEngine {
  private algorithm: LoadBalancerId;
  private servers: InternalServer[];
  private rrIndex = 0;
  private powerOfTwo = true;

  constructor(algorithm: LoadBalancerId) {
    this.algorithm = algorithm;
    this.servers = defaultServers();
  }

  private pruneConnections(now: number) {
    for (const s of this.servers) {
      s.completionTimes = s.completionTimes.filter((t) => t > now);
      s.activeConnections = s.completionTimes.length;
    }
  }

  private publicServers(): BackendServer[] {
    return this.servers.map((s) => ({
      id: s.id,
      name: s.name,
      region: s.region,
      weight: s.weight,
      healthy: s.healthy,
      activeConnections: s.activeConnections,
      totalRequests: s.totalRequests,
      lastAssignedAt: s.lastAssignedAt,
    }));
  }

  private pickServer(
    healthy: InternalServer[],
    clientIp: string
  ): { server: InternalServer; reason: string } {
    switch (this.algorithm) {
      case "round-robin": {
        const idx = this.rrIndex % healthy.length;
        this.rrIndex = (this.rrIndex + 1) % healthy.length;
        const server = healthy[idx];
        return {
          server,
          reason: `Sequential turn #${idx + 1} of ${healthy.length} healthy nodes`,
        };
      }

      case "weighted-round-robin": {
        // NGINX smooth weighted round-robin
        let totalWeight = 0;
        let best = healthy[0];
        for (const s of healthy) {
          s.currentWeight += s.weight;
          totalWeight += s.weight;
          if (s.currentWeight > best.currentWeight) {
            best = s;
          }
        }
        best.currentWeight -= totalWeight;
        return {
          server: best,
          reason: `Smooth WRR selected weight=${best.weight} (total=${totalWeight})`,
        };
      }

      case "least-connections": {
        let minConns = Infinity;
        for (const s of healthy) {
          if (s.activeConnections < minConns) {
            minConns = s.activeConnections;
          }
        }
        const tied = healthy.filter((s) => s.activeConnections === minConns);
        const pick = tied[this.rrIndex % tied.length];
        this.rrIndex = (this.rrIndex + 1) % healthy.length;
        return {
          server: pick,
          reason: `Fewest active connections (${pick.activeConnections}${tied.length > 1 ? `, tied ×${tied.length}` : ""})`,
        };
      }

      case "ip-hash": {
        const hash = fnv1aHash(clientIp);
        const idx = hash % healthy.length;
        const server = healthy[idx];
        return {
          server,
          reason: `hash("${clientIp}") % ${healthy.length} = index ${idx}`,
        };
      }

      case "random": {
        if (this.powerOfTwo && healthy.length >= 2) {
          const i1 = Math.floor(Math.random() * healthy.length);
          let i2 = Math.floor(Math.random() * healthy.length);
          if (i2 === i1) i2 = (i1 + 1) % healthy.length;
          const a = healthy[i1];
          const b = healthy[i2];
          const chosen = a.activeConnections <= b.activeConnections ? a : b;
          return {
            server: chosen,
            reason: `P2C sampled ${a.name} (${a.activeConnections}) vs ${b.name} (${b.activeConnections})`,
          };
        }
        const idx = Math.floor(Math.random() * healthy.length);
        const server = healthy[idx];
        return {
          server,
          reason: `Uniform random pick (index ${idx})`,
        };
      }
    }
  }

  route(clientIp = "192.168.1.42", now = Date.now()): RouteDecision {
    this.pruneConnections(now);
    const healthy = this.servers.filter((s) => s.healthy);

    if (healthy.length === 0) {
      return {
        allowed: false,
        algorithm: this.algorithm,
        serverId: null,
        serverName: null,
        reason: "503 Service Unavailable — all backend servers are marked down",
        clientIp,
        timestamp: now,
        servers: this.publicServers(),
      };
    }

    const { server, reason } = this.pickServer(healthy, clientIp);
    const baseMs =
      this.algorithm === "least-connections" && server.id === "srv-2"
        ? 2200
        : 650;
    const durationMs = baseMs + Math.floor(Math.random() * 650);
    server.completionTimes.push(now + durationMs);
    server.activeConnections = server.completionTimes.length;
    server.totalRequests += 1;
    server.lastAssignedAt = now;

    return {
      allowed: true,
      algorithm: this.algorithm,
      serverId: server.id,
      serverName: server.name,
      reason,
      clientIp,
      timestamp: now,
      servers: this.publicServers(),
    };
  }

  snapshot(now = Date.now()): {
    servers: BackendServer[];
    powerOfTwo: boolean;
  } {
    this.pruneConnections(now);
    return {
      servers: this.publicServers(),
      powerOfTwo: this.powerOfTwo,
    };
  }

  toggleServerHealth(serverId: string, healthy?: boolean) {
    const srv = this.servers.find((s) => s.id === serverId);
    if (!srv) return;
    srv.healthy = healthy !== undefined ? healthy : !srv.healthy;
    if (!srv.healthy) {
      srv.completionTimes = [];
      srv.activeConnections = 0;
    }
  }

  setServerWeight(serverId: string, weight: number) {
    const srv = this.servers.find((s) => s.id === serverId);
    if (!srv) return;
    srv.weight = Math.min(10, Math.max(1, Math.round(weight)));
  }

  setPowerOfTwo(enabled: boolean) {
    this.powerOfTwo = enabled;
  }

  reset() {
    this.servers = defaultServers();
    this.rrIndex = 0;
  }
}
