"use client";

import { useEffect, useRef, useState } from "react";
import type { SyncEventPayload, SyncScope } from "@/server/sync-bus";

const BROADCAST_CHANNEL_NAME = "ceashyr-sync";
const POLL_INTERVAL_MS = 12000;
const OFFLINE_SYNC_FLUSHED_EVENT = "ceashyr-offline-sync-flushed";

export interface UseLiveSyncOptions {
  enabled?: boolean;
  scope?: SyncScope | "all";
  onSync: () => void | Promise<void>;
}

export interface UseLiveSyncResult {
  syncVersion: number | null;
  lastSyncedAt: string | null;
}

/**
 * Hook sinkronisasi multi-klien otomatis:
 * - SSE `/api/sync/events` untuk update real-time antar pengguna terhubung
 * - `BroadcastChannel` untuk pembaruan instan antar tab browser yang sama
 * - Polling ringan `GET /api/sync/version` saat tab aktif, focus, dan online
 */
export function useLiveSync({
  enabled = true,
  scope = "all",
  onSync,
}: UseLiveSyncOptions): UseLiveSyncResult {
  const onSyncRef = useRef(onSync);
  onSyncRef.current = onSync;

  const lastVersionRef = useRef<number | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [syncVersion, setSyncVersion] = useState<number | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled || typeof window === "undefined") {
      return;
    }

    const scheduleSync = () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
      debounceRef.current = setTimeout(() => {
        void onSyncRef.current();
      }, 80);
    };

    const handleVersionPayload = (
      payload: Pick<SyncEventPayload, "version" | "scope" | "updatedAt">
    ) => {
      setSyncVersion(payload.version);
      setLastSyncedAt(payload.updatedAt);

      if (lastVersionRef.current === null) {
        lastVersionRef.current = payload.version;
        return;
      }

      if (payload.version > lastVersionRef.current) {
        lastVersionRef.current = payload.version;
        const matchesScope =
          scope === "all" || payload.scope === "all" || payload.scope === scope;
        if (matchesScope) {
          scheduleSync();
        }
      }
    };

    const checkServerVersion = async () => {
      if (typeof document !== "undefined" && document.visibilityState !== "visible") {
        return;
      }
      if (typeof navigator !== "undefined" && navigator.onLine === false) {
        return;
      }
      try {
        const res = await fetch("/api/sync/version", {
          credentials: "same-origin",
          cache: "no-store",
        });
        if (!res.ok) return;
        const data = (await res.json()) as SyncEventPayload;
        handleVersionPayload(data);
      } catch {
        // Abaikan error polling sesaat (mis. offline)
      }
    };

    // 1. SSE live updates
    let eventSource: EventSource | null = null;
    if (typeof EventSource !== "undefined") {
      eventSource = new EventSource("/api/sync/events");
      eventSource.addEventListener("sync", (event: MessageEvent<string>) => {
        try {
          const payload = JSON.parse(event.data) as SyncEventPayload;
          handleVersionPayload(payload);
        } catch {
          // Abaikan event malformed
        }
      });
    }

    // 2. BroadcastChannel untuk sinkronisasi instan antar-tab di browser yang sama
    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== "undefined") {
      channel = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
      channel.onmessage = (event: MessageEvent<{ scope?: SyncScope }>) => {
        const msgScope = event.data?.scope ?? "all";
        if (scope === "all" || msgScope === "all" || msgScope === scope) {
          scheduleSync();
        }
      };
    }

    // 3. Fallback polling + visibility/focus/online listeners
    const intervalId = setInterval(() => {
      void checkServerVersion();
    }, POLL_INTERVAL_MS);

    const handleWakeup = () => {
      void checkServerVersion();
    };
    const handleOfflineFlushed = () => {
      scheduleSync();
    };
    window.addEventListener("focus", handleWakeup);
    window.addEventListener("online", handleWakeup);
    window.addEventListener(OFFLINE_SYNC_FLUSHED_EVENT, handleOfflineFlushed);
    document.addEventListener("visibilitychange", handleWakeup);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      if (eventSource) eventSource.close();
      if (channel) channel.close();
      clearInterval(intervalId);
      window.removeEventListener("focus", handleWakeup);
      window.removeEventListener("online", handleWakeup);
      window.removeEventListener(OFFLINE_SYNC_FLUSHED_EVENT, handleOfflineFlushed);
      document.removeEventListener("visibilitychange", handleWakeup);
    };
  }, [enabled, scope]);

  return { syncVersion, lastSyncedAt };
}
