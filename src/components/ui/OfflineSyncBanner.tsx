"use client";

import React from "react";
import { AlertTriangleIcon, CheckIcon, InfoIcon } from "@/components/layout/SidebarIcons";
import { useOfflineSyncStatus } from "@/hooks/useOfflineSync";

interface OfflineSyncBannerProps {
  className?: string;
}

/**
 * Banner status koneksi ala Canva / Google Docs:
 * Tersembunyi sepenuhnya saat koneksi normal dan tidak ada perubahan tertunda.
 */
export function OfflineSyncBanner({ className = "" }: OfflineSyncBannerProps) {
  const { isOnline, pendingCount, isSyncing, justSynced, lastError, syncNow } =
    useOfflineSyncStatus();

  if (isOnline && pendingCount === 0 && !isSyncing && !justSynced && !lastError) {
    return null;
  }

  if (!isOnline) {
    return (
      <div
        role="status"
        className={`rounded-lg border border-ceashyr-amber-border bg-ceashyr-amber-bg px-4 py-2.5 text-xs font-medium text-ceashyr-amber-ink flex items-center gap-2.5 ${className}`}
      >
        <AlertTriangleIcon className="w-4 h-4 shrink-0" />
        <span>
          {pendingCount > 0
            ? `Koneksi internet terputus. ${pendingCount} perubahan disimpan sementara di perangkat dan akan otomatis dikirim ke server setelah terhubung kembali.`
            : "Koneksi internet terputus. Perubahan yang Anda buat akan disimpan sementara di perangkat dan otomatis dikirim ke server setelah terhubung kembali."}
        </span>
      </div>
    );
  }

  if (isSyncing) {
    return (
      <div
        role="status"
        className={`rounded-lg border border-ceashyr-border bg-ceashyr-field px-4 py-2.5 text-xs font-medium text-ceashyr-secondary flex items-center gap-2.5 ${className}`}
      >
        <InfoIcon className="w-4 h-4 shrink-0 animate-pulse" />
        <span>
          {pendingCount > 0
            ? `Menyimpan ${pendingCount} perubahan ke server...`
            : "Menyimpan perubahan ke server..."}
        </span>
      </div>
    );
  }

  if (pendingCount > 0 || lastError) {
    return (
      <div
        role="status"
        className={`rounded-lg border border-ceashyr-amber-border bg-ceashyr-amber-bg px-4 py-2.5 text-xs font-medium text-ceashyr-amber-ink flex flex-wrap items-center justify-between gap-2 ${className}`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <AlertTriangleIcon className="w-4 h-4 shrink-0" />
          <span>
            {lastError ||
              `${pendingCount} perubahan menunggu disimpan ke server.`}
          </span>
        </div>
        <button
          type="button"
          onClick={() => void syncNow()}
          className="h-7 px-3 rounded-md bg-ceashyr-cream border border-ceashyr-amber-border text-ceashyr-amber-ink text-xs font-medium hover:bg-ceashyr-field transition-colors duration-150 ease-ceashyr shrink-0"
        >
          Simpan sekarang
        </button>
      </div>
    );
  }

  return (
    <div
      role="status"
      className={`rounded-lg border border-ceashyr-green/30 bg-ceashyr-green-soft px-4 py-2.5 text-xs font-medium text-ceashyr-green flex items-center gap-2.5 ${className}`}
    >
      <CheckIcon className="w-4 h-4 shrink-0" />
      <span>Semua perubahan berhasil disimpan ke server.</span>
    </div>
  );
}
