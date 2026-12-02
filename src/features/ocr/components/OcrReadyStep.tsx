"use client";

import React from "react";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import type { OcrProgressUpdate } from "@/features/ocr/ocr-engine";
import { formatRupiah } from "@/lib/formatters";
import type { Product } from "@/types";

interface OcrReadyStepProps {
  fileName: string;
  previewUrl?: string;
  products: Product[];
  isProcessingOcr: boolean;
  ocrProgress: OcrProgressUpdate | null;
  onPickCamera: () => void;
  onPickGallery: () => void;
  onRunOcr: () => void;
  onSaveOfflineQueue: () => void;
}

/**
 * State 2: Foto laporan siap dipindai OCR nyata atau disimpan ke antrean menunggu koneksi.
 */
export function OcrReadyStep({
  fileName,
  previewUrl,
  products,
  isProcessingOcr,
  ocrProgress,
  onPickCamera,
  onPickGallery,
  onRunOcr,
  onSaveOfflineQueue,
}: OcrReadyStepProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <SurfaceCard as="section" className="lg:col-span-5 p-5 md:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-medium text-ceashyr-ink">
            Foto laporan terpilih
          </h2>
          <span className="px-2.5 py-0.5 rounded-md bg-ceashyr-green-soft text-ceashyr-green text-[11px] font-medium">
            Siap dipindai
          </span>
        </div>

        <p className="font-mono text-xs text-ceashyr-muted break-all">
          {fileName}
        </p>

        {previewUrl && (
          <div className="rounded-xl overflow-hidden border border-ceashyr-border bg-ceashyr-field">
            <img
              src={previewUrl}
              alt={fileName}
              className="w-full max-h-72 object-contain"
            />
          </div>
        )}

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={isProcessingOcr}
            onClick={onPickCamera}
            className="h-9 px-3 rounded-lg bg-ceashyr-cream border border-ceashyr-border-strong text-ceashyr-ink text-xs font-medium hover:bg-ceashyr-field transition-colors duration-150 ease-ceashyr disabled:opacity-50"
          >
            Ganti via kamera
          </button>
          <button
            type="button"
            disabled={isProcessingOcr}
            onClick={onPickGallery}
            className="h-9 px-3 rounded-lg bg-ceashyr-cream border border-ceashyr-border-strong text-ceashyr-ink text-xs font-medium hover:bg-ceashyr-field transition-colors duration-150 ease-ceashyr disabled:opacity-50"
          >
            Pilih ulang galeri
          </button>
        </div>
      </SurfaceCard>

      <SurfaceCard as="section" className="lg:col-span-7 p-5 md:p-6 space-y-4">
        <h2 className="text-base font-medium text-ceashyr-ink">
          Konversi ke data digital
        </h2>

        <p className="text-xs text-ceashyr-muted leading-relaxed">
          Sistem akan membaca teks langsung dari foto di samping dan mencocokkan
          baris penjualan ke katalog produk kantin.
        </p>

        {isProcessingOcr && ocrProgress && (
          <div className="rounded-xl bg-ceashyr-field border border-ceashyr-border p-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-ceashyr-ink">
                {ocrProgress.status}
              </span>
              <span className="font-mono tabular-nums text-ceashyr-muted">
                {ocrProgress.progress}%
              </span>
            </div>
            <div className="h-2 rounded-full bg-ceashyr-cream overflow-hidden border border-ceashyr-border">
              <div
                className="h-full bg-ceashyr-orange transition-[width] duration-200 ease-out"
                style={{ width: `${Math.max(6, ocrProgress.progress)}%` }}
              />
            </div>
          </div>
        )}

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={onRunOcr}
            disabled={isProcessingOcr}
            className="w-full h-10 rounded-lg bg-ceashyr-orange text-ceashyr-on-orange text-sm font-medium hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr disabled:opacity-60"
          >
            {isProcessingOcr ? "Sedang membaca teks foto..." : "Pindai foto catatan"}
          </button>

          <button
            type="button"
            disabled={isProcessingOcr}
            onClick={onSaveOfflineQueue}
            className="w-full h-10 rounded-lg bg-ceashyr-amber-bg border border-ceashyr-amber-border text-ceashyr-amber-ink text-xs font-medium hover:bg-ceashyr-field transition-colors duration-150 ease-ceashyr disabled:opacity-50"
          >
            Simpan foto ke antrean (dipindai nanti)
          </button>
        </div>

        <div className="pt-2 space-y-2.5">
          <p className="text-xs font-medium text-ceashyr-ink">
            Referensi produk kantin ({products.length} item)
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-h-48 overflow-y-auto pr-1">
            {products.slice(0, 6).map((p) => (
              <div
                key={p.id}
                className="h-24 rounded-xl bg-ceashyr-field border border-ceashyr-border p-3.5 flex flex-col justify-between text-ceashyr-ink"
              >
                <span className="text-xs font-medium line-clamp-2">
                  {p.name}
                </span>
                <div className="flex items-center justify-between font-mono tabular-nums text-xs pt-2 border-t border-dashed border-ceashyr-border">
                  <span className="text-ceashyr-secondary">
                    {formatRupiah(p.price, true)}
                  </span>
                  <span className="font-medium text-ceashyr-muted">
                    Stok {p.stock}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </SurfaceCard>
    </div>
  );
}
