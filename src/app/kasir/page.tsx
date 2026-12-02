"use client";

import React, { useRef, useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { CheckIcon } from "@/components/layout/SidebarIcons";
import { StatusBanner } from "@/components/ui/StatusBanner";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { ClosingReceipt } from "@/features/pos/components/ClosingReceipt";
import { ClosingStockCard } from "@/features/pos/components/ClosingStockCard";
import {
  ClosingSummaryPanel,
  MobileClosingFloatingBar,
} from "@/features/pos/components/ClosingSummaryPanel";
import { useDailyClosing } from "@/features/pos/hooks/useDailyClosing";
import { useSession } from "@/hooks/useSession";

/**
 * Halaman Kasir — Pencatatan Penjualan Harian via Sisa Stok Tutup Toko (US-05 & US-06).
 * Rumus: Terjual = Stok di Memori − Sisa Stok Hari Ini, dicatat 1× sebelum toko ditutup.
 */
export default function KasirPage() {
  const summaryRef = useRef<HTMLDivElement | null>(null);
  const { role, email } = useSession({ fallbackRole: "pengelola" });
  const [editBanner, setEditBanner] = useState<string | null>(null);
  const {
    todayKey,
    products,
    todayClosing,
    isAlreadyClosedToday,
    isEditingClosing,
    rows,
    soldRows,
    totalSoldItems,
    totalRevenue,
    hasValidationErrors,
    submitError,
    isSaving,
    setRemainingInput,
    stepRemaining,
    resetDraft,
    startEditingClosing,
    cancelEditingClosing,
    submitDailyClosing,
    saveEditedClosing,
  } = useDailyClosing();

  const handleSaveEdit = async () => {
    const ok = await saveEditedClosing();
    if (ok) {
      setEditBanner(
        "Perubahan rekap tutup toko berhasil disimpan dan stok sistem telah disesuaikan."
      );
    }
    return ok;
  };

  return (
    <AppShell
      role={role}
      activeNav="kasir"
      email={email}
      title="Kasir Tutup Toko"
      subtitle="Hitung penjualan harian otomatis dari selisih stok sistem dan sisa stok fisik sebelum toko ditutup (1× per hari)"
      headerRightSlot={
        <span
          className={`h-9 px-3 rounded-lg border text-xs font-medium inline-flex items-center gap-2 ${
            isAlreadyClosedToday
              ? "bg-ceashyr-green-soft border-ceashyr-green/30 text-ceashyr-green"
              : "bg-ceashyr-amber-bg border-ceashyr-amber-border text-ceashyr-amber-ink"
          }`}
        >
          <span
            className={`w-2 h-2 rounded-full ${
              isAlreadyClosedToday ? "bg-ceashyr-green" : "bg-ceashyr-amber-ink"
            }`}
          />
          <span>
            {isEditingClosing
              ? "Mode edit rekap hari ini"
              : isAlreadyClosedToday
                ? "Sudah tutup toko hari ini"
                : "Belum tutup toko · 1× / hari"}
          </span>
        </span>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Daftar Produk & Input Sisa Stok Fisik Hari Ini */}
        <SurfaceCard as="section" className="lg:col-span-8 p-5 md:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-medium text-ceashyr-ink">
              {isEditingClosing
                ? `Edit rekap tutup toko hari ini (${products.length} produk)`
                : isAlreadyClosedToday
                  ? "Stok akhir tersimpan — tutup toko hari ini selesai"
                  : `Input sisa stok hari ini (${products.length} produk)`}
            </h2>
            <span className="font-mono text-xs text-ceashyr-muted">
              Terjual = Stok Memori − Sisa Stok
            </span>
          </div>

          {editBanner && !isEditingClosing && (
            <StatusBanner
              variant="success"
              onDismiss={() => setEditBanner(null)}
              dismissLabel="Tutup notifikasi pembaruan rekap"
            >
              <div className="flex items-center gap-2">
                <CheckIcon className="w-4 h-4 shrink-0" />
                <span>{editBanner}</span>
              </div>
            </StatusBanner>
          )}

          {isAlreadyClosedToday && todayClosing && !isEditingClosing && !editBanner && (
            <StatusBanner variant="success">
              <div className="flex items-center gap-2">
                <CheckIcon className="w-4 h-4 shrink-0" />
                <span>
                  Penjualan hari ini (
                  <span className="font-mono">{todayClosing.code}</span>) telah
                  dicatat sebelum tutup toko. Jika ada kesalahan input, tekan{" "}
                  <strong>Edit rekap hari ini</strong>.
                </span>
              </div>
            </StatusBanner>
          )}

          {submitError && (
            <StatusBanner variant="error" className="py-2.5 text-xs">
              {submitError}
            </StatusBanner>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 2xl:grid-cols-3 gap-4">
            {rows.map((row) => (
              <ClosingStockCard
                key={row.product.id}
                row={row}
                locked={isAlreadyClosedToday && !isEditingClosing}
                onChangeRemaining={(val) =>
                  setRemainingInput(row.product.id, val)
                }
                onStepRemaining={(delta) =>
                  stepRemaining(row.product.id, delta)
                }
              />
            ))}
          </div>
        </SurfaceCard>

        {/* Panel Kanan: Ringkasan Tutup Toko atau Nota Terkunci */}
        <div ref={summaryRef} className="lg:col-span-4">
          <SurfaceCard as="aside" className="p-5 space-y-4">
            {isAlreadyClosedToday && todayClosing && !isEditingClosing ? (
              <ClosingReceipt
                transaction={todayClosing}
                role={role}
                onEditClosing={() => {
                  setEditBanner(null);
                  startEditingClosing();
                }}
              />
            ) : (
              <ClosingSummaryPanel
                mode={isEditingClosing ? "edit" : "create"}
                todayKey={todayKey}
                soldRows={soldRows}
                totalSoldItems={totalSoldItems}
                totalRevenue={totalRevenue}
                hasValidationErrors={hasValidationErrors}
                isSaving={isSaving}
                onResetDraft={resetDraft}
                onCancelEdit={cancelEditingClosing}
                onSubmit={
                  isEditingClosing
                    ? handleSaveEdit
                    : () => submitDailyClosing(email)
                }
              />
            )}
          </SurfaceCard>
        </div>
      </div>

      {(!isAlreadyClosedToday || isEditingClosing) && totalSoldItems > 0 && (
        <MobileClosingFloatingBar
          totalSoldItems={totalSoldItems}
          totalRevenue={totalRevenue}
          onScrollToSummary={() =>
            summaryRef.current?.scrollIntoView({
              behavior: "smooth",
              block: "start",
            })
          }
        />
      )}
    </AppShell>
  );
}
