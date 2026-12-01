const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 10;

interface RateEntry {
  timestamps: number[];
}

const globalForRateLimit = globalThis as unknown as {
  __ceashyrLoginRateLimit?: Map<string, RateEntry>;
};

function getStore(): Map<string, RateEntry> {
  if (!globalForRateLimit.__ceashyrLoginRateLimit) {
    globalForRateLimit.__ceashyrLoginRateLimit = new Map<string, RateEntry>();
  }
  return globalForRateLimit.__ceashyrLoginRateLimit;
}

function pruneTimestamps(timestamps: number[], now: number): number[] {
  return timestamps.filter((t) => now - t < WINDOW_MS);
}

export function getRateLimitKey(ip: string, email: string): string {
  return `${ip || "unknown"}:${email.trim().toLowerCase()}`;
}

export function checkLoginRateLimit(key: string): {
  allowed: boolean;
  retryAfterSeconds: number;
} {
  const store = getStore();
  const now = Date.now();
  const entry = store.get(key);
  if (!entry) {
    return { allowed: true, retryAfterSeconds: 0 };
  }

  const recent = pruneTimestamps(entry.timestamps, now);
  if (recent.length === 0) {
    store.delete(key);
    return { allowed: true, retryAfterSeconds: 0 };
  }

  store.set(key, { timestamps: recent });
  if (recent.length >= MAX_ATTEMPTS) {
    const oldest = recent[0];
    const retryAfterMs = Math.max(1000, WINDOW_MS - (now - oldest));
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil(retryAfterMs / 1000),
    };
  }

  return { allowed: true, retryAfterSeconds: 0 };
}

export function recordLoginFailure(key: string): void {
  const store = getStore();
  const now = Date.now();
  const entry = store.get(key);
  const recent = entry ? pruneTimestamps(entry.timestamps, now) : [];
  recent.push(now);
  store.set(key, { timestamps: recent });
}

export function clearLoginFailures(key: string): void {
  getStore().delete(key);
}
