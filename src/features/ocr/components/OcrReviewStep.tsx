"use client";

import React from "react";
import {
  AlertTriangleIcon,
  CheckIcon,
  CloseIcon,
  MinusIcon,
  PlusIcon,
} from "@/components/layout/SidebarIcons";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { formatRupiah } from "@/lib/formatters";
import type { OcrExtractedItem, Product } from "@/types";

interface OcrReviewStepProps {
  fileName: string;
  previewUrl?: string;
  products: Product[];
  extractedItems: OcrExtractedItem[];
  rawText: string;
  warning?: string;
  confidence?: number;
  totalItems: number;
  totalAmount: number;
  isSaving?: boolean;
  onRawTextChange: (nextText: string) => void;
  onReparseFromRawText: () => void;
  onChangePhoto: () => void;
  onAdjustQty: (itemId: string, delta: number) => void;
  onSetQty: (itemId: string, nextQty: number) => void;
  onSetPrice: (itemId: string, nextPrice: number) => void;
  onSelectCatalogProduct: (itemId: string, productId: string) => void;
  onUpdateManualName: (itemId: string, name: string) => void;
  onRemoveItem: (itemId: string) => void;
  onAddManualItem: () => void;
  onSaveDigitalReport: () => void;
}

/**
 * State 3: Verifikasi & koreksi hasil pembacaan OCR bersama pratinjau foto asli.
 */
export function OcrReviewStep({
  fileName,
  previewUrl,
  products,
  extractedItems,
  rawText,
  warning,
  confidence,
  totalItems,
  totalAmount,
  isSaving = false,
  onRawTextChange,
  onReparseFromRawText,
  onChangePhoto,
  onAdjustQty,
  onSetQty,
  onSetPrice,
  onSelectCatalogProduct,
  onUpdateManualName,
  onRemoveItem,
  onAddManualItem,
  onSaveDigitalReport,
}: OcrReviewStepProps) {
  const hasItems = extractedItems.length > 0 && totalItems > 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <SurfaceCard as="section" className="lg:col-span-6 p-5 md:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-medium text-ceashyr-ink">
            Foto asli &amp; teks terbaca
          </h2>
          <div className="flex items-center gap-2">
            {confidence !== undefined && (
              <span className="px-2 py-0.5 rounded-md bg-ceashyr-field border border-ceashyr-border font-mono text-[11px] text-ceashyr-secondary">
                Keyakinan {confidence}%
              </span>
            )}
            <button
              type="button"
              onClick={onChangePhoto}
              className="h-7 px-2.5 rounded-md bg-ceashyr-cream border border-ceashyr-border text-xs font-medium text-ceashyr-secondary hover:text-ceashyr-ink hover:bg-ceashyr-field transition-colors duration-150 ease-ceashyr"
            >
              Ganti foto
            </button>
          </div>
        </div>

        {warning ? (
          <div className="rounded-lg bg-ceashyr-amber-bg border border-ceashyr-amber-border text-ceashyr-amber-ink px-4 py-2.5 text-xs font-medium flex items-start gap-2">
            <AlertTriangleIcon className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{warning}</span>
          </div>
        ) : extractedItems.length > 0 ? (
          <div className="rounded-lg bg-ceashyr-green-soft border border-ceashyr-green/30 text-ceashyr-green px-4 py-2.5 text-xs font-medium flex items-center gap-2">
            <CheckIcon className="w-4 h-4 shrink-0" />
            <span>
              {extractedItems.length} baris item berhasil dibaca dari{" "}
              <span className="font-mono">{fileName}</span>. Periksa kembali
              sebelum menyimpan.
            </span>
          </div>
        ) : null}

        {previewUrl && (
          <div className="rounded-xl overflow-hidden border border-ceashyr-border bg-ceashyr-field">
            <img
              src={previewUrl}
              alt={fileName}
              className="w-full max-h-64 object-contain"
            />
          </div>
        )}

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="ocr-raw-text-input"
              className="text-xs font-medium text-ceashyr-ink"
            >
              Teks terbaca dari foto (dapat diedit)
            </label>
            <button
              type="button"
              onClick={onReparseFromRawText}
              className="h-7 px-2.5 rounded-md bg-ceashyr-field border border-ceashyr-border text-xs font-medium text-ceashyr-ink hover:bg-ceashyr-cream transition-colors duration-150 ease-ceashyr"
            >
              Proses ulang dari teks
            </button>
          </div>
          <textarea
            id="ocr-raw-text-input"
            value={rawText}
            onChange={(e) => onRawTextChange(e.target.value)}
            rows={5}
            placeholder="Belum ada teks yang terbaca. Anda dapat mengetik baris catatan di sini (contoh: Air Mineral 600 ml x 4) lalu klik Proses ulang dari teks."
            className="ceashyr-input min-h-[120px] font-mono text-xs leading-relaxed resize-y"
          />
        </div>
      </SurfaceCard>

      <SurfaceCard as="aside" className="lg:col-span-6 p-5 md:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-medium text-ceashyr-ink">
            Koreksi &amp; simpan rekap digital
          </h2>
          <button
            type="button"
            onClick={onAddManualItem}
            className="h-8 px-3 rounded-lg bg-ceashyr-field border border-ceashyr-border text-xs font-medium text-ceashyr-ink hover:bg-ceashyr-cream transition-colors duration-150 ease-ceashyr inline-flex items-center gap-1.5"
          >
            <PlusIcon className="w-3.5 h-3.5" />
            <span>Tambah item</span>
          </button>
        </div>

        {extractedItems.length === 0 ? (
          <div className="rounded-xl border border-dashed border-ceashyr-border-strong bg-ceashyr-field/50 p-6 text-center space-y-2">
            <p className="text-xs font-medium text-ceashyr-ink">
              Belum ada baris item penjualan
            </p>
            <p className="text-xs text-ceashyr-muted leading-relaxed">
              Foto tidak menampilkan baris item yang dapat dikenali. Perbaiki
              teks di sebelah kiri atau klik &ldquo;Tambah item&rdquo; untuk
              memasukkan item secara manual.
            </p>
          </div>
        ) : (
          <div className="space-y-3 max-h-[430px] overflow-y-auto pr-1">
            {extractedItems.map((item) => {
              const isMatched = Boolean(item.matchedProductId);
              return (
                <div
                  key={item.id}
                  className="rounded-xl bg-ceashyr-field border border-ceashyr-border p-3.5 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <select
                        value={item.matchedProductId ?? "__manual__"}
                        onChange={(e) =>
                          onSelectCatalogProduct(item.id, e.target.value)
                        }
                        aria-label={`Pilih produk katalog untuk ${item.productName}`}
                        className="ceashyr-input h-8 text-xs"
                      >
                        <option value="__manual__">
                          -- Item manual / belum cocok katalog --
                        </option>
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} ({formatRupiah(p.price, true)})
                          </option>
                        ))}
                      </select>

                      {!isMatched && (
                        <input
                          type="text"
                          value={item.productName}
                          onChange={(e) =>
                            onUpdateManualName(item.id, e.target.value)
                          }
                          placeholder="Nama produk..."
                          className="ceashyr-input h-8 text-xs"
                        />
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => onRemoveItem(item.id)}
                      aria-label={`Hapus ${item.productName}`}
                      className="w-8 h-8 rounded-lg bg-ceashyr-cream border border-ceashyr-border text-ceashyr-muted hover:text-ceashyr-red flex items-center justify-center shrink-0 transition-colors duration-150 ease-ceashyr"
                    >
                      <CloseIcon className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] text-ceashyr-muted">
                        Harga
                      </span>
                      <input
                        type="number"
                        min={0}
                        value={item.unitPrice}
                        onChange={(e) =>
                          onSetPrice(
                            item.id,
                            Math.max(0, Number(e.target.value) || 0)
                          )
                        }
                        aria-label={`Harga satuan ${item.productName}`}
                        className="ceashyr-input h-8 w-24 text-xs font-mono tabular-nums text-right"
                      />
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onAdjustQty(item.id, -1)}
                        aria-label={`Kurangi ${item.productName}`}
                        className="w-7 h-7 rounded-lg bg-ceashyr-cream border border-ceashyr-border text-ceashyr-ink flex items-center justify-center hover:bg-ceashyr-peach transition-colors duration-150 ease-ceashyr"
                      >
                        <MinusIcon className="w-3.5 h-3.5" />
                      </button>
                      <input
                        type="number"
                        min={0}
                        max={500}
                        value={item.qtySold}
                        onChange={(e) =>
                          onSetQty(
                            item.id,
                            Math.max(
                              0,
                              Math.min(500, Math.round(Number(e.target.value) || 0))
                            )
                          )
                        }
                        aria-label={`Jumlah ${item.productName}`}
                        className="ceashyr-input h-7 w-12 px-1 text-center font-mono tabular-nums text-xs font-medium"
                      />
                      <button
                        type="button"
                        onClick={() => onAdjustQty(item.id, 1)}
                        aria-label={`Tambah ${item.productName}`}
                        className="w-7 h-7 rounded-lg bg-ceashyr-orange text-ceashyr-on-orange flex items-center justify-center hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr"
                      >
                        <PlusIcon className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-24 text-right font-mono tabular-nums text-xs font-medium text-ceashyr-orange">
                        {formatRupiah(item.subtotal, true)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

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
          disabled={isSaving || !hasItems}
          onClick={onSaveDigitalReport}
          className="w-full h-10 rounded-lg bg-ceashyr-orange text-ceashyr-on-orange text-sm font-medium hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr disabled:opacity-50"
        >
          {isSaving ? "Menyimpan..." : "Simpan rekap digital"}
        </button>
      </SurfaceCard>
    </div>
  );
}
