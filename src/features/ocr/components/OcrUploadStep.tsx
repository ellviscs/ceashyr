"use client";

import React from "react";
import {
  ImageIcon,
  PaperOcrCameraIcon,
} from "@/components/layout/SidebarIcons";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { SAMPLE_OCR_PRESETS } from "@/constants/seed-data";
import { formatRupiah } from "@/lib/formatters";
import type { OcrSamplePreset, Product } from "@/types";

interface OcrUploadStepProps {
  products: Product[];
  onPickCamera: () => void;
  onPickGallery: () => void;
  onSelectPreset: (preset: OcrSamplePreset) => void;
}

/**
 * State 1: Upload kosong & pemilihan sampel uji laporan kertas (US-16).
 */
export function OcrUploadStep({
  products,
  onPickCamera,
  onPickGallery,
  onSelectPreset,
}: OcrUploadStepProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <SurfaceCard as="section" className="lg:col-span-5 p-5 md:p-6 space-y-4">
        <h2 className="text-base font-medium text-ceashyr-ink">
          Ambil atau unggah foto catatan
        </h2>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onPickCamera}
            className="h-10 px-3 rounded-lg bg-ceashyr-orange text-ceashyr-on-orange text-xs font-medium hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr inline-flex items-center justify-center gap-1.5"
          >
            <PaperOcrCameraIcon className="w-4 h-4" />
            <span>Ambil foto</span>
          </button>
          <button
            type="button"
            onClick={onPickGallery}
            className="h-10 px-3 rounded-lg bg-ceashyr-cream border border-ceashyr-border-strong text-ceashyr-ink text-xs font-medium hover:bg-ceashyr-field transition-colors duration-150 ease-ceashyr inline-flex items-center justify-center gap-1.5"
          >
            <ImageIcon className="w-4 h-4" />
            <span>Pilih galeri</span>
          </button>
        </div>

        <div className="rounded-xl border border-dashed border-ceashyr-border-strong bg-ceashyr-field/50 p-6 text-center space-y-1.5">
          <p className="text-xs font-medium text-ceashyr-ink">
            Belum ada foto laporan
          </p>
          <p className="text-xs text-ceashyr-muted leading-relaxed">
            Ambil foto catatan penjualan harian di kertas atau pilih dari galeri
            untuk diubah menjadi data digital.
          </p>
        </div>

        <div className="pt-3 border-t border-ceashyr-border space-y-2">
          <p className="text-xs font-medium text-ceashyr-secondary">
            Sampel foto catatan
          </p>
          <div className="space-y-1.5">
            {SAMPLE_OCR_PRESETS.map((preset) => (
              <button
                key={preset.key}
                type="button"
                onClick={() => onSelectPreset(preset)}
                className="w-full text-left px-3 py-2 rounded-lg bg-ceashyr-field/60 border border-ceashyr-border text-xs font-medium text-ceashyr-ink hover:border-ceashyr-border-strong hover:bg-ceashyr-field transition-colors duration-150 ease-ceashyr"
              >
                {preset.title}
              </button>
            ))}
          </div>
        </div>
      </SurfaceCard>

      <SurfaceCard as="section" className="lg:col-span-7 p-5 md:p-6 space-y-4">
        <h2 className="text-base font-medium text-ceashyr-ink">
          Katalog &amp; pratinjau konversi digital
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {products.slice(0, 3).map((p) => (
            <div
              key={p.id}
              className="h-28 rounded-xl bg-ceashyr-field border border-ceashyr-border p-4 flex flex-col justify-between text-ceashyr-ink"
            >
              <span className="text-sm font-medium line-clamp-2">{p.name}</span>
              <div className="flex items-center justify-between font-mono tabular-nums text-xs pt-2 border-t border-dashed border-ceashyr-border">
                <span className="text-ceashyr-secondary">
                  {formatRupiah(p.price, true)}
                </span>
                <span className="font-medium text-ceashyr-muted">0 pcs</span>
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-ceashyr-border">
          <span className="text-xs font-medium text-ceashyr-secondary">
            Total rekap digital (0 item)
          </span>
          <span className="font-mono tabular-nums text-base font-medium text-ceashyr-ink">
            Rp 0
          </span>
        </div>
      </SurfaceCard>
    </div>
  );
}
