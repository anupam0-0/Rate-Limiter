export type JitterStrategy =
  | "none"
  | "exponential"
  | "full-jitter"
  | "equal-jitter"
  | "decorrelated-jitter";

export interface RetryAttempt {
  attempt: number;
  delayMs: number;
  atMs: number;
}

export interface ClientRetryTrace {
  clientId: number;
  attempts: RetryAttempt[];
}

export interface RetrySimulationResult {
  strategy: JitterStrategy;
  clients: number;
  maxRetries: number;
  baseDelayMs: number;
  capDelayMs: number;
  traces: ClientRetryTrace[];
  maxTotalMs: number;
  collisionBuckets: { label: string; count: number }[];
}

export function simulateRetryJitter(params: {
  strategy: JitterStrategy;
  clients?: number;
  maxRetries?: number;
  baseDelayMs?: number;
  capDelayMs?: number;
}): RetrySimulationResult {
  const strategy = params.strategy;
  const clients = Math.min(20, Math.max(4, params.clients ?? 12));
  const maxRetries = Math.min(6, Math.max(2, params.maxRetries ?? 4));
  const baseDelayMs = Math.max(50, params.baseDelayMs ?? 150);
  const capDelayMs = Math.max(baseDelayMs, params.capDelayMs ?? 3000);

  const traces: ClientRetryTrace[] = [];
  let maxTotalMs = 0;

  for (let c = 1; c <= clients; c++) {
    const attempts: RetryAttempt[] = [];
    let cumulative = 0;
    let prevSleep = baseDelayMs;

    for (let a = 1; a <= maxRetries; a++) {
      const exp = Math.min(capDelayMs, baseDelayMs * Math.pow(2, a - 1));
      let delayMs = baseDelayMs;

      switch (strategy) {
        case "none":
          delayMs = baseDelayMs;
          break;
        case "exponential":
          delayMs = exp;
          break;
        case "full-jitter":
          delayMs = Math.round(Math.random() * exp);
          break;
        case "equal-jitter":
          delayMs = Math.round(exp / 2 + Math.random() * (exp / 2));
          break;
        case "decorrelated-jitter":
          delayMs = Math.round(
            Math.min(
              capDelayMs,
              baseDelayMs + Math.random() * Math.max(0, prevSleep * 3 - baseDelayMs)
            )
          );
          prevSleep = delayMs;
          break;
      }

      cumulative += delayMs;
      attempts.push({ attempt: a, delayMs, atMs: cumulative });
    }

    if (cumulative > maxTotalMs) maxTotalMs = cumulative;
    traces.push({ clientId: c, attempts });
  }

  // Group retry timestamps into 10 time buckets to show thundering-herd spikes
  const bucketCount = 12;
  const bucketSize = Math.max(1, Math.ceil((maxTotalMs + 1) / bucketCount));
  const counts = Array.from({ length: bucketCount }, () => 0);

  for (const trace of traces) {
    for (const att of trace.attempts) {
      const idx = Math.min(bucketCount - 1, Math.floor(att.atMs / bucketSize));
      counts[idx] += 1;
    }
  }

  const collisionBuckets = counts.map((count, i) => ({
    label: `${Math.round((i * bucketSize) / 100) / 10}s`,
    count,
  }));

  return {
    strategy,
    clients,
    maxRetries,
    baseDelayMs,
    capDelayMs,
    traces,
    maxTotalMs,
    collisionBuckets,
  };
}
