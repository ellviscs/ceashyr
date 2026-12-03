"use client";

import React from "react";
import {
  AlertTriangleIcon,
  ArrowRightIcon,
} from "@/components/layout/SidebarIcons";
import {
  getProductStockStatus,
  getStockAlertSummary,
  isConsignmentProduct,
} from "@/features/products/stock-status";
import type { Product } from "@/types";

interface StockAlertBannerProps {
  products: Product[];
  onFilterLowStock?: () => void;
  onSelectProduct?: (product: Product) => void;
}

/**
 * Daftar & banner peringatan otomatis untuk produk dengan stok <= batas minimum (US-09 & US-11).
 */
export function StockAlertBanner({
  products,
  onFilterLowStock,
  onSelectProduct,
}: StockAlertBannerProps) {
  const { outOfStock, lowStock, allAlerts } = getStockAlertSummary(products);

  if (allAlerts.length === 0) return null;

  const hasOut = outOfStock.length > 0;

  return (
    <section
      aria-label="Peringatan stok menipis dan habis"
      className={`rounded-xl border px-4 py-3.5 space-y-2.5 ${
        hasOut
          ? "bg-ceashyr-red-soft border-ceashyr-red/40 text-ceashyr-ink"
          : "bg-ceashyr-amber-bg border-ceashyr-amber-border text-ceashyr-amber-ink"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs md:text-sm font-medium">
          <span
            className={`w-6 h-6 rounded-md inline-flex items-center justify-center shrink-0 ${
              hasOut
                ? "bg-ceashyr-red/15 text-ceashyr-red"
                : "bg-ceashyr-amber-ink/15 text-ceashyr-amber-ink"
            }`}
          >
            <AlertTriangleIcon className="w-3.5 h-3.5" />
          </span>
          <span>
            Peringatan stok:{" "}
            {outOfStock.length > 0 ? `${outOfStock.length} habis` : ""}
            {outOfStock.length > 0 && lowStock.length > 0 ? " · " : ""}
            {lowStock.length > 0
              ? `${lowStock.length} menipis (≤ batas minimum)`
              : ""}
          </span>
        </div>

        {onFilterLowStock && (
          <button
            type="button"
            onClick={onFilterLowStock}
            className="h-8 px-3 rounded-lg bg-ceashyr-cream border border-ceashyr-border text-ceashyr-ink text-xs font-medium hover:bg-ceashyr-field transition-colors duration-150 ease-ceashyr inline-flex items-center gap-1"
          >
            <span>Filter stok menipis</span>
            <ArrowRightIcon className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {allAlerts.map((product) => {
          const isConsignment = isConsignmentProduct(product);
          const status = getProductStockStatus(
            product.stock,
            product.minStock,
            isConsignment
          );
          const isOut = status === "out";
          return (
            <button
              key={product.id}
              type="button"
              onClick={() => onSelectProduct?.(product)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors duration-150 ease-ceashyr ${
                isOut
                  ? "bg-ceashyr-cream border-ceashyr-red/50 text-ceashyr-red hover:bg-ceashyr-red-soft"
                  : "bg-ceashyr-cream border-ceashyr-amber-border text-ceashyr-amber-ink hover:bg-ceashyr-amber-bg"
              }`}
            >
              <AlertTriangleIcon className="w-3.5 h-3.5 shrink-0" />
              <span>{product.name}</span>
              <span className="font-mono tabular-nums opacity-85">
                {isConsignment
                  ? `(Stok ${product.stock})`
                  : `(Stok ${product.stock} / Min ${product.minStock})`}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
