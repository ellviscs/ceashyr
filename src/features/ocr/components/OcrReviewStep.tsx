"use client";

import React from "react";
import {
  CheckIcon,
  MinusIcon,
  PlusIcon,
} from "@/components/layout/SidebarIcons";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { formatRupiah } from "@/lib/formatters";
import type { OcrExtractedItem } from "@/types";

interface OcrReviewStepProps {
  extractedItems: OcrExtractedItem[];
  rawText: string;
  totalItems: number;
  totalAmount: number;
  isSaving?: boolean;
  onAdjustQty: (itemId: string, delta: number) => void;
  onSaveDigitalReport: () => void;
}

/**
 * State 3: Hasil konversi OCR beserta kontrol koreksi qty sebelum disimpan.
 */
export function OcrReviewStep({
  extractedItems,
  rawText,
  totalItems,
  totalAmount,
  isSaving = false,
  onAdjustQty,
  onSaveDigitalReport,
}: OcrReviewStepProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <SurfaceCard as="section" className="lg:col-span-7 p-5 md:p-6 space-y-4">
        <h2 className="text-base font-medium text-ceashyr-ink">
          Hasil konversi OCR ({extractedItems.length} produk terbaca)
        </h2>

        <div className="rounded-lg bg-ceashyr-green-soft border border-ceashyr-green/30 text-ceashyr-green px-4 py-2.5 text-xs font-medium flex items-center gap-2">
          <CheckIcon className="w-4 h-4 shrink-0" />
          <span>
            {extractedItems.length} baris barang berhasil dikonversi menjadi
            data digital.
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {extractedItems.map((item) => (
            <div
              key={item.id}
              className="h-28 rounded-xl bg-ceashyr-field border border-ceashyr-border p-4 flex flex-col justify-between text-ceashyr-ink"
            >
              <span className="text-sm font-medium line-clamp-2">
                {item.productName}
              </span>
              <div className="flex items-center justify-between font-mono tabular-nums text-xs pt-2 border-t border-dashed border-ceashyr-border">
                <span className="text-ceashyr-secondary">
                  {formatRupiah(item.unitPrice, true)}
                </span>
                <span className="font-medium text-ceashyr-orange">{item.qtySold} pcs</span>
              </div>
            </div>
          ))}
        </div>

        <div className="rounded-xl bg-ceashyr-field border border-ceashyr-border p-3.5 space-y-1">
          <p className="text-xs font-medium text-ceashyr-ink">
            Teks terbaca otomatis
          </p>
          <p className="font-mono text-xs text-ceashyr-muted whitespace-pre-wrap leading-relaxed">
            {rawText}
          </p>
        </div>
      </SurfaceCard>

      <SurfaceCard as="aside" className="lg:col-span-5 p-5 md:p-6 space-y-4">
        <h2 className="text-base font-medium text-ceashyr-ink">
          Koreksi &amp; simpan rekap digital
        </h2>

        <div className="space-y-2.5">
          {extractedItems.map((item) => (
            <div
              key={item.id}
              className="rounded-xl bg-ceashyr-field border border-ceashyr-border p-3 flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <p className="text-xs font-medium text-ceashyr-ink truncate">
                  {item.productName}
                </p>
                <p className="font-mono tabular-nums text-[11px] text-ceashyr-muted">
                  {item.qtySold} × {formatRupiah(item.unitPrice, true)}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onAdjustQty(item.id, -1)}
                  aria-label={`Kurangi ${item.productName}`}
                  className="w-7 h-7 rounded-lg bg-ceashyr-cream border border-ceashyr-border text-ceashyr-ink flex items-center justify-center hover:bg-ceashyr-peach transition-colors duration-150 ease-ceashyr"
                >
                  <MinusIcon className="w-3.5 h-3.5" />
                </button>
                <span className="w-5 text-center font-mono tabular-nums text-xs font-medium text-ceashyr-ink">
                  {item.qtySold}
                </span>
                <button
                  type="button"
                  onClick={() => onAdjustQty(item.id, 1)}
                  aria-label={`Tambah ${item.productName}`}
                  className="w-7 h-7 rounded-lg bg-ceashyr-orange text-ceashyr-on-orange flex items-center justify-center hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr"
                >
                  <PlusIcon className="w-3.5 h-3.5" />
                </button>
                <span className="w-20 text-right font-mono tabular-nums text-xs font-medium text-ceashyr-orange">
                  {formatRupiah(item.subtotal, true)}
                </span>
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-ceashyr-border">
          <span className="text-xs font-medium text-ceashyr-ink">
            Total rekap ({totalItems} item)
          </span>
          <span className="font-mono tabular-nums text-lg font-medium text-ceashyr-ink">
            {formatRupiah(totalAmount, true)}
          </span>
        </div>

        <button
          type="button"
          disabled={isSaving}
          onClick={onSaveDigitalReport}
          className="w-full h-10 rounded-lg bg-ceashyr-orange text-ceashyr-on-orange text-sm font-medium hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr disabled:opacity-60"
        >
          {isSaving ? "Menyimpan..." : "Simpan rekap digital"}
        </button>
      </SurfaceCard>
    </div>
  );
}
