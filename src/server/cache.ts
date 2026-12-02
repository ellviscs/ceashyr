import { getCache } from "@vercel/functions";

export const CACHE_TAGS = {
  PRODUCTS: "products",
  TRANSACTIONS: "transactions",
  INCOMING_GOODS: "incoming-goods",
  DEBTS: "debts",
  SETTINGS: "settings",
  SYNC: "sync",
} as const;

const MAX_CACHE_JSON_BYTES = 1_500_000;

interface LocalCacheEntry {
  value: unknown;
  expiresAt: number;
  tags: string[];
}

const globalForCache = globalThis as unknown as {
  __ceashyrLocalCache?: Map<string, LocalCacheEntry>;
};

function getLocalStore(): Map<string, LocalCacheEntry> {
  if (!globalForCache.__ceashyrLocalCache) {
    globalForCache.__ceashyrLocalCache = new Map();
  }
  return globalForCache.__ceashyrLocalCache;
}

function isVercelRuntime(): boolean {
  return Boolean(process.env.VERCEL);
}

/**
 * Membaca nilai dari Vercel Runtime Cache (region sin1) atau fallback memori lokal saat dev.
 */
export async function cacheGet<T>(key: string): Promise<T | null> {
  try {
    if (isVercelRuntime()) {
      const value = await getCache({ namespace: "ceashyr" }).get(key);
      return value !== null && value !== undefined ? (value as T) : null;
    }

    const entry = getLocalStore().get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      getLocalStore().delete(key);
      return null;
    }
    return entry.value as T;
  } catch {
    return null;
  }
}

/**
 * Menyimpan nilai ke Vercel Runtime Cache dengan TTL (detik) dan tags untuk invalidasi instan.
 */
export async function cacheSet<T>(
  key: string,
  value: T,
  opts: { ttl: number; tags: string[]; name?: string }
): Promise<void> {
  try {
    const serialized = JSON.stringify(value);
    if (serialized.length > MAX_CACHE_JSON_BYTES) {
      return;
    }

    if (isVercelRuntime()) {
      await getCache({ namespace: "ceashyr" }).set(key, value, {
        ttl: opts.ttl,
        tags: opts.tags,
        name: opts.name,
      });
      return;
    }

    getLocalStore().set(key, {
      value,
      expiresAt: Date.now() + opts.ttl * 1000,
      tags: opts.tags,
    });
  } catch {
    // Abaikan kegagalan cache agar tidak mengganggu alur utama DB
  }
}

export async function cacheDelete(key: string): Promise<void> {
  try {
    if (isVercelRuntime()) {
      await getCache({ namespace: "ceashyr" }).delete(key);
      return;
    }
    getLocalStore().delete(key);
  } catch {
    // Abaikan kegagalan cache
  }
}

export async function cacheExpireTags(tags: string | string[]): Promise<void> {
  const tagList = Array.isArray(tags) ? tags : [tags];
  if (tagList.length === 0) return;

  try {
    if (isVercelRuntime()) {
      await getCache({ namespace: "ceashyr" }).expireTag(tagList);
      return;
    }

    const store = getLocalStore();
    for (const [k, entry] of store.entries()) {
      if (entry.tags.some((t) => tagList.includes(t))) {
        store.delete(k);
      }
    }
  } catch {
    // Abaikan kegagalan cache
  }
}
