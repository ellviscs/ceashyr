"use client";

import React from "react";
import {
  AlertTriangleIcon,
  ImageIcon,
  PencilIcon,
  TrashIcon,
} from "@/components/layout/SidebarIcons";
import {
  getProductStockStatus,
  isConsignmentProduct,
} from "@/features/products/stock-status";
import { formatRupiah } from "@/lib/formatters";
import type { Product, StockAlertStatus } from "@/types";
import type { ProductCatalogLayout } from "./ProductToolbar";

interface ProductCatalogSectionProps {
  products: Product[];
  totalCatalogCount: number;
  selectedProductId?: string;
  layout: ProductCatalogLayout;
  isEditMode: boolean;
  isPengelola: boolean;
  recentlyAdded: boolean;
  onSelectProduct: (product: Product) => void;
  onEditProduct: (product: Product) => void;
  onRequestDeleteProduct?: (product: Product) => void;
}

function getCardBorderClass(
  status: StockAlertStatus,
  selected: boolean
): string {
  if (selected) {
    return "border-ceashyr-orange ring-1 ring-ceashyr-orange/35";
  }
  if (status === "out") {
    return "border-ceashyr-red";
  }
  if (status === "low") {
    return "border-ceashyr-amber-ink/60";
  }
  return "border-ceashyr-border hover:border-ceashyr-border-strong";
}

function StockIndicatorBadge({
  status,
  stock,
  minStock,
  isConsignment,
  isNew,
}: {
  status: StockAlertStatus;
  stock: number;
  minStock: number;
  isConsignment: boolean;
  isNew?: boolean;
}) {
  if (status === "out") {
    return (
      <span className="inline-flex items-center gap-1 font-mono tabular-nums text-xs font-medium text-ceashyr-red">
        <AlertTriangleIcon className="w-3.5 h-3.5 shrink-0" />
        <span>Stok {stock} · Habis</span>
      </span>
    );
  }
  if (status === "low") {
    return (
      <span className="inline-flex items-center gap-1 font-mono tabular-nums text-xs font-medium text-ceashyr-amber-ink">
        <AlertTriangleIcon className="w-3.5 h-3.5 shrink-0" />
        <span>Stok {stock} · Menipis</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 font-mono tabular-nums text-xs font-medium text-ceashyr-ink">
      <span>Stok {stock}</span>
      {isNew && (
        <span className="px-1.5 py-0.5 rounded-md bg-ceashyr-green-soft text-ceashyr-green font-sans text-xs font-medium">
          Baru
        </span>
      )}
      {!isConsignment && (
        <span className="text-xs font-normal text-ceashyr-muted">
          (Min {minStock})
        </span>
      )}
    </span>
  );
}

/**
 * Katalog produk kantin mendukung tampilan Grid 4 kolom dan List,
 * lengkap dengan indikator visual stok minimum dan tombol Edit per kartu.
 */
export function ProductCatalogSection({
  products,
  totalCatalogCount,
  selectedProductId,
  layout,
  isEditMode,
  isPengelola,
  recentlyAdded,
  onSelectProduct,
  onEditProduct,
  onRequestDeleteProduct,
}: ProductCatalogSectionProps) {
  const showEditAction = isEditMode && !isPengelola;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-medium text-ceashyr-muted">
          Menampilkan{" "}
          <span className="font-mono tabular-nums text-ceashyr-ink">
            {products.length}
          </span>{" "}
          dari{" "}
          <span className="font-mono tabular-nums text-ceashyr-ink">
            {totalCatalogCount}
          </span>{" "}
          produk kantin
        </p>
        {recentlyAdded && !isPengelola && (
          <span className="px-2.5 py-1 rounded-md bg-ceashyr-green-soft border border-ceashyr-green/30 text-ceashyr-green text-xs font-medium">
            Tersimpan (+1 produk)
          </span>
        )}
      </div>

      {products.length === 0 ? (
        <div className="rounded-xl bg-ceashyr-cream border border-dashed border-ceashyr-border-strong p-8 text-center space-y-1">
          <p className="text-sm font-medium text-ceashyr-ink">
            Tidak ada produk yang cocok
          </p>
          <p className="text-xs text-ceashyr-muted">
            Ubah kata kunci pencarian atau pilih filter kategori lainnya.
          </p>
        </div>
      ) : layout === "list" ? (
        <div className="space-y-2.5">
          {products.map((product) => {
            const isSel = selectedProductId === product.id;
            const isConsignment = isConsignmentProduct(product);
            const status = getProductStockStatus(
              product.stock,
              product.minStock,
              isConsignment
            );
            return (
              <div
                key={product.id}
                onClick={() => onSelectProduct(product)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelectProduct(product);
                  }
                }}
                className={`overflow-hidden rounded-xl bg-ceashyr-cream border px-4 py-3 shadow-ceashyr-card flex flex-wrap items-center justify-between gap-3 cursor-pointer transition-[border-color,background-color] duration-150 ease-ceashyr ${getCardBorderClass(
                  status,
                  isSel
                )}`}
              >
                <div className="flex items-center gap-3.5 min-w-0 flex-1">
                  <div className="w-14 h-12 rounded-lg bg-ceashyr-field border border-ceashyr-border flex items-center justify-center overflow-hidden shrink-0 text-ceashyr-muted">
                    {product.imageUrl ? (
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <ImageIcon className="w-5 h-5" />
                    )}
                  </div>

                  <div className="min-w-0 space-y-0.5">
                    <p className="text-sm font-medium text-ceashyr-ink truncate">
                      {product.name}
                    </p>
                    <p className="font-mono tabular-nums text-xs text-ceashyr-muted">
                      {formatRupiah(product.price, true)} ·{" "}
                      <span className="font-sans">
                        {product.category || "Produk Kantin"}
                      </span>
                      {isConsignment && (
                        <span className="font-sans text-ceashyr-peach-ink">
                          {" "}· Titipan
                          {product.consignorName
                            ? ` ${product.consignorName}`
                            : ""}
                        </span>
                      )}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <StockIndicatorBadge
                    status={status}
                    stock={product.stock}
                    minStock={product.minStock}
                    isConsignment={isConsignment}
                    isNew={product.isNew}
                  />

                  {showEditAction && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onEditProduct(product);
                        }}
                        className="h-8 px-3 rounded-lg bg-ceashyr-peach border border-ceashyr-orange/35 text-ceashyr-peach-ink text-xs font-medium hover:bg-ceashyr-orange hover:text-ceashyr-on-orange transition-colors duration-150 ease-ceashyr inline-flex items-center gap-1"
                      >
                        <PencilIcon className="w-3 h-3" />
                        <span>Edit</span>
                      </button>
                      {onRequestDeleteProduct && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onRequestDeleteProduct(product);
                          }}
                          aria-label={`Hapus ${product.name}`}
                          className="w-8 h-8 rounded-lg bg-ceashyr-red-soft border border-ceashyr-red/30 text-ceashyr-red hover:bg-ceashyr-red hover:text-white transition-colors duration-150 ease-ceashyr flex items-center justify-center"
                        >
                          <TrashIcon className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {products.map((product) => {
            const isSel = selectedProductId === product.id;
            const isConsignment = isConsignmentProduct(product);
            const status = getProductStockStatus(
              product.stock,
              product.minStock,
              isConsignment
            );
            return (
              <div
                key={product.id}
                onClick={() => onSelectProduct(product)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelectProduct(product);
                  }
                }}
                className={`overflow-hidden rounded-xl bg-ceashyr-cream border p-3.5 shadow-ceashyr-card flex flex-col justify-between gap-3 cursor-pointer transition-[border-color,background-color] duration-150 ease-ceashyr ${getCardBorderClass(
                  status,
                  isSel
                )}`}
              >
                {/* Header Stok & Penanda Peringatan */}
                <div className="flex items-center justify-between gap-2">
                  <StockIndicatorBadge
                    status={status}
                    stock={product.stock}
                    minStock={product.minStock}
                    isConsignment={isConsignment}
                    isNew={product.isNew}
                  />
                </div>

                {/* Area Thumbnail / Placeholder Gambar Produk */}
                <div className="h-24 rounded-lg bg-ceashyr-field border border-ceashyr-border flex items-center justify-center overflow-hidden text-ceashyr-muted">
                  {product.imageUrl ? (
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <ImageIcon className="w-5 h-5" />
                  )}
                </div>

                {/* Footer Nama, Harga & Tombol Edit */}
                <div className="flex items-end justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-ceashyr-ink truncate">
                      {product.name}
                    </p>
                    <p className="font-mono tabular-nums text-xs text-ceashyr-muted truncate mt-0.5">
                      {formatRupiah(product.price, true)}
                    </p>
                    {isConsignment && (
                      <p className="text-xs text-ceashyr-peach-ink truncate mt-0.5">
                        Titipan
                        {product.consignorName
                          ? ` · ${product.consignorName}`
                          : ""}
                      </p>
                    )}
                  </div>

                  {showEditAction && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onEditProduct(product);
                        }}
                        className="shrink-0 h-7 px-2.5 rounded-lg bg-ceashyr-peach border border-ceashyr-orange/35 text-ceashyr-peach-ink text-xs font-medium hover:bg-ceashyr-orange hover:text-ceashyr-on-orange transition-colors duration-150 ease-ceashyr inline-flex items-center gap-1"
                      >
                        <PencilIcon className="w-3 h-3" />
                        <span>Edit</span>
                      </button>
                      {onRequestDeleteProduct && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onRequestDeleteProduct(product);
                          }}
                          aria-label={`Hapus ${product.name}`}
                          className="w-7 h-7 rounded-lg bg-ceashyr-red-soft border border-ceashyr-red/30 text-ceashyr-red hover:bg-ceashyr-red hover:text-white transition-colors duration-150 ease-ceashyr flex items-center justify-center shrink-0"
                        >
                          <TrashIcon className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
