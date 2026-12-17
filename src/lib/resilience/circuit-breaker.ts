export type CircuitState = "CLOSED" | "OPEN" | "HALF_OPEN";

export interface CircuitBreakerSnapshot {
  state: CircuitState;
  failureCount: number;
  failureThreshold: number;
  successCount: number;
  successThreshold: number;
  cooldownMs: number;
  remainingCooldownMs: number;
  simulatedFailureRate: number; // 0..100
  totalAllowed: number;
  totalRejected: number;
  totalFailed: number;
}

export interface CircuitDecision {
  allowed: boolean;
  upstreamSuccess: boolean;
  status: 200 | 502 | 503;
  stateBefore: CircuitState;
  stateAfter: CircuitState;
  message: string;
  timestamp: number;
  snapshot: CircuitBreakerSnapshot;
}

export class CircuitBreakerEngine {
  private state: CircuitState = "CLOSED";
  private failureCount = 0;
  private failureThreshold = 4;
  private successCount = 0;
  private successThreshold = 2;
  private cooldownMs = 6000;
  private openedAt = 0;
  private simulatedFailureRate = 20;
  private totalAllowed = 0;
  private totalRejected = 0;
  private totalFailed = 0;

  private syncState(now: number) {
    if (this.state === "OPEN" && now - this.openedAt >= this.cooldownMs) {
      this.state = "HALF_OPEN";
      this.successCount = 0;
    }
  }

  snapshot(now = Date.now()): CircuitBreakerSnapshot {
    this.syncState(now);
    const remainingCooldownMs =
      this.state === "OPEN"
        ? Math.max(0, this.cooldownMs - (now - this.openedAt))
        : 0;
    return {
      state: this.state,
      failureCount: this.failureCount,
      failureThreshold: this.failureThreshold,
      successCount: this.successCount,
      successThreshold: this.successThreshold,
      cooldownMs: this.cooldownMs,
      remainingCooldownMs,
      simulatedFailureRate: this.simulatedFailureRate,
      totalAllowed: this.totalAllowed,
      totalRejected: this.totalRejected,
      totalFailed: this.totalFailed,
    };
  }

  execute(forceFail?: boolean, now = Date.now()): CircuitDecision {
    this.syncState(now);
    const stateBefore = this.state;

    if (this.state === "OPEN") {
      this.totalRejected += 1;
      return {
        allowed: false,
        upstreamSuccess: false,
        status: 503,
        stateBefore,
        stateAfter: "OPEN",
        message: "Circuit OPEN — fast-failed without hitting upstream",
        timestamp: now,
        snapshot: this.snapshot(now),
      };
    }

    const failed =
      forceFail !== undefined
        ? forceFail
        : Math.random() * 100 < this.simulatedFailureRate;

    if (failed) {
      this.totalFailed += 1;
      this.failureCount += 1;
      this.successCount = 0;

      if (
        this.state === "HALF_OPEN" ||
        this.failureCount >= this.failureThreshold
      ) {
        this.state = "OPEN";
        this.openedAt = now;
      }

      return {
        allowed: true,
        upstreamSuccess: false,
        status: 502,
        stateBefore,
        stateAfter: this.state,
        message:
          this.state === "OPEN"
            ? "Upstream failed — threshold reached, tripped to OPEN"
            : `Upstream failed (${this.failureCount}/${this.failureThreshold})`,
        timestamp: now,
        snapshot: this.snapshot(now),
      };
    }

    this.totalAllowed += 1;
    if (this.state === "HALF_OPEN") {
      this.successCount += 1;
      if (this.successCount >= this.successThreshold) {
        this.state = "CLOSED";
        this.failureCount = 0;
        this.successCount = 0;
      }
    } else {
      this.failureCount = Math.max(0, this.failureCount - 1);
    }

    return {
      allowed: true,
      upstreamSuccess: true,
      status: 200,
      stateBefore,
      stateAfter: this.state,
      message:
        stateBefore === "HALF_OPEN" && this.state === "CLOSED"
          ? "Probe succeeded — circuit recovered to CLOSED"
          : "Upstream succeeded (200 OK)",
      timestamp: now,
      snapshot: this.snapshot(now),
    };
  }

  configure(patch: {
    failureThreshold?: number;
    successThreshold?: number;
    cooldownMs?: number;
    simulatedFailureRate?: number;
  }) {
    if (patch.failureThreshold !== undefined)
      this.failureThreshold = Math.max(1, Math.min(10, patch.failureThreshold));
    if (patch.successThreshold !== undefined)
      this.successThreshold = Math.max(1, Math.min(5, patch.successThreshold));
    if (patch.cooldownMs !== undefined)
      this.cooldownMs = Math.max(2000, Math.min(20000, patch.cooldownMs));
    if (patch.simulatedFailureRate !== undefined)
      this.simulatedFailureRate = Math.max(
        0,
        Math.min(100, patch.simulatedFailureRate)
      );
  }

  reset() {
    this.state = "CLOSED";
    this.failureCount = 0;
    this.successCount = 0;
    this.openedAt = 0;
    this.totalAllowed = 0;
    this.totalRejected = 0;
    this.totalFailed = 0;
  }
}
