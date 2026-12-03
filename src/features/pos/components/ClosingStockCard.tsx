"use client";

import React from "react";
import { MinusIcon, PlusIcon } from "@/components/layout/SidebarIcons";
import type { DailyClosingRow } from "@/features/pos/hooks/useDailyClosing";
import {
  getProductStockStatus,
  isConsignmentProduct,
} from "@/features/products/stock-status";
import { formatRupiah } from "@/lib/formatters";

interface ClosingStockCardProps {
  row: DailyClosingRow;
  locked: boolean;
  onChangeRemaining: (value: string) => void;
  onStepRemaining: (delta: number) => void;
}

/**
 * Kartu input sisa stok fisik harian per produk untuk menghitung penjualan tutup toko.
 */
export function ClosingStockCard({
  row,
  locked,
  onChangeRemaining,
  onStepRemaining,
}: ClosingStockCardProps) {
  const {
    product,
    openingStock,
    rawInput,
    remainingStock,
    soldQty,
    subtotal,
    fieldError,
  } = row;
  const isOutOfStock = openingStock === 0;
  const isInputDisabled = locked || isOutOfStock;
  const isConsignment = isConsignmentProduct(product);
  const stockStatus = getProductStockStatus(
    openingStock,
    product.minStock,
    isConsignment
  );

  let badgeText = "0 terjual";
  let badgeClass =
    "bg-ceashyr-field text-ceashyr-muted border border-ceashyr-border";
  if (fieldError) {
    badgeText = "Tidak valid";
    badgeClass =
      "bg-ceashyr-red-soft text-ceashyr-red border border-ceashyr-red/30";
  } else if (isOutOfStock) {
    badgeText = "Stok habis";
    badgeClass =
      "bg-ceashyr-field text-ceashyr-muted border border-ceashyr-border";
  } else if (soldQty > 0) {
    badgeText = `Terjual ${soldQty} pcs`;
    badgeClass =
      "bg-ceashyr-peach text-ceashyr-peach-ink border border-ceashyr-orange/30";
  } else if (stockStatus === "low") {
    badgeText = "Menipis";
    badgeClass =
      "bg-ceashyr-amber-bg text-ceashyr-amber-ink border border-ceashyr-amber-border";
  }

  const cardBorderClass = fieldError
    ? "border-ceashyr-red ring-1 ring-ceashyr-red/40 before:bg-ceashyr-red"
    : soldQty > 0
      ? "border-ceashyr-orange ring-1 ring-ceashyr-orange/35 before:bg-ceashyr-orange"
      : "border-ceashyr-border before:bg-ceashyr-border-strong";

  return (
    <div
      className={`relative rounded-xl overflow-hidden border bg-ceashyr-cream shadow-ceashyr-card flex flex-col justify-between transition-[border-color,box-shadow] duration-150 ease-ceashyr before:content-[''] before:absolute before:left-0 before:top-3 before:bottom-3 before:w-[3px] before:rounded-r-full ${cardBorderClass}`}
    >
      {/* Header Buku Kas Produk */}
      <div className="px-4 pl-5 py-3.5 min-h-[88px] flex flex-col justify-between gap-2.5 border-b border-dashed border-ceashyr-border">
        <div className="flex items-start justify-between gap-2">
          <span className="min-w-0 text-[15px] font-medium text-ceashyr-ink leading-snug line-clamp-2">
            {product.name}
          </span>
          <span
            className={`shrink-0 px-2 py-0.5 rounded-md font-mono tabular-nums text-xs font-medium ${badgeClass}`}
          >
            {badgeText}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 font-mono tabular-nums text-xs">
          <span className="text-ceashyr-secondary whitespace-nowrap">
            {formatRupiah(product.price, true)} / pcs
          </span>
          <span className="font-medium text-ceashyr-muted whitespace-nowrap">
            {isConsignment
              ? `Stok ${openingStock}`
              : `Stok ${openingStock} (Min ${product.minStock})`}
          </span>
        </div>
      </div>

      {/* Area Kontrol Sisa Stok & Kalkulasi Terjual */}
      <div className="p-3.5 pl-5 bg-ceashyr-field/60 flex-1 flex flex-col justify-between gap-3">
        <div>
          <label
            htmlFor={`remaining-${product.id}`}
            className="block text-xs font-medium text-ceashyr-muted mb-1.5"
          >
            Sisa stok hari ini
          </label>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isInputDisabled || remainingStock <= 0}
              onClick={() => onStepRemaining(-1)}
              aria-label={`Kurangi sisa stok ${product.name}`}
              className="w-9 h-9 rounded-lg bg-ceashyr-cream border border-ceashyr-border text-ceashyr-ink flex items-center justify-center hover:bg-ceashyr-peach transition-colors duration-150 ease-ceashyr disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <MinusIcon className="w-3.5 h-3.5" />
            </button>

            <input
              id={`remaining-${product.id}`}
              type="text"
              inputMode="numeric"
              disabled={isInputDisabled}
              value={rawInput}
              onChange={(e) => onChangeRemaining(e.target.value)}
              aria-label={`Input sisa stok ${product.name}`}
              className={`flex-1 min-w-0 h-9 px-2.5 rounded-lg border text-center font-mono tabular-nums text-sm font-medium focus:outline-none transition-colors duration-150 ease-ceashyr disabled:bg-ceashyr-border/40 disabled:text-ceashyr-muted ${
                fieldError
                  ? "border-ceashyr-red bg-ceashyr-red-soft/50 text-ceashyr-red"
                  : "border-ceashyr-border bg-ceashyr-cream text-ceashyr-ink focus:border-ceashyr-orange"
              }`}
            />

            <button
              type="button"
              disabled={isInputDisabled || remainingStock >= openingStock}
              onClick={() => onStepRemaining(1)}
              aria-label={`Tambah sisa stok ${product.name}`}
              className="w-9 h-9 rounded-lg bg-ceashyr-orange text-ceashyr-on-orange flex items-center justify-center hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <PlusIcon className="w-3.5 h-3.5" />
            </button>
          </div>

          {fieldError && (
            <p className="mt-1.5 text-xs font-medium text-ceashyr-red">
              {fieldError}
            </p>
          )}
        </div>

        <div className="pt-2.5 border-t border-dashed border-ceashyr-border flex items-center justify-between text-xs">
          <span className="text-ceashyr-muted">
            Terjual{" "}
            <strong className="font-mono tabular-nums font-medium text-ceashyr-ink">
              {soldQty} pcs
            </strong>
          </span>
          <span
            className={`font-mono tabular-nums font-medium ${
              soldQty > 0 ? "text-ceashyr-orange" : "text-ceashyr-muted"
            }`}
          >
            {formatRupiah(subtotal, true)}
          </span>
        </div>
      </div>
    </div>
  );
}
