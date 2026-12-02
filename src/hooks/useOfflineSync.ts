"use client";

import { useCallback, useEffect, useState } from "react";
import {
  emitSyncStateChanged,
  flushOfflineQueue,
  getOfflineSyncSnapshot,
  type OfflineSyncSnapshot,
  setOnlineSnapshot,
  subscribeOfflineSync,
} from "@/lib/offline-sync";

export interface UseOfflineSyncResult extends OfflineSyncSnapshot {
  syncNow: () => Promise<number>;
}

/**
 * Memantau status koneksi + antrean perubahan offline serta otomatis mengirim
 * ke server ketika koneksi internet kembali terhubung.
 */
export function useOfflineSyncStatus(): UseOfflineSyncResult {
  const [snapshot, setSnapshot] = useState<OfflineSyncSnapshot>(() =>
    getOfflineSyncSnapshot()
  );

  useEffect(() => {
    setOnlineSnapshot(typeof navigator !== "undefined" ? navigator.onLine : true);
    setSnapshot(getOfflineSyncSnapshot());

    const unsubscribe = subscribeOfflineSync(() => {
      setSnapshot(getOfflineSyncSnapshot());
    });

    const handleOnline = () => {
      setOnlineSnapshot(true);
      void flushOfflineQueue();
    };

    const handleOffline = () => {
      setOnlineSnapshot(false);
    };

    const handleFocusOrStorage = () => {
      emitSyncStateChanged();
      if (typeof navigator === "undefined" || navigator.onLine) {
        void flushOfflineQueue();
      }
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    window.addEventListener("focus", handleFocusOrStorage);
    window.addEventListener("storage", handleFocusOrStorage);

    // Jika halaman dimuat dalam keadaan online dan masih ada antrean tersimpan, langsung kirim
    if (typeof navigator === "undefined" || navigator.onLine) {
      void flushOfflineQueue();
    }

    return () => {
      unsubscribe();
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("focus", handleFocusOrStorage);
      window.removeEventListener("storage", handleFocusOrStorage);
    };
  }, []);

  useEffect(() => {
    if (!snapshot.isOnline || snapshot.pendingCount === 0) {
      return;
    }
    const timer = setInterval(() => {
      void flushOfflineQueue();
    }, 10000);
    return () => clearInterval(timer);
  }, [snapshot.isOnline, snapshot.pendingCount]);

  const syncNow = useCallback(() => flushOfflineQueue(), []);

  return {
    ...snapshot,
    syncNow,
  };
}
