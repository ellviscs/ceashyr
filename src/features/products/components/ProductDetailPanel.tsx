"use client";

import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import { CloseIcon, PencilIcon } from "@/components/layout/SidebarIcons";
import { getProductStockStatus } from "@/features/products/stock-status";
import { formatRupiah } from "@/lib/formatters";
import type { Product } from "@/types";

interface ProductDetailPanelProps {
  product: Product;
  isPengelola: boolean;
  onClose: () => void;
  onEdit: (product: Product) => void;
}

/**
 * Modal popup detail produk terpilih (US-01, US-02, US-09).
 */
export function ProductDetailPanel({
  product,
  isPengelola,
  onClose,
  onEdit,
}: ProductDetailPanelProps) {
  const status = getProductStockStatus(product.stock, product.minStock);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-product-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
      className="fixed inset-0 z-50 bg-[var(--ceashyr-overlay)] backdrop-blur-[2px] flex items-center justify-center p-4"
    >
      <div className="w-full max-w-[460px] overflow-hidden rounded-xl bg-ceashyr-cream border border-ceashyr-border p-5 sm:p-6 shadow-ceashyr-float space-y-4 animate-ceashyr-enter">
        <div className="flex items-center justify-between gap-2">
          <h2
            id="detail-product-title"
            className="text-base font-medium text-ceashyr-ink"
          >
            Detail produk
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup detail produk"
            className="w-8 h-8 rounded-lg bg-ceashyr-field border border-ceashyr-border text-ceashyr-secondary hover:text-ceashyr-ink flex items-center justify-center transition-colors duration-150 ease-ceashyr"
          >
            <CloseIcon className="w-4 h-4" />
          </button>
        </div>

        {product.imageUrl && (
          <div className="h-40 w-full rounded-xl overflow-hidden border border-ceashyr-border bg-ceashyr-field">
            <img
              src={product.imageUrl}
              alt={product.name}
              className="w-full h-full object-cover"
            />
          </div>
        )}

        <div
          className={`rounded-xl bg-ceashyr-field border border-ceashyr-border border-l-2 p-4 space-y-1 min-w-0 ${
            status === "out"
              ? "border-l-ceashyr-red"
              : status === "low"
                ? "border-l-ceashyr-amber-ink"
                : "border-l-ceashyr-green"
          }`}
        >
          <p className="text-base font-medium text-ceashyr-ink truncate">{product.name}</p>
          <p className="text-xs text-ceashyr-muted truncate">
            {product.category || "Produk Kantin"} · Produk Kantin Aktif
          </p>
        </div>

        <div className="space-y-2.5 text-sm">
          {product.consignorPrice !== undefined && (
            <div className="flex items-center justify-between gap-3">
              <span className="text-ceashyr-muted text-xs shrink-0">
                Harga titipan (seller)
              </span>
              <span className="font-mono tabular-nums font-medium text-ceashyr-secondary truncate min-w-0">
                {formatRupiah(product.consignorPrice, true)}
              </span>
            </div>
          )}
          <div className="flex items-center justify-between gap-3">
            <span className="text-ceashyr-muted text-xs shrink-0">
              {product.consignorPrice !== undefined
                ? "Harga jual kantin"
                : "Harga jual"}
            </span>
            <span className="font-mono tabular-nums font-medium text-ceashyr-ink truncate min-w-0">
              {formatRupiah(product.price, true)}
            </span>
          </div>
          {product.consignorPrice !== undefined && (
            <div className="flex items-center justify-between gap-3">
              <span className="text-ceashyr-muted text-xs shrink-0">
                Margin kantin
              </span>
              <span
                className={`font-mono tabular-nums text-xs font-medium truncate min-w-0 ${
                  product.price - product.consignorPrice >= 0
                    ? "text-ceashyr-green"
                    : "text-ceashyr-amber-ink"
                }`}
              >
                {product.price - product.consignorPrice >= 0 ? "+" : "-"}
                {formatRupiah(Math.abs(product.price - product.consignorPrice), true)}
              </span>
            </div>
          )}
          <div className="flex items-center justify-between gap-3">
            <span className="text-ceashyr-muted text-xs shrink-0">Stok tersedia</span>
            <span className="font-mono tabular-nums font-medium text-ceashyr-ink truncate min-w-0">
              {product.stock} unit
            </span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-ceashyr-muted text-xs shrink-0">
              Batas stok minimum
            </span>
            <span className="font-mono tabular-nums font-medium text-ceashyr-ink truncate min-w-0">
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
          <div className="flex items-center justify-between gap-2">
            <span className="text-ceashyr-muted text-xs">Jenis produk</span>
            {product.ownershipType === "consignment" ||
            product.consignorName ||
            product.consignorPrice !== undefined ? (
              <span className="px-2 py-0.5 rounded-md bg-ceashyr-peach text-ceashyr-peach-ink text-xs font-medium truncate max-w-[260px]">
                Titipan{product.consignorName ? ` · ${product.consignorName}` : ""}
              </span>
            ) : (
              <span className="text-xs text-ceashyr-secondary">
                Produk sendiri (Kantin KWU)
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onEdit(product)}
          className="w-full h-10 rounded-lg bg-ceashyr-orange text-ceashyr-on-orange text-xs font-medium hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr inline-flex items-center justify-center gap-1.5"
        >
          <PencilIcon className="w-3.5 h-3.5" />
          <span>Edit produk</span>
        </button>
      </div>
    </div>
  );

  if (typeof document === "undefined") {
    return null;
  }

  return createPortal(modalContent, document.body);
}
