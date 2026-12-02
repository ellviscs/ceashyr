"use client";

import React from "react";
import { MinusIcon, PlusIcon } from "@/components/layout/SidebarIcons";
import { formatRupiah } from "@/lib/formatters";
import type { CartItem } from "@/types";

interface CartPanelProps {
  cart: CartItem[];
  totalItems: number;
  totalAmount: number;
  isSaving?: boolean;
  onUpdateQty: (productId: string, delta: number) => void;
  onSave: () => void;
}

/**
 * Panel daftar keranjang transaksi beserta kontrol jumlah dan tombol simpan (US-05).
 */
export function CartPanel({
  cart,
  totalItems,
  totalAmount,
  isSaving = false,
  onUpdateQty,
  onSave,
}: CartPanelProps) {
  return (
    <>
      <h2 className="text-base font-medium text-ceashyr-ink">
        Keranjang transaksi ({totalItems} item)
      </h2>

      {cart.length === 0 ? (
        <div className="rounded-xl border border-dashed border-ceashyr-border-strong bg-ceashyr-field/50 p-5 text-center">
          <p className="text-xs font-medium text-ceashyr-ink">
            Belum ada barang dipilih
          </p>
          <p className="text-xs text-ceashyr-muted mt-1">
            Ketuk kartu produk di sebelah kiri untuk mencatat penjualan.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {cart.map((item) => (
            <div
              key={item.productId}
              className="rounded-xl bg-ceashyr-field border border-ceashyr-border p-3 space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-ceashyr-ink truncate">
                    {item.name}
                  </p>
                  <p className="font-mono tabular-nums text-[11px] text-ceashyr-muted">
                    × {formatRupiah(item.unitPrice, true)}
                  </p>
                </div>
                <p className="font-mono tabular-nums text-xs font-medium text-ceashyr-orange shrink-0">
                  {formatRupiah(item.subtotal, true)}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onUpdateQty(item.productId, -1)}
                  aria-label={`Kurangi ${item.name}`}
                  className="w-7 h-7 rounded-lg bg-ceashyr-cream border border-ceashyr-border text-ceashyr-ink flex items-center justify-center hover:bg-ceashyr-peach transition-colors duration-150 ease-ceashyr"
                >
                  <MinusIcon className="w-3.5 h-3.5" />
                </button>
                <span className="w-6 text-center font-mono tabular-nums text-xs font-medium text-ceashyr-ink">
                  {item.qty}
                </span>
                <button
                  type="button"
                  onClick={() => onUpdateQty(item.productId, 1)}
                  aria-label={`Tambah ${item.name}`}
                  className="w-7 h-7 rounded-lg bg-ceashyr-orange text-ceashyr-on-orange flex items-center justify-center hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr"
                >
                  <PlusIcon className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between pt-3 border-t border-ceashyr-border">
        <div>
          <p className="text-xs font-medium text-ceashyr-ink">Total penjualan</p>
          <p className="font-mono tabular-nums text-[11px] text-ceashyr-muted">
            {totalItems} item
          </p>
        </div>
        <p className="font-mono tabular-nums text-lg font-medium text-ceashyr-ink">
          {formatRupiah(totalAmount, true)}
        </p>
      </div>

      <button
        type="button"
        disabled={cart.length === 0 || isSaving}
        onClick={onSave}
        className="w-full h-10 rounded-lg bg-ceashyr-orange text-ceashyr-on-orange text-sm font-medium hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr disabled:opacity-45 disabled:cursor-not-allowed"
      >
        {isSaving ? "Menyimpan..." : "Simpan penjualan"}
      </button>
    </>
  );
}

interface MobileCartFloatingBarProps {
  totalItems: number;
  totalAmount: number;
  onScrollToCart: () => void;
}

/**
 * Ringkasan keranjang mengambang khusus layar HP (< 1024px).
 */
export function MobileCartFloatingBar({
  totalItems,
  totalAmount,
  onScrollToCart,
}: MobileCartFloatingBarProps) {
  return (
    <div className="lg:hidden fixed bottom-20 inset-x-3 z-30 rounded-xl bg-ceashyr-cream border border-ceashyr-border-strong text-ceashyr-ink px-4 py-3 shadow-ceashyr-float flex items-center justify-between gap-3">
      <div>
        <p className="font-mono tabular-nums text-xs text-ceashyr-muted">
          {totalItems} item di keranjang
        </p>
        <p className="font-mono tabular-nums text-sm font-medium text-ceashyr-ink">
          {formatRupiah(totalAmount, true)}
        </p>
      </div>
      <button
        type="button"
        onClick={onScrollToCart}
        className="h-9 px-3.5 rounded-lg bg-ceashyr-orange text-ceashyr-on-orange text-xs font-medium"
      >
        Lihat / simpan
      </button>
    </div>
  );
}
