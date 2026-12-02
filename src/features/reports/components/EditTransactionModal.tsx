"use client";

import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  CloseIcon,
  MinusIcon,
  PlusIcon,
} from "@/components/layout/SidebarIcons";
import { StatusBanner } from "@/components/ui/StatusBanner";
import { formatDateTimeId, formatRupiah } from "@/lib/formatters";
import type {
  Product,
  Transaction,
  UpdateTransactionInput,
  UpdateTransactionResult,
} from "@/types";

interface EditTransactionModalProps {
  transaction: Transaction;
  products: Product[];
  onSave: (
    id: string,
    input: UpdateTransactionInput
  ) => Promise<UpdateTransactionResult>;
  onSuccess: (result: Extract<UpdateTransactionResult, { ok: true }>) => void;
  onCancel: () => void;
}

interface EditableClosingRow {
  productId: string;
  name: string;
  unitPrice: number;
  openingStock: number;
  oldSoldQty: number;
  rawInput: string;
  remainingStock: number;
  soldQty: number;
  subtotal: number;
  stockDelta: number;
  error?: string;
}

interface EditableSaleRow {
  productId: string;
  name: string;
  unitPrice: number;
  oldQty: number;
  maxQty: number | null;
  rawInput: string;
  qty: number;
  subtotal: number;
  stockDelta: number;
  error?: string;
}

/**
 * Modal Edit Catatan Histori Transaksi / Tutup Toko pada halaman Laporan (React Portal).
 */
export function EditTransactionModal({
  transaction,
  products,
  onSave,
  onSuccess,
  onCancel,
}: EditTransactionModalProps) {
  const isClosingMode =
    transaction.recordingMode === "closing_stock" &&
    Array.isArray(transaction.closingItems) &&
    transaction.closingItems.length > 0;

  const productMap = useMemo(
    () => new Map(products.map((p) => [p.id, p])),
    [products]
  );

  const [inputs, setInputs] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    if (isClosingMode) {
      for (const item of transaction.closingItems ?? []) {
        initial[item.productId] = String(item.remainingStock);
      }
    } else {
      for (const item of transaction.items) {
        initial[item.productId] = String(item.qty);
      }
    }
    return initial;
  });

  const [confirming, setConfirming] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isSaving) {
        onCancel();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onCancel, isSaving]);

  const closingRows: EditableClosingRow[] = useMemo(() => {
    if (!isClosingMode) return [];
    return (transaction.closingItems ?? []).map((item) => {
      const rawInput = inputs[item.productId] ?? String(item.remainingStock);
      const trimmed = rawInput.trim();
      const activeProduct = productMap.get(item.productId);

      if (trimmed === "" || !/^\d+$/.test(trimmed)) {
        return {
          productId: item.productId,
          name: item.name,
          unitPrice: item.unitPrice,
          openingStock: item.openingStock,
          oldSoldQty: item.soldQty,
          rawInput,
          remainingStock: item.remainingStock,
          soldQty: item.soldQty,
          subtotal: item.subtotal,
          stockDelta: 0,
          error: `Masukkan angka 0 s.d. ${item.openingStock}.`,
        };
      }

      const parsed = Number(trimmed);
      if (parsed > item.openingStock) {
        return {
          productId: item.productId,
          name: item.name,
          unitPrice: item.unitPrice,
          openingStock: item.openingStock,
          oldSoldQty: item.soldQty,
          rawInput,
          remainingStock: parsed,
          soldQty: 0,
          subtotal: 0,
          stockDelta: 0,
          error: `Melebihi stok awal (${item.openingStock}).`,
        };
      }

      const soldQty = item.openingStock - parsed;
      const stockDelta = item.soldQty - soldQty;
      let error: string | undefined;
      if (activeProduct && activeProduct.stock + stockDelta < 0) {
        error = `Stok saat ini (${activeProduct.stock}) tidak cukup untuk selisih ${-stockDelta} pcs.`;
      }

      return {
        productId: item.productId,
        name: item.name,
        unitPrice: item.unitPrice,
        openingStock: item.openingStock,
        oldSoldQty: item.soldQty,
        rawInput,
        remainingStock: parsed,
        soldQty,
        subtotal: soldQty * item.unitPrice,
        stockDelta,
        error,
      };
    });
  }, [isClosingMode, transaction.closingItems, inputs, productMap]);

  const saleRows: EditableSaleRow[] = useMemo(() => {
    if (isClosingMode) return [];
    return transaction.items.map((item) => {
      const rawInput = inputs[item.productId] ?? String(item.qty);
      const trimmed = rawInput.trim();
      const activeProduct = productMap.get(item.productId);
      const maxQty = activeProduct ? item.qty + activeProduct.stock : null;

      if (trimmed === "" || !/^\d+$/.test(trimmed)) {
        return {
          productId: item.productId,
          name: item.name,
          unitPrice: item.unitPrice,
          oldQty: item.qty,
          maxQty,
          rawInput,
          qty: item.qty,
          subtotal: item.subtotal,
          stockDelta: 0,
          error: "Masukkan angka bulat ≥ 0.",
        };
      }

      const parsed = Number(trimmed);
      const stockDelta = item.qty - parsed;
      let error: string | undefined;
      if (maxQty !== null && parsed > maxQty) {
        error = `Maksimal ${maxQty} pcs (stok tersisa ${activeProduct?.stock ?? 0}).`;
      }

      return {
        productId: item.productId,
        name: item.name,
        unitPrice: item.unitPrice,
        oldQty: item.qty,
        maxQty,
        rawInput,
        qty: parsed,
        subtotal: parsed * item.unitPrice,
        stockDelta,
        error,
      };
    });
  }, [isClosingMode, transaction.items, inputs, productMap]);

  const hasFieldErrors = isClosingMode
    ? closingRows.some((r) => Boolean(r.error))
    : saleRows.some((r) => Boolean(r.error));

  const nextTotalItems = isClosingMode
    ? closingRows.reduce((sum, r) => sum + r.soldQty, 0)
    : saleRows.reduce((sum, r) => sum + r.qty, 0);

  const nextTotalAmount = isClosingMode
    ? closingRows.reduce((sum, r) => sum + r.subtotal, 0)
    : saleRows.reduce((sum, r) => sum + r.subtotal, 0);

  const revenueDiff = nextTotalAmount - transaction.totalAmount;

  const handleStep = (productId: string, delta: number, maxVal: number | null) => {
    setErrorBanner(null);
    setConfirming(false);
    setInputs((prev) => {
      const raw = (prev[productId] ?? "0").trim();
      const current = /^\d+$/.test(raw) ? Number(raw) : 0;
      const clampedMax = maxVal !== null ? maxVal : Number.MAX_SAFE_INTEGER;
      const next = Math.min(clampedMax, Math.max(0, current + delta));
      return { ...prev, [productId]: String(next) };
    });
  };

  const handleRequestSave = () => {
    setErrorBanner(null);
    if (hasFieldErrors) {
      setErrorBanner("Periksa kembali angka yang belum valid.");
      return;
    }
    if (nextTotalItems <= 0) {
      setErrorBanner("Minimal 1 produk harus memiliki jumlah terjual lebih dari 0.");
      return;
    }
    setConfirming(true);
  };

  const handleConfirmSave = async () => {
    setErrorBanner(null);
    setIsSaving(true);
    try {
      const payload: UpdateTransactionInput = isClosingMode
        ? {
            recordingMode: "closing_stock",
            items: closingRows.map((r) => ({
              productId: r.productId,
              remainingStock: r.remainingStock,
            })),
          }
        : {
            recordingMode: "per_sale",
            items: saleRows.map((r) => ({
              productId: r.productId,
              qty: r.qty,
            })),
          };

      const res = await onSave(transaction.id, payload);
      if (!res.ok) {
        setErrorBanner(res.error);
        setConfirming(false);
        return;
      }
      onSuccess(res);
    } finally {
      setIsSaving(false);
    }
  };

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-transaction-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSaving) {
          onCancel();
        }
      }}
      className="fixed inset-0 z-50 bg-[var(--ceashyr-overlay)] backdrop-blur-[2px] flex items-center justify-center p-4"
    >
      <div className="w-full max-w-[560px] max-h-[90vh] overflow-y-auto rounded-xl bg-ceashyr-cream border border-ceashyr-border p-5 sm:p-6 shadow-ceashyr-float space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2
              id="edit-transaction-title"
              className="text-lg font-medium text-ceashyr-ink"
            >
              Edit catatan histori{" "}
              <span className="font-mono">{transaction.code}</span>
            </h2>
            <p className="text-xs text-ceashyr-muted mt-0.5">
              {formatDateTimeId(transaction.createdAt)} ·{" "}
              {isClosingMode ? "Rekap tutup toko harian" : "Transaksi kasir"}
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={isSaving}
            aria-label="Tutup modal edit histori"
            className="w-8 h-8 rounded-lg bg-ceashyr-field border border-ceashyr-border text-ceashyr-secondary hover:text-ceashyr-ink flex items-center justify-center transition-colors duration-150 ease-ceashyr shrink-0"
          >
            <CloseIcon className="w-4 h-4" />
          </button>
        </div>

        {errorBanner && (
          <StatusBanner variant="error" className="text-xs py-2.5">
            {errorBanner}
          </StatusBanner>
        )}

        {/* Daftar Item yang Dapat Diedit */}
        <div className="space-y-2.5 max-h-[45vh] overflow-y-auto pr-0.5">
          {isClosingMode
            ? closingRows.map((row) => (
                <div
                  key={row.productId}
                  className={`rounded-xl border p-3.5 space-y-2.5 ${
                    row.error
                      ? "border-ceashyr-red bg-ceashyr-red-soft/30"
                      : "border-ceashyr-border bg-ceashyr-field/60"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-ceashyr-ink truncate">
                        {row.name}
                      </p>
                      <p className="font-mono tabular-nums text-[11px] text-ceashyr-muted">
                        Stok awal {row.openingStock} ·{" "}
                        {formatRupiah(row.unitPrice, true)} / pcs
                      </p>
                    </div>
                    <div className="text-right font-mono tabular-nums shrink-0">
                      <p className="text-xs font-medium text-ceashyr-orange">
                        {formatRupiah(row.subtotal, true)}
                      </p>
                      {row.stockDelta !== 0 && (
                        <p
                          className={`text-[11px] font-medium ${
                            row.stockDelta > 0
                              ? "text-ceashyr-green"
                              : "text-ceashyr-amber-ink"
                          }`}
                        >
                          Stok {row.stockDelta > 0 ? `+${row.stockDelta}` : row.stockDelta}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs text-ceashyr-secondary">
                      Sisa stok fisik:{" "}
                      <strong className="font-mono tabular-nums text-ceashyr-ink">
                        (Terjual {row.soldQty} pcs)
                      </strong>
                    </span>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={isSaving || row.remainingStock <= 0}
                        onClick={() =>
                          handleStep(row.productId, -1, row.openingStock)
                        }
                        aria-label={`Kurangi sisa stok ${row.name}`}
                        className="w-8 h-8 rounded-lg bg-ceashyr-cream border border-ceashyr-border text-ceashyr-ink flex items-center justify-center hover:bg-ceashyr-peach disabled:opacity-40"
                      >
                        <MinusIcon className="w-3.5 h-3.5" />
                      </button>
                      <input
                        type="text"
                        inputMode="numeric"
                        disabled={isSaving}
                        value={row.rawInput}
                        onChange={(e) => {
                          setConfirming(false);
                          setErrorBanner(null);
                          setInputs((prev) => ({
                            ...prev,
                            [row.productId]: e.target.value,
                          }));
                        }}
                        aria-label={`Sisa stok ${row.name}`}
                        className="w-16 h-8 px-2 rounded-lg border border-ceashyr-border bg-ceashyr-cream text-center font-mono tabular-nums text-xs font-medium text-ceashyr-ink focus:outline-none focus:border-ceashyr-orange"
                      />
                      <button
                        type="button"
                        disabled={
                          isSaving || row.remainingStock >= row.openingStock
                        }
                        onClick={() =>
                          handleStep(row.productId, 1, row.openingStock)
                        }
                        aria-label={`Tambah sisa stok ${row.name}`}
                        className="w-8 h-8 rounded-lg bg-ceashyr-orange text-ceashyr-on-orange flex items-center justify-center hover:bg-ceashyr-orange-hover disabled:opacity-40"
                      >
                        <PlusIcon className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {row.error && (
                    <p className="text-xs font-medium text-ceashyr-red">
                      {row.error}
                    </p>
                  )}
                </div>
              ))
            : saleRows.map((row) => (
                <div
                  key={row.productId}
                  className={`rounded-xl border p-3.5 space-y-2.5 ${
                    row.error
                      ? "border-ceashyr-red bg-ceashyr-red-soft/30"
                      : "border-ceashyr-border bg-ceashyr-field/60"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-ceashyr-ink truncate">
                        {row.name}
                      </p>
                      <p className="font-mono tabular-nums text-[11px] text-ceashyr-muted">
                        {formatRupiah(row.unitPrice, true)} / pcs · Sebelumnya{" "}
                        {row.oldQty} pcs
                      </p>
                    </div>
                    <div className="text-right font-mono tabular-nums shrink-0">
                      <p className="text-xs font-medium text-ceashyr-orange">
                        {formatRupiah(row.subtotal, true)}
                      </p>
                      {row.stockDelta !== 0 && (
                        <p
                          className={`text-[11px] font-medium ${
                            row.stockDelta > 0
                              ? "text-ceashyr-green"
                              : "text-ceashyr-amber-ink"
                          }`}
                        >
                          Stok {row.stockDelta > 0 ? `+${row.stockDelta}` : row.stockDelta}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs text-ceashyr-secondary">
                      Jumlah terjual:
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={isSaving || row.qty <= 0}
                        onClick={() => handleStep(row.productId, -1, row.maxQty)}
                        aria-label={`Kurangi jumlah ${row.name}`}
                        className="w-8 h-8 rounded-lg bg-ceashyr-cream border border-ceashyr-border text-ceashyr-ink flex items-center justify-center hover:bg-ceashyr-peach disabled:opacity-40"
                      >
                        <MinusIcon className="w-3.5 h-3.5" />
                      </button>
                      <input
                        type="text"
                        inputMode="numeric"
                        disabled={isSaving}
                        value={row.rawInput}
                        onChange={(e) => {
                          setConfirming(false);
                          setErrorBanner(null);
                          setInputs((prev) => ({
                            ...prev,
                            [row.productId]: e.target.value,
                          }));
                        }}
                        aria-label={`Jumlah terjual ${row.name}`}
                        className="w-16 h-8 px-2 rounded-lg border border-ceashyr-border bg-ceashyr-cream text-center font-mono tabular-nums text-xs font-medium text-ceashyr-ink focus:outline-none focus:border-ceashyr-orange"
                      />
                      <button
                        type="button"
                        disabled={
                          isSaving ||
                          (row.maxQty !== null && row.qty >= row.maxQty)
                        }
                        onClick={() => handleStep(row.productId, 1, row.maxQty)}
                        aria-label={`Tambah jumlah ${row.name}`}
                        className="w-8 h-8 rounded-lg bg-ceashyr-orange text-ceashyr-on-orange flex items-center justify-center hover:bg-ceashyr-orange-hover disabled:opacity-40"
                      >
                        <PlusIcon className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {row.error && (
                    <p className="text-xs font-medium text-ceashyr-red">
                      {row.error}
                    </p>
                  )}
                </div>
              ))}
        </div>

        {/* Ringkasan Total Baru */}
        <div className="rounded-xl bg-ceashyr-field border border-ceashyr-border px-4 py-3 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs text-ceashyr-muted">Total setelah perubahan</p>
            <p className="font-mono tabular-nums text-xs font-medium text-ceashyr-ink mt-0.5">
              {nextTotalItems} pcs
              {revenueDiff !== 0 && (
                <span className="ml-2 text-ceashyr-muted">
                  ({revenueDiff > 0 ? "+" : "-"}
                  {formatRupiah(Math.abs(revenueDiff), true)})
                </span>
              )}
            </p>
          </div>
          <p className="font-mono tabular-nums text-lg font-medium text-ceashyr-orange">
            {formatRupiah(nextTotalAmount, true)}
          </p>
        </div>

        {/* Konfirmasi atau Tombol Footer */}
        {confirming ? (
          <div className="rounded-xl bg-ceashyr-peach border border-ceashyr-orange/40 p-3.5 space-y-3">
            <p className="text-xs font-medium text-ceashyr-ink leading-relaxed">
              Yakin ingin memperbarui catatan histori{" "}
              <span className="font-mono">{transaction.code}</span>? Stok
              produk di katalog akan disesuaikan otomatis.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={isSaving}
                onClick={() => setConfirming(false)}
                className="h-9 rounded-lg bg-ceashyr-cream border border-ceashyr-border text-ceashyr-ink text-xs font-medium hover:bg-ceashyr-field transition-colors duration-150 ease-ceashyr"
              >
                Periksa lagi
              </button>
              <button
                type="button"
                disabled={isSaving}
                onClick={() => void handleConfirmSave()}
                className="h-9 rounded-lg bg-ceashyr-orange text-ceashyr-on-orange text-xs font-medium hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr disabled:opacity-50"
              >
                {isSaving ? "Menyimpan..." : "Ya, simpan perubahan"}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onCancel}
              disabled={isSaving}
              className="px-4 h-10 rounded-lg bg-ceashyr-cream border border-ceashyr-border-strong text-ceashyr-ink text-xs font-medium hover:bg-ceashyr-field transition-colors duration-150 ease-ceashyr"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleRequestSave}
              disabled={isSaving || hasFieldErrors || nextTotalItems <= 0}
              className="px-5 h-10 rounded-lg bg-ceashyr-orange text-ceashyr-on-orange text-xs font-medium hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr disabled:opacity-50"
            >
              Simpan perubahan
            </button>
          </div>
        )}
      </div>
    </div>
  );

  if (typeof document === "undefined") {
    return null;
  }

  return createPortal(modalContent, document.body);
}
