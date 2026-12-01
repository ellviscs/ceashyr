"use client";

import React from "react";
import { MinusIcon, PlusIcon } from "@/components/layout/SidebarIcons";
import type { DailyClosingRow } from "@/features/pos/hooks/useDailyClosing";
import { getProductStockStatus } from "@/features/products/stock-status";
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
  const stockStatus = getProductStockStatus(openingStock, product.minStock);

  let badgeText = "0 terjual";
  let badgeClass = "bg-white/15 text-ceashyr-forest-sub";
  if (fieldError) {
    badgeText = "Tidak valid";
    badgeClass = "bg-ceashyr-red text-white";
  } else if (isOutOfStock) {
    badgeText = "Stok habis";
    badgeClass = "bg-white/15 text-ceashyr-forest-sub";
  } else if (soldQty > 0) {
    badgeText = `Terjual ${soldQty} pcs`;
    badgeClass = "bg-ceashyr-orange text-white";
  } else if (stockStatus === "low") {
    badgeText = "Menipis";
    badgeClass = "bg-ceashyr-amber-ink text-white";
  }

  return (
    <div
      className={`rounded-xl overflow-hidden border bg-ceashyr-cream shadow-ceashyr-box flex flex-col justify-between transition-[border-color,box-shadow] duration-150 ease-ceashyr ${
        fieldError
          ? "border-ceashyr-red ring-1 ring-ceashyr-red/40"
          : soldQty > 0
            ? "border-ceashyr-orange ring-1 ring-ceashyr-orange/35"
            : "border-ceashyr-border"
      }`}
    >
      {/* Header Hijau Hutan mengikuti ProductCard Ceashyr */}
      <div className="bg-ceashyr-forest px-4 py-3.5 text-white min-h-[88px] flex flex-col justify-between gap-2.5">
        <div className="flex items-start justify-between gap-2">
          <span className="min-w-0 text-[15px] font-medium leading-snug line-clamp-2">
            {product.name}
          </span>
          <span
            className={`shrink-0 px-2 py-0.5 rounded-md font-mono tabular-nums text-[11px] font-medium ${badgeClass}`}
          >
            {badgeText}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 font-mono tabular-nums text-xs">
          <span className="text-ceashyr-forest-sub whitespace-nowrap">
            {formatRupiah(product.price, true)} / pcs
          </span>
          <span className="font-medium text-white whitespace-nowrap">
            Stok {openingStock} (Min {product.minStock})
          </span>
        </div>
      </div>

      {/* Area Kontrol Sisa Stok & Kalkulasi Terjual */}
      <div className="p-3.5 bg-ceashyr-field/70 flex-1 flex flex-col justify-between gap-3">
        <div>
          <label
            htmlFor={`remaining-${product.id}`}
            className="block text-[11px] font-medium text-ceashyr-muted mb-1.5"
          >
            Sisa stok hari ini
          </label>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isInputDisabled || remainingStock <= 0}
              onClick={() => onStepRemaining(-1)}
              aria-label={`Kurangi sisa stok ${product.name}`}
              className="w-8 h-9 rounded-lg bg-ceashyr-cream border border-ceashyr-border text-ceashyr-ink flex items-center justify-center hover:bg-ceashyr-peach transition-colors duration-150 ease-ceashyr disabled:opacity-40 disabled:cursor-not-allowed"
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
              className="w-8 h-9 rounded-lg bg-ceashyr-orange text-white flex items-center justify-center hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <PlusIcon className="w-3.5 h-3.5" />
            </button>
          </div>

          {fieldError && (
            <p className="mt-1.5 text-[11px] font-medium text-ceashyr-red">
              {fieldError}
            </p>
          )}
        </div>

        <div className="pt-2 border-t border-ceashyr-border flex items-center justify-between text-xs">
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
