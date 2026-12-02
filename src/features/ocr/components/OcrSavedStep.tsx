"use client";

import React from "react";
import { CheckIcon } from "@/components/layout/SidebarIcons";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { SAMPLE_OCR_PRESETS } from "@/constants/seed-data";
import { formatDateTimeId, formatRupiah } from "@/lib/formatters";
import type { OcrReportRecord, Product } from "@/types";

interface OcrSavedStepProps {
  products: Product[];
  savedReport: OcrReportRecord;
  onResetUpload: () => void;
}

/**
 * State 4: Ringkasan rekap digital tersimpan & akurasi sampel OCR.
 */
export function OcrSavedStep({
  products,
  savedReport,
  onResetUpload,
}: OcrSavedStepProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <SurfaceCard as="section" className="lg:col-span-7 p-5 md:p-6 space-y-4">
        <h2 className="text-base font-medium text-ceashyr-ink">
          Referensi produk dan akurasi pembacaan
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {products.slice(0, 3).map((p) => (
            <div
              key={p.id}
              className="h-28 rounded-xl bg-ceashyr-field border border-ceashyr-border p-3.5 flex flex-col justify-between text-ceashyr-ink"
            >
              <span className="text-xs font-medium line-clamp-2">{p.name}</span>
              <div className="flex items-center justify-between font-mono tabular-nums text-xs pt-2 border-t border-dashed border-ceashyr-border">
                <span className="text-ceashyr-secondary">
                  {formatRupiah(p.price, true)}
                </span>
                <span className="font-medium text-ceashyr-muted">Stok {p.stock}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="space-y-2 pt-1">
          <p className="text-xs font-medium text-ceashyr-secondary">
            Akurasi sampel foto laporan
          </p>
          {SAMPLE_OCR_PRESETS.map((preset) => (
            <div
              key={preset.key}
              className="rounded-lg bg-ceashyr-green-soft border border-ceashyr-green/30 text-ceashyr-green px-3.5 py-2 text-xs font-medium"
            >
              {preset.accuracyLabel.replace(/^✓\s*/, "")}
            </div>
          ))}
        </div>
      </SurfaceCard>

      <SurfaceCard as="aside" className="lg:col-span-5 p-5 md:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-md bg-ceashyr-green-soft text-ceashyr-green flex items-center justify-center shrink-0">
              <CheckIcon className="w-4 h-4" />
            </span>
            <h2 className="text-base font-medium text-ceashyr-ink">
              Rekap kertas tersimpan
            </h2>
          </div>
          <span className="font-mono text-xs text-ceashyr-secondary bg-ceashyr-field border border-ceashyr-border px-2 py-0.5 rounded-md">
            {savedReport.code}
          </span>
        </div>

        <div className="rounded-xl bg-ceashyr-field border border-ceashyr-border divide-y divide-ceashyr-border text-xs">
          <div className="flex items-center justify-between px-3.5 py-2.5">
            <span className="text-ceashyr-muted">Tanggal</span>
            <span className="font-mono tabular-nums text-ceashyr-ink">
              {formatDateTimeId(savedReport.createdAt)}
            </span>
          </div>
          <div className="flex items-center justify-between px-3.5 py-2.5">
            <span className="text-ceashyr-muted">Total barang</span>
            <span className="font-mono tabular-nums font-medium text-ceashyr-ink">
              {savedReport.totalItems} pcs
            </span>
          </div>
          <div className="flex items-center justify-between px-3.5 py-3">
            <span className="text-ceashyr-muted">Total rekap</span>
            <span className="font-mono tabular-nums text-base font-medium text-ceashyr-orange">
              {formatRupiah(savedReport.totalAmount, true)}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onResetUpload}
          className="w-full h-10 rounded-lg bg-ceashyr-orange text-ceashyr-on-orange text-sm font-medium hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr"
        >
          Unggah foto laporan baru
        </button>
      </SurfaceCard>
    </div>
  );
}
