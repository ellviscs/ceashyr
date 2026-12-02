"use client";

import React from "react";
import Link from "next/link";
import { CheckIcon } from "@/components/layout/SidebarIcons";
import { formatDateTimeId, formatRupiah } from "@/lib/formatters";
import type { Transaction } from "@/types";

interface TransactionReceiptProps {
  transaction: Transaction;
  onNewSale: () => void;
}

/**
 * Ringkasan nota transaksi tersimpan setelah kasir menyimpan penjualan (US-05).
 */
export function TransactionReceipt({
  transaction,
  onNewSale,
}: TransactionReceiptProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2.5">
        <span className="w-6 h-6 rounded-md bg-ceashyr-green-soft text-ceashyr-green flex items-center justify-center shrink-0">
          <CheckIcon className="w-4 h-4" />
        </span>
        <h2 className="text-base font-medium text-ceashyr-ink">
          Nota transaksi tersimpan
        </h2>
      </div>

      <div className="rounded-xl bg-ceashyr-field border border-ceashyr-border divide-y divide-ceashyr-border text-xs">
        <div className="flex items-center justify-between px-3.5 py-2.5">
          <span className="text-ceashyr-muted">No. transaksi</span>
          <span className="font-mono font-medium text-ceashyr-ink">
            {transaction.code}
          </span>
        </div>
        <div className="flex items-center justify-between px-3.5 py-2.5">
          <span className="text-ceashyr-muted">Waktu</span>
          <span className="font-mono tabular-nums text-ceashyr-ink">
            {formatDateTimeId(transaction.createdAt)}
          </span>
        </div>
        <div className="flex items-center justify-between px-3.5 py-2.5">
          <span className="text-ceashyr-muted">Jumlah item</span>
          <span className="font-mono tabular-nums font-medium text-ceashyr-ink">
            {transaction.totalItems} pcs
          </span>
        </div>
        <div className="flex items-center justify-between px-3.5 py-3">
          <span className="text-ceashyr-muted">Total bayar</span>
          <span className="font-mono tabular-nums text-base font-medium text-ceashyr-orange">
            {formatRupiah(transaction.totalAmount, true)}
          </span>
        </div>
      </div>

      <div className="space-y-2">
        <button
          type="button"
          onClick={onNewSale}
          className="w-full h-10 rounded-lg bg-ceashyr-orange text-ceashyr-on-orange text-sm font-medium hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr"
        >
          Catat penjualan baru
        </button>
        <Link
          href="/laporan"
          className="w-full h-9 rounded-lg bg-ceashyr-field border border-ceashyr-border hover:border-ceashyr-border-strong text-xs font-medium text-ceashyr-ink flex items-center justify-center transition-colors duration-150 ease-ceashyr"
        >
          Lihat &amp; edit di Laporan →
        </Link>
      </div>
    </div>
  );
}
