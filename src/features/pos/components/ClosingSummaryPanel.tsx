"use client";

import React, { useState } from "react";
import { ClosingConfirmModal } from "@/features/pos/components/ClosingConfirmModal";
import type { DailyClosingRow } from "@/features/pos/hooks/useDailyClosing";
import { formatDateLongId, formatRupiah } from "@/lib/formatters";
import { parseLocalDateKey } from "@/lib/reports/sales-report";

interface ClosingSummaryPanelProps {
  mode?: "create" | "edit";
  todayKey: string;
  soldRows: DailyClosingRow[];
  totalSoldItems: number;
  totalRevenue: number;
  hasValidationErrors: boolean;
  isSaving: boolean;
  onResetDraft: () => void;
  onCancelEdit?: () => void;
  onSubmit: () => Promise<boolean>;
}

/**
 * Panel ringkasan rekap penjualan tutup toko harian sebelum disimpan (1x per hari).
 */
export function ClosingSummaryPanel({
  mode = "create",
  todayKey,
  soldRows,
  totalSoldItems,
  totalRevenue,
  hasValidationErrors,
  isSaving,
  onResetDraft,
  onCancelEdit,
  onSubmit,
}: ClosingSummaryPanelProps) {
  const [confirming, setConfirming] = useState(false);
  const formattedDate = formatDateLongId(parseLocalDateKey(todayKey));
  const canSubmit =
    soldRows.length > 0 && !hasValidationErrors && !isSaving;

  const handleConfirmSubmit = async () => {
    const ok = await onSubmit();
    if (ok) {
      setConfirming(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-base font-medium text-ceashyr-ink">
            Rekap tutup toko ({totalSoldItems} pcs)
          </h2>
          <p className="text-xs text-ceashyr-muted mt-0.5">{formattedDate}</p>
        </div>

        {soldRows.length > 0 && !confirming && (
          <button
            type="button"
            onClick={onResetDraft}
            className="text-xs font-medium text-ceashyr-muted hover:text-ceashyr-ink underline underline-offset-4 shrink-0 transition-colors duration-150 ease-ceashyr"
          >
            Reset input
          </button>
        )}
      </div>

      {soldRows.length === 0 ? (
        <div className="rounded-xl border border-dashed border-ceashyr-border-strong bg-ceashyr-field/50 p-5 text-center space-y-1">
          <p className="text-xs font-medium text-ceashyr-ink">
            Belum ada perubahan sisa stok
          </p>
          <p className="text-xs text-ceashyr-muted leading-relaxed">
            Isi jumlah sisa stok fisik di kiri untuk menghitung otomatis barang
            terjual hari ini.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {soldRows.map((row) => (
            <div
              key={row.product.id}
              className="rounded-xl bg-ceashyr-field border border-ceashyr-border p-3 space-y-1"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs font-medium text-ceashyr-ink truncate">
                  {row.product.name}
                </p>
                <p className="font-mono tabular-nums text-xs font-medium text-ceashyr-orange shrink-0">
                  {formatRupiah(row.subtotal, true)}
                </p>
              </div>
              <div className="flex items-center justify-between font-mono tabular-nums text-[11px] text-ceashyr-muted">
                <span>
                  Stok {row.openingStock} → Sisa {row.remainingStock}
                </span>
                <span className="font-medium text-ceashyr-secondary">
                  {row.soldQty} × {formatRupiah(row.product.price, true)}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="rounded-lg bg-ceashyr-amber-bg border border-ceashyr-amber-border text-ceashyr-amber-ink px-3.5 py-2.5 text-xs leading-relaxed">
        <strong>Aturan tutup toko:</strong> Pencatatan dilakukan sebelum toko
        ditutup dan langsung memperbarui stok akhir di sistem. Jika ada salah
        input, catatan rekap tetap bisa diedit kembali.
      </div>

      <div className="flex items-center justify-between pt-3 border-t border-dashed border-ceashyr-border-strong">
        <div>
          <p className="text-xs font-medium text-ceashyr-ink">
            Total penjualan hari ini
          </p>
          <p className="font-mono tabular-nums text-xs text-ceashyr-muted">
            {soldRows.length} produk · {totalSoldItems} pcs terjual
          </p>
        </div>
        <p className="font-mono tabular-nums text-xl font-medium text-ceashyr-ink">
          {formatRupiah(totalRevenue, true)}
        </p>
      </div>

      <div className={mode === "edit" && onCancelEdit ? "grid grid-cols-2 gap-2.5" : ""}>
        {mode === "edit" && onCancelEdit && (
          <button
            type="button"
            disabled={isSaving}
            onClick={onCancelEdit}
            className="w-full h-10 rounded-lg bg-ceashyr-cream border border-ceashyr-border-strong text-ceashyr-ink text-xs font-medium hover:bg-ceashyr-field transition-colors duration-150 ease-ceashyr disabled:opacity-50"
          >
            Batal edit
          </button>
        )}
        <button
          type="button"
          disabled={!canSubmit}
          onClick={() => setConfirming(true)}
          className="w-full h-10 rounded-lg bg-ceashyr-orange text-ceashyr-on-orange text-sm font-medium hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr disabled:opacity-45 disabled:cursor-not-allowed"
        >
          {mode === "edit"
            ? "Simpan perubahan rekap"
            : "Simpan penjualan & tutup toko"}
        </button>
      </div>

      {confirming && (
        <ClosingConfirmModal
          mode={mode}
          todayKey={todayKey}
          soldRows={soldRows}
          totalSoldItems={totalSoldItems}
          totalRevenue={totalRevenue}
          isSaving={isSaving}
          onCancel={() => setConfirming(false)}
          onConfirm={handleConfirmSubmit}
        />
      )}
    </div>
  );
}

interface MobileClosingFloatingBarProps {
  totalSoldItems: number;
  totalRevenue: number;
  onScrollToSummary: () => void;
}

/**
 * Ringkasan tutup toko mengambang khusus layar HP (< 1024px).
 */
export function MobileClosingFloatingBar({
  totalSoldItems,
  totalRevenue,
  onScrollToSummary,
}: MobileClosingFloatingBarProps) {
  return (
    <div className="lg:hidden fixed bottom-20 inset-x-3 z-30 rounded-xl bg-ceashyr-cream border border-ceashyr-border-strong text-ceashyr-ink px-4 py-3 shadow-ceashyr-float flex items-center justify-between gap-3">
      <div>
        <p className="font-mono tabular-nums text-xs text-ceashyr-muted">
          {totalSoldItems} pcs terjual hari ini
        </p>
        <p className="font-mono tabular-nums text-sm font-medium text-ceashyr-ink">
          {formatRupiah(totalRevenue, true)}
        </p>
      </div>
      <button
        type="button"
        onClick={onScrollToSummary}
        className="h-9 px-3.5 rounded-lg bg-ceashyr-orange text-ceashyr-on-orange text-xs font-medium"
      >
        Lihat / tutup toko
      </button>
    </div>
  );
}
