"use client";

import React from "react";
import {
  GridIcon,
  ListIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
} from "@/components/layout/SidebarIcons";
import type { ProductCategoryFilter } from "@/types";

export type ProductCatalogLayout = "grid" | "list";

interface ProductToolbarProps {
  searchQuery: string;
  categoryFilter: ProductCategoryFilter;
  layout: ProductCatalogLayout;
  isEditMode: boolean;
  isPengelola: boolean;
  alertCount: number;
  onSearchChange: (value: string) => void;
  onCategoryChange: (filter: ProductCategoryFilter) => void;
  onLayoutChange: (layout: ProductCatalogLayout) => void;
  onToggleEditMode: () => void;
  onAddProduct: () => void;
}

const FILTER_OPTIONS: Array<{ key: ProductCategoryFilter; label: string }> = [
  { key: "all", label: "Semua" },
  { key: "makanan", label: "Makanan" },
  { key: "minuman", label: "Minuman" },
  { key: "low_stock", label: "Stok menipis" },
];

/**
 * Toolbar katalog produk: pencarian, filter kategori/stok menipis,
 * switcher List/Grid, mode Edit, dan Tambah Produk.
 */
export function ProductToolbar({
  searchQuery,
  categoryFilter,
  layout,
  isEditMode,
  isPengelola,
  alertCount,
  onSearchChange,
  onCategoryChange,
  onLayoutChange,
  onToggleEditMode,
  onAddProduct,
}: ProductToolbarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      {/* Pencarian & Filter */}
      <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
        <div className="relative flex-1 min-w-[180px] max-w-[260px]">
          <SearchIcon className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-ceashyr-muted pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Cari produk atau penitip..."
            aria-label="Cari produk atau nama penitip"
            className="w-full h-9 pl-9 pr-3 rounded-lg bg-ceashyr-cream border border-ceashyr-border text-xs text-ceashyr-ink placeholder:text-ceashyr-muted focus:outline-none focus:border-ceashyr-orange transition-colors duration-150 ease-ceashyr"
          />
        </div>

        <div
          role="group"
          aria-label="Filter kategori dan stok produk"
          className="flex flex-wrap items-center gap-1.5"
        >
          {FILTER_OPTIONS.map((opt) => {
            const isActive = categoryFilter === opt.key;
            const isLowStockPill = opt.key === "low_stock";
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => onCategoryChange(opt.key)}
                className={`h-9 px-3 rounded-lg border text-xs font-medium transition-[background-color,border-color,color] duration-150 ease-ceashyr inline-flex items-center gap-1.5 ${
                  isActive
                    ? "bg-ceashyr-peach border-ceashyr-orange/50 text-ceashyr-peach-ink"
                    : "bg-ceashyr-cream border-ceashyr-border text-ceashyr-secondary hover:text-ceashyr-ink hover:border-ceashyr-border-strong"
                }`}
              >
                <span>{opt.label}</span>
                {isLowStockPill && alertCount > 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded-md font-mono tabular-nums text-xs font-medium leading-none ${
                      isActive
                        ? "bg-ceashyr-orange text-ceashyr-on-orange"
                        : "bg-ceashyr-amber-bg text-ceashyr-amber-ink border border-ceashyr-amber-border"
                    }`}
                  >
                    {alertCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Aksi Kanan: List/Grid, Edit Mode, Tambah Produk */}
      <div className="flex flex-wrap items-center gap-2">
        <div
          role="group"
          aria-label="Mode tampilan daftar produk"
          className="inline-flex items-center p-0.5 rounded-lg bg-ceashyr-field border border-ceashyr-border gap-0.5"
        >
          <button
            type="button"
            onClick={() => onLayoutChange("list")}
            aria-label="Tampilan daftar"
            title="Tampilan daftar"
            className={`w-8 h-8 rounded-md flex items-center justify-center transition-[background-color,color] duration-150 ease-ceashyr ${
              layout === "list"
                ? "bg-ceashyr-cream text-ceashyr-ink shadow-ceashyr-card"
                : "text-ceashyr-muted hover:text-ceashyr-ink"
            }`}
          >
            <ListIcon className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => onLayoutChange("grid")}
            aria-label="Tampilan grid kartu"
            title="Tampilan grid"
            className={`w-8 h-8 rounded-md flex items-center justify-center transition-[background-color,color] duration-150 ease-ceashyr ${
              layout === "grid"
                ? "bg-ceashyr-cream text-ceashyr-ink shadow-ceashyr-card"
                : "text-ceashyr-muted hover:text-ceashyr-ink"
            }`}
          >
            <GridIcon className="w-4 h-4" />
          </button>
        </div>

        {!isPengelola && (
          <>
            <button
              type="button"
              onClick={onToggleEditMode}
              aria-pressed={isEditMode}
              className={`h-9 px-3 rounded-lg border text-xs font-medium transition-colors duration-150 ease-ceashyr inline-flex items-center gap-1.5 ${
                isEditMode
                  ? "bg-ceashyr-ink border-ceashyr-ink text-ceashyr-cream"
                  : "bg-ceashyr-cream border-ceashyr-border-strong text-ceashyr-ink hover:bg-ceashyr-field"
              }`}
            >
              <PencilIcon className="w-3.5 h-3.5" />
              <span>{isEditMode ? "Selesai edit" : "Edit"}</span>
            </button>

            <button
              type="button"
              onClick={onAddProduct}
              className="h-9 px-3.5 rounded-lg bg-ceashyr-orange text-ceashyr-on-orange text-xs font-medium hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr inline-flex items-center gap-1.5"
            >
              <PlusIcon className="w-3.5 h-3.5" />
              <span>Tambah produk</span>
            </button>
          </>
        )}
      </div>
    </div>
  );
}
