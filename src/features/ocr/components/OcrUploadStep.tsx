"use client";

import React, { useState } from "react";
import {
  ImageIcon,
  PaperOcrCameraIcon,
} from "@/components/layout/SidebarIcons";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { formatRupiah } from "@/lib/formatters";
import type { Product } from "@/types";

interface OcrUploadStepProps {
  products: Product[];
  onPickCamera: () => void;
  onPickGallery: () => void;
  onFileDrop: (file: File) => void;
}

/**
 * State 1: Upload foto catatan kertas nyata (kamera, galeri, atau seret & lepas).
 */
export function OcrUploadStep({
  products,
  onPickCamera,
  onPickGallery,
  onFileDrop,
}: OcrUploadStepProps) {
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      onFileDrop(file);
    }
  };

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

        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={onPickGallery}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onPickGallery();
            }
          }}
          className={`rounded-xl border border-dashed p-6 text-center space-y-1.5 cursor-pointer transition-colors duration-150 ease-ceashyr ${
            isDragging
              ? "border-ceashyr-orange bg-ceashyr-peach/40"
              : "border-ceashyr-border-strong bg-ceashyr-field/50 hover:bg-ceashyr-field"
          }`}
        >
          <p className="text-xs font-medium text-ceashyr-ink">
            Klik atau seret foto catatan ke sini
          </p>
          <p className="text-xs text-ceashyr-muted leading-relaxed">
            Format JPG, PNG, atau WebP (maks. 15 MB).
          </p>
        </div>

        <div className="pt-3 border-t border-ceashyr-border space-y-1.5">
          <p className="text-xs font-medium text-ceashyr-secondary">
            Tips agar pembacaan lebih akurat
          </p>
          <ul className="text-xs text-ceashyr-muted space-y-1 list-disc pl-4 leading-relaxed">
            <li>Pastikan cahaya terang, kertas rata, dan tulisan tidak terpotong.</li>
            <li>
              Tulis per baris, misalnya{" "}
              <span className="font-mono text-ceashyr-secondary">
                Air Mineral 600 ml x 4
              </span>{" "}
              atau{" "}
              <span className="font-mono text-ceashyr-secondary">
                Bang-Bang : 3 pcs
              </span>
              .
            </li>
          </ul>
        </div>
      </SurfaceCard>

      <SurfaceCard as="section" className="lg:col-span-7 p-5 md:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-medium text-ceashyr-ink">
            Referensi katalog kantin ({products.length} produk)
          </h2>
          <span className="text-xs text-ceashyr-muted">
            Dipakai untuk mencocokkan nama barang
          </span>
        </div>

        {products.length === 0 ? (
          <p className="text-xs text-ceashyr-muted py-6 text-center">
            Belum ada produk di katalog.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-h-64 overflow-y-auto pr-1">
            {products.map((p) => (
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
        )}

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
