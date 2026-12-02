"use client";

import React from "react";
import {
  CloseIcon,
  PencilIcon,
  PlusIcon,
} from "@/components/layout/SidebarIcons";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { getProductStockStatus } from "@/features/products/stock-status";
import { formatRupiah } from "@/lib/formatters";
import type { Product } from "@/types";

interface ProductDetailPanelProps {
  product: Product;
  isPengelola: boolean;
  onClose: () => void;
  onEdit: (product: Product) => void;
  onAddNew: () => void;
}

/**
 * Panel detail produk terpilih untuk Ketua KWU & Pengelola (US-01, US-02, US-09).
 */
export function ProductDetailPanel({
  product,
  isPengelola,
  onClose,
  onEdit,
  onAddNew,
}: ProductDetailPanelProps) {
  const status = getProductStockStatus(product.stock, product.minStock);

  return (
    <SurfaceCard as="aside" highlight className="p-5 md:p-6 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-medium text-ceashyr-ink">Detail produk</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup detail produk"
          className="w-8 h-8 rounded-lg bg-ceashyr-field border border-ceashyr-border text-ceashyr-secondary hover:text-ceashyr-ink flex items-center justify-center transition-colors duration-150 ease-ceashyr"
        >
          <CloseIcon className="w-4 h-4" />
        </button>
      </div>

      <div
        className={`rounded-xl bg-ceashyr-field border border-ceashyr-border border-l-2 p-4 space-y-1 ${
          status === "out"
            ? "border-l-ceashyr-red"
            : status === "low"
              ? "border-l-ceashyr-amber-ink"
              : "border-l-ceashyr-green"
        }`}
      >
        <p className="text-base font-medium text-ceashyr-ink">{product.name}</p>
        <p className="text-xs text-ceashyr-muted">
          {product.category || "Produk Kantin"} · Produk Kantin Aktif
        </p>
      </div>

      <div className="space-y-2.5 text-sm">
        <div className="flex items-center justify-between">
          <span className="text-ceashyr-muted text-xs">Harga jual</span>
          <span className="font-mono tabular-nums font-medium text-ceashyr-ink">
            {formatRupiah(product.price, true)}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-ceashyr-muted text-xs">Stok tersedia</span>
          <span className="font-mono tabular-nums font-medium text-ceashyr-ink">
            {product.stock} unit
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-ceashyr-muted text-xs">
            Batas stok minimum
          </span>
          <span className="font-mono tabular-nums font-medium text-ceashyr-ink">
            {product.minStock} unit
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-ceashyr-muted text-xs">Status stok</span>
          <span
            className={`px-2 py-0.5 rounded-md text-[11px] font-medium ${
              status === "out"
                ? "bg-ceashyr-red-soft text-ceashyr-red"
                : status === "low"
                  ? "bg-ceashyr-amber-bg text-ceashyr-amber-ink"
                  : "bg-ceashyr-green-soft text-ceashyr-green"
            }`}
          >
            {status === "out"
              ? "Stok habis"
              : status === "low"
                ? "Hampir habis (≤ min)"
                : "Stok aman"}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-ceashyr-muted text-xs">Hak akses</span>
          <span className="text-xs font-medium text-ceashyr-secondary">
            Akses penuh (Admin &amp; Pengelola)
          </span>
        </div>
      </div>

      {isPengelola ? (
        <div className="rounded-lg bg-ceashyr-amber-bg border border-ceashyr-amber-border text-ceashyr-amber-ink px-3.5 py-2.5 text-xs font-medium">
          Masuk sebagai Ketua KWU bila perlu mengedit atau menambah produk baru.
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => onEdit(product)}
            className="h-10 rounded-lg bg-ceashyr-cream border border-ceashyr-border-strong text-ceashyr-ink text-xs font-medium hover:bg-ceashyr-field transition-colors duration-150 ease-ceashyr inline-flex items-center justify-center gap-1.5"
          >
            <PencilIcon className="w-3.5 h-3.5" />
            <span>Edit produk</span>
          </button>
          <button
            type="button"
            onClick={onAddNew}
            className="h-10 rounded-lg bg-ceashyr-orange text-ceashyr-on-orange text-xs font-medium hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr inline-flex items-center justify-center gap-1.5"
          >
            <PlusIcon className="w-3.5 h-3.5" />
            <span>Tambah baru</span>
          </button>
        </div>
      )}
    </SurfaceCard>
  );
}
