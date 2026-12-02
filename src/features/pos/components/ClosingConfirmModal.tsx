"use client";

import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import { AlertTriangleIcon, CloseIcon } from "@/components/layout/SidebarIcons";
import type { DailyClosingRow } from "@/features/pos/hooks/useDailyClosing";
import { formatDateLongId, formatRupiah } from "@/lib/formatters";
import { parseLocalDateKey } from "@/lib/reports/sales-report";

interface ClosingConfirmModalProps {
  mode: "create" | "edit";
  todayKey: string;
  soldRows: DailyClosingRow[];
  totalSoldItems: number;
  totalRevenue: number;
  isSaving: boolean;
  onCancel: () => void;
  onConfirm: () => Promise<void>;
}

/**
 * Modal konfirmasi tutup toko harian (React Portal) agar kasir yakin sebelum menyimpan.
 */
export function ClosingConfirmModal({
  mode,
  todayKey,
  soldRows,
  totalSoldItems,
  totalRevenue,
  isSaving,
  onCancel,
  onConfirm,
}: ClosingConfirmModalProps) {
  const formattedDate = formatDateLongId(parseLocalDateKey(todayKey));

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isSaving) {
        onCancel();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onCancel, isSaving]);

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="closing-confirm-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSaving) {
          onCancel();
        }
      }}
      className="fixed inset-0 z-50 bg-[var(--ceashyr-overlay)] backdrop-blur-[2px] flex items-center justify-center p-4"
    >
      <div className="w-full max-w-[480px] max-h-[90vh] overflow-y-auto rounded-xl bg-ceashyr-cream border border-ceashyr-border p-5 sm:p-6 shadow-ceashyr-float space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="w-10 h-10 rounded-xl bg-ceashyr-amber-bg border border-ceashyr-amber-border text-ceashyr-amber-ink flex items-center justify-center shrink-0">
              <AlertTriangleIcon className="w-5 h-5" />
            </span>
            <div>
              <h2
                id="closing-confirm-title"
                className="text-base font-medium text-ceashyr-ink"
              >
                {mode === "edit"
                  ? "Simpan perubahan rekap tutup toko?"
                  : "Yakin ingin tutup toko hari ini?"}
              </h2>
              <p className="text-xs text-ceashyr-muted mt-0.5">{formattedDate}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCancel}
            disabled={isSaving}
            aria-label="Tutup konfirmasi tutup toko"
            className="w-8 h-8 rounded-lg bg-ceashyr-field border border-ceashyr-border text-ceashyr-secondary hover:text-ceashyr-ink flex items-center justify-center transition-colors duration-150 ease-ceashyr shrink-0"
          >
            <CloseIcon className="w-4 h-4" />
          </button>
        </div>

        {/* Ringkasan Angka */}
        <div className="rounded-xl bg-ceashyr-field border border-ceashyr-border px-4 py-3 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs text-ceashyr-muted">Ringkasan penjualan</p>
            <p className="font-mono tabular-nums text-xs font-medium text-ceashyr-ink mt-0.5">
              {soldRows.length} produk · {totalSoldItems} pcs terjual
            </p>
          </div>
          <p className="font-mono tabular-nums text-lg font-medium text-ceashyr-orange">
            {formatRupiah(totalRevenue, true)}
          </p>
        </div>

        {/* Rincian Produk Terjual */}
        {soldRows.length > 0 && (
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-ceashyr-ink">
              Daftar produk terjual
            </p>
            <div className="max-h-48 overflow-y-auto rounded-xl bg-ceashyr-field/70 border border-ceashyr-border divide-y divide-ceashyr-border text-xs">
              {soldRows.map((row) => (
                <div
                  key={row.product.id}
                  className="px-3 py-2 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-ceashyr-ink truncate">
                      {row.product.name}
                    </p>
                    <p className="font-mono tabular-nums text-[11px] text-ceashyr-muted">
                      Stok {row.openingStock} → Sisa {row.remainingStock}
                    </p>
                  </div>
                  <div className="text-right font-mono tabular-nums shrink-0">
                    <p className="font-medium text-ceashyr-ink">
                      {row.soldQty} pcs
                    </p>
                    <p className="text-[11px] text-ceashyr-orange">
                      {formatRupiah(row.subtotal, true)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <p className="rounded-lg bg-ceashyr-amber-bg border border-ceashyr-amber-border text-ceashyr-amber-ink px-3.5 py-2.5 text-xs leading-relaxed">
          Stok sistem akan diperbarui sesuai sisa stok fisik yang dicatat. Jika
          ada kesalahan input, catatan rekap tetap dapat diedit kembali.
        </p>

        {/* Tombol Aksi */}
        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            disabled={isSaving}
            onClick={onCancel}
            className="h-10 rounded-lg bg-ceashyr-cream border border-ceashyr-border-strong text-ceashyr-ink text-xs font-medium hover:bg-ceashyr-field transition-colors duration-150 ease-ceashyr disabled:opacity-50"
          >
            Batal, periksa lagi
          </button>
          <button
            type="button"
            disabled={isSaving}
            onClick={() => void onConfirm()}
            className="h-10 rounded-lg bg-ceashyr-orange text-ceashyr-on-orange text-xs font-medium hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr disabled:opacity-50"
          >
            {isSaving
              ? "Menyimpan..."
              : mode === "edit"
                ? "Ya, simpan perubahan"
                : "Ya, tutup toko hari ini"}
          </button>
        </div>
      </div>
    </div>
  );

  if (typeof document === "undefined") {
    return null;
  }

  return createPortal(modalContent, document.body);
}
