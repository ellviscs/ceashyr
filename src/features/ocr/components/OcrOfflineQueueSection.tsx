"use client";

import React from "react";
import { AlertTriangleIcon, CheckIcon } from "@/components/layout/SidebarIcons";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { formatDateTimeId } from "@/lib/formatters";
import type { OcrReportRecord } from "@/types";

interface OcrOfflineQueueSectionProps {
  queue: OcrReportRecord[];
  isOffline: boolean;
  onProcessQueue: (recordId?: string) => void;
}

/**
 * Daftar antrean foto offline lokal beserta status sinkronisasi perangkat.
 */
export function OcrOfflineQueueSection({
  queue,
  isOffline,
  onProcessQueue,
}: OcrOfflineQueueSectionProps) {
  if (queue.length === 0) return null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <SurfaceCard as="section" className="lg:col-span-8 p-5 md:p-6 space-y-3">
        <h2 className="text-base font-medium text-ceashyr-ink">
          Antrean foto menunggu koneksi
        </h2>

        <div className="rounded-lg bg-ceashyr-amber-bg border border-ceashyr-amber-border text-ceashyr-amber-ink px-4 py-2.5 text-xs font-medium flex items-center gap-2">
          <AlertTriangleIcon className="w-4 h-4 shrink-0" />
          <span>
            Saat WiFi bermasalah, foto disimpan otomatis di perangkat agar data
            tidak hilang.
          </span>
        </div>

        {!isOffline && (
          <div className="rounded-lg bg-ceashyr-green-soft border border-ceashyr-green/30 text-ceashyr-green px-4 py-2.5 text-xs font-medium flex items-center gap-2">
            <CheckIcon className="w-4 h-4 shrink-0" />
            <span>
              Koneksi normal: {queue.length} foto laporan siap diproses ke data
              digital.
            </span>
          </div>
        )}

        <div className="space-y-2.5">
          {queue.map((rec) => (
            <div
              key={rec.id}
              className="rounded-xl bg-ceashyr-field border border-ceashyr-border p-3.5 flex flex-wrap items-center justify-between gap-3"
            >
              <div>
                <p className="font-mono text-xs font-medium text-ceashyr-ink">
                  {rec.fileName}
                </p>
                <p className="font-mono tabular-nums text-[11px] text-ceashyr-muted mt-0.5">
                  {formatDateTimeId(rec.createdAt)} ·{" "}
                  <span className="font-sans">{rec.notes}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => onProcessQueue(rec.id)}
                className="h-9 px-3.5 rounded-lg bg-ceashyr-orange text-ceashyr-on-orange text-xs font-medium hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr"
              >
                Pindai sekarang
              </button>
            </div>
          ))}
        </div>
      </SurfaceCard>

      <SurfaceCard as="aside" className="lg:col-span-4 p-5 md:p-6 space-y-3">
        <h2 className="text-base font-medium text-ceashyr-ink">
          Foto tersimpan di perangkat
        </h2>
        <span className="inline-flex px-2.5 py-0.5 rounded-md bg-ceashyr-green-soft border border-ceashyr-green/30 text-ceashyr-green text-xs font-medium">
          Aman tersimpan di perangkat
        </span>
        <p className="font-mono tabular-nums text-lg font-medium text-ceashyr-ink">
          {queue.length} foto tersimpan
        </p>
        <p className="text-xs text-ceashyr-muted leading-relaxed">
          Semua foto di antrean lokal siap dikonversi ke data digital begitu
          koneksi kembali stabil.
        </p>
        <button
          type="button"
          onClick={() => onProcessQueue(queue[0]?.id)}
          className="w-full h-10 rounded-lg bg-ceashyr-orange text-ceashyr-on-orange text-xs font-medium hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr"
        >
          Pindai foto pertama ({queue.length})
        </button>
      </SurfaceCard>
    </div>
  );
}
