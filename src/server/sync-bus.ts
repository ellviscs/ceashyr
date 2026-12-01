import type { Client, Transaction as DbTransaction } from "@libsql/client";

export type SyncScope = "products" | "transactions" | "ocr" | "all";

export interface SyncEventPayload {
  version: number;
  scope: SyncScope;
  updatedAt: string;
  lastEvent: string;
}

type SyncListener = (payload: SyncEventPayload) => void;

const globalForSync = globalThis as unknown as {
  __ceashyrSyncListeners?: Set<SyncListener>;
};

function getListeners(): Set<SyncListener> {
  if (!globalForSync.__ceashyrSyncListeners) {
    globalForSync.__ceashyrSyncListeners = new Set<SyncListener>();
  }
  return globalForSync.__ceashyrSyncListeners;
}

export function subscribeSyncEvents(listener: SyncListener): () => void {
  const listeners = getListeners();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function publishSyncEvent(payload: SyncEventPayload): void {
  for (const listener of getListeners()) {
    try {
      listener(payload);
    } catch {
      // Abaikan error listener tunggal agar tidak memutus client lain
    }
  }
}

export type SqlExecutor = Pick<Client, "execute"> | Pick<DbTransaction, "execute">;

/**
 * Menaikkan versi sinkronisasi global secara atomik di database.
 * Dipanggil di dalam transaksi write agar client selalu melihat versi terbaru setelah commit.
 */
export async function bumpSyncVersion(
  executor: SqlExecutor,
  scope: SyncScope,
  lastEvent: string
): Promise<SyncEventPayload> {
  const now = new Date().toISOString();
  const res = await executor.execute({
    sql: `UPDATE sync_state
          SET version = version + 1, updated_at = ?, last_event = ?
          WHERE id = 1
          RETURNING version, updated_at, last_event`,
    args: [now, lastEvent],
  });

  const row = res.rows[0];
  return {
    version: row ? Number(row.version) : 1,
    scope,
    updatedAt: row ? String(row.updated_at) : now,
    lastEvent: row ? String(row.last_event) : lastEvent,
  };
}

export async function getCurrentSyncState(
  executor: SqlExecutor
): Promise<SyncEventPayload> {
  const res = await executor.execute(
    "SELECT version, updated_at, last_event FROM sync_state WHERE id = 1 LIMIT 1"
  );
  const row = res.rows[0];
  if (!row) {
    const now = new Date().toISOString();
    return {
      version: 1,
      scope: "all",
      updatedAt: now,
      lastEvent: "init",
    };
  }
  return {
    version: Number(row.version),
    scope: "all",
    updatedAt: String(row.updated_at),
    lastEvent: String(row.last_event),
  };
}
