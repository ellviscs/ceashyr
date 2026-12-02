"use client";

import React from "react";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { formatRupiah } from "@/lib/formatters";
import type { Product } from "@/types";

interface OcrReadyStepProps {
  fileName: string;
  previewUrl?: string;
  rawText: string;
  products: Product[];
  isProcessingOcr: boolean;
  onPickCamera: () => void;
  onPickGallery: () => void;
  onRunOcr: () => void;
  onSaveOfflineQueue: () => void;
}

/**
 * State 2: Foto laporan siap dikonversi OCR atau disimpan ke antrean offline.
 */
export function OcrReadyStep({
  fileName,
  previewUrl,
  rawText,
  products,
  isProcessingOcr,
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
          <div className="rounded-xl overflow-hidden border border-ceashyr-border bg-ceashyr-field max-h-48">
            <img
              src={previewUrl}
              alt={fileName}
              className="w-full h-44 object-contain"
            />
          </div>
        )}

        <pre className="rounded-xl bg-ceashyr-field border border-ceashyr-border p-3.5 text-[11px] text-ceashyr-ink whitespace-pre-wrap font-mono leading-relaxed">
          {rawText}
        </pre>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onPickCamera}
            className="h-9 px-3 rounded-lg bg-ceashyr-cream border border-ceashyr-border-strong text-ceashyr-ink text-xs font-medium hover:bg-ceashyr-field transition-colors duration-150 ease-ceashyr"
          >
            Ganti via kamera
          </button>
          <button
            type="button"
            onClick={onPickGallery}
            className="h-9 px-3 rounded-lg bg-ceashyr-cream border border-ceashyr-border-strong text-ceashyr-ink text-xs font-medium hover:bg-ceashyr-field transition-colors duration-150 ease-ceashyr"
          >
            Pilih ulang galeri
          </button>
        </div>
      </SurfaceCard>

      <SurfaceCard as="section" className="lg:col-span-7 p-5 md:p-6 space-y-4">
        <h2 className="text-base font-medium text-ceashyr-ink">
          Konversi ke data digital
        </h2>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={onRunOcr}
            disabled={isProcessingOcr}
            className="w-full h-10 rounded-lg bg-ceashyr-orange text-ceashyr-on-orange text-sm font-medium hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr disabled:opacity-60"
          >
            {isProcessingOcr
              ? "Membaca teks foto (OCR)..."
              : "Baca teks foto (OCR)"}
          </button>

          <button
            type="button"
            onClick={onSaveOfflineQueue}
            className="w-full h-10 rounded-lg bg-ceashyr-amber-bg border border-ceashyr-amber-border text-ceashyr-amber-ink text-xs font-medium hover:bg-ceashyr-field transition-colors duration-150 ease-ceashyr"
          >
            Simpan ke antrean offline (jika WiFi bermasalah)
          </button>
        </div>

        <div className="pt-2 space-y-2.5">
          <p className="text-xs font-medium text-ceashyr-ink">
            Referensi produk kantin ({products.length} item)
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {products.slice(0, 3).map((p) => (
              <div
                key={p.id}
                className="h-28 rounded-xl bg-ceashyr-field border border-ceashyr-border p-3.5 flex flex-col justify-between text-ceashyr-ink"
              >
                <span className="text-xs font-medium line-clamp-2">
                  {p.name}
                </span>
                <div className="flex items-center justify-between font-mono tabular-nums text-xs pt-2 border-t border-dashed border-ceashyr-border">
                  <span className="text-ceashyr-secondary">
                    {formatRupiah(p.price, true)}
                  </span>
                  <span className="font-medium text-ceashyr-muted">Stok {p.stock}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </SurfaceCard>
    </div>
  );
}
