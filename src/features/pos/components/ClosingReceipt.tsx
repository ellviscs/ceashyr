"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRightIcon,
  CheckIcon,
  PencilIcon,
} from "@/components/layout/SidebarIcons";
import { formatDateTimeId, formatRupiah } from "@/lib/formatters";
import type { Transaction, UserRole } from "@/types";

interface ClosingReceiptProps {
  transaction: Transaction;
  role?: UserRole;
  onEditClosing?: () => void;
}

/**
 * Nota rekap tutup toko harian tersimpan (dapat diedit bila ada salah input).
 */
export function ClosingReceipt({
  transaction,
  onEditClosing,
}: ClosingReceiptProps) {
  const closingItems = transaction.closingItems ?? [];

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2.5">
        <span className="w-6 h-6 rounded-md bg-ceashyr-green-soft text-ceashyr-green flex items-center justify-center shrink-0">
          <CheckIcon className="w-4 h-4" />
        </span>
        <div>
          <h2 className="text-base font-medium text-ceashyr-ink">
            Rekap tutup toko tersimpan
          </h2>
          <p className="text-xs text-ceashyr-muted">
            Tercatat 1× untuk hari ini
          </p>
        </div>
      </div>

      <div className="rounded-xl bg-ceashyr-field border border-ceashyr-border divide-y divide-ceashyr-border text-xs">
        <div className="flex items-center justify-between px-3.5 py-2.5">
          <span className="text-ceashyr-muted">No. rekap</span>
          <span className="font-mono font-medium text-ceashyr-ink">
            {transaction.code}
          </span>
        </div>
        <div className="flex items-center justify-between px-3.5 py-2.5">
          <span className="text-ceashyr-muted">Waktu tutup toko</span>
          <span className="font-mono tabular-nums text-ceashyr-ink">
            {formatDateTimeId(transaction.createdAt)}
          </span>
        </div>
        <div className="flex items-center justify-between px-3.5 py-2.5">
          <span className="text-ceashyr-muted">Total terjual</span>
          <span className="font-mono tabular-nums font-medium text-ceashyr-ink">
            {transaction.totalItems} pcs
          </span>
        </div>
        <div className="flex items-center justify-between px-3.5 py-3">
          <span className="text-ceashyr-muted">Total penjualan</span>
          <span className="font-mono tabular-nums text-base font-medium text-ceashyr-orange">
            {formatRupiah(transaction.totalAmount, true)}
          </span>
        </div>
      </div>

      {closingItems.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-medium text-ceashyr-ink">
            Rincian stok &amp; penjualan hari ini
          </p>
          <div className="rounded-xl bg-ceashyr-field border border-ceashyr-border divide-y divide-ceashyr-border text-xs">
            {closingItems.map((item) => (
              <div
                key={item.productId}
                className="px-3 py-2.5 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="font-medium text-ceashyr-ink truncate">
                    {item.name}
                  </p>
                  <p className="font-mono tabular-nums text-[11px] text-ceashyr-muted">
                    Memori {item.openingStock} → Sisa {item.remainingStock}
                  </p>
                </div>
                <div className="text-right font-mono tabular-nums shrink-0">
                  <p className="font-medium text-ceashyr-ink">
                    {item.soldQty} pcs
                  </p>
                  <p className="text-[11px] font-medium text-ceashyr-orange">
                    {formatRupiah(item.subtotal, true)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-2">
        {onEditClosing && (
          <button
            type="button"
            onClick={onEditClosing}
            className="w-full h-10 px-4 rounded-lg bg-ceashyr-cream border border-ceashyr-border-strong text-ceashyr-ink text-xs font-medium hover:bg-ceashyr-field transition-colors duration-150 ease-ceashyr inline-flex items-center justify-center gap-1.5"
          >
            <PencilIcon className="w-3.5 h-3.5" />
            <span>Edit rekap hari ini</span>
          </button>
        )}

        <Link
          href="/laporan"
          className="w-full h-10 px-4 rounded-lg bg-ceashyr-ink text-ceashyr-cream text-xs font-medium hover:opacity-90 transition-opacity duration-150 ease-ceashyr inline-flex items-center justify-center gap-1.5"
        >
          <span>Lihat laporan penjualan</span>
          <ArrowRightIcon className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
}
