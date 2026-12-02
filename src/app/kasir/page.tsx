"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/layout/AppShell";
import { CheckIcon, SettingsGearIcon } from "@/components/layout/SidebarIcons";
import { ProductCard } from "@/components/ui/ProductCard";
import { StatusBanner } from "@/components/ui/StatusBanner";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import {
  CartPanel,
  MobileCartFloatingBar,
} from "@/features/pos/components/CartPanel";
import { ClosingReceipt } from "@/features/pos/components/ClosingReceipt";
import { ClosingStockCard } from "@/features/pos/components/ClosingStockCard";
import {
  ClosingSummaryPanel,
  MobileClosingFloatingBar,
} from "@/features/pos/components/ClosingSummaryPanel";
import { TransactionReceipt } from "@/features/pos/components/TransactionReceipt";
import { useCart } from "@/features/pos/hooks/useCart";
import { useDailyClosing } from "@/features/pos/hooks/useDailyClosing";
import { useAppSettings } from "@/hooks/useAppSettings";
import { useSession } from "@/hooks/useSession";
import type { UserRole } from "@/types";

function CashierModeSwitchPill({ label }: { label: string }) {
  return (
    <Link
      href="/pengaturan"
      className="h-9 px-3 rounded-lg bg-ceashyr-cream border border-ceashyr-border hover:border-ceashyr-border-strong text-xs font-medium text-ceashyr-ink inline-flex items-center gap-1.5 transition-colors duration-150 ease-ceashyr"
    >
      <SettingsGearIcon className="w-3.5 h-3.5 text-ceashyr-orange" />
      <span>{label}</span>
      <span className="text-ceashyr-muted">· Ubah</span>
    </Link>
  );
}

function DailyClosingPosView({
  role,
  email,
}: {
  role: UserRole;
  email?: string;
}) {
  const summaryRef = useRef<HTMLDivElement | null>(null);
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
        <>
          <CashierModeSwitchPill label="Mode: Per Hari" />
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
        </>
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

          {isAlreadyClosedToday &&
            todayClosing &&
            !isEditingClosing &&
            !editBanner && (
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

function PerSalePosView({ role, email }: { role: UserRole; email?: string }) {
  const summaryRef = useRef<HTMLDivElement | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [availabilityFilter, setAvailabilityFilter] = useState<
    "all" | "available"
  >("all");
  const {
    products,
    cart,
    lastTransaction,
    cartError,
    isSaving,
    totalItems,
    totalAmount,
    addToCart,
    updateQty,
    saveTransaction,
    startNewSale,
  } = useCart();

  const cartQtyMap = useMemo(
    () => new Map(cart.map((item) => [item.productId, item.qty])),
    [cart]
  );

  const filteredProducts = useMemo(() => {
    const keyword = searchQuery.trim().toLowerCase();
    return products.filter((product) => {
      if (availabilityFilter === "available" && product.stock <= 0) {
        return false;
      }
      if (!keyword) return true;
      return (
        product.name.toLowerCase().includes(keyword) ||
        (product.category ?? "").toLowerCase().includes(keyword)
      );
    });
  }, [availabilityFilter, products, searchQuery]);

  return (
    <AppShell
      role={role}
      activeNav="kasir"
      email={email}
      title="Kasir Per Transaksi"
      subtitle="Pilih produk yang dibeli pelanggan untuk mencatat penjualan per transaksi dan memperbarui stok otomatis"
      headerRightSlot={
        <>
          <CashierModeSwitchPill label="Mode: Per Transaksi" />
          <span className="h-9 px-3 rounded-lg bg-ceashyr-green-soft border border-ceashyr-green/25 text-xs font-medium text-ceashyr-green inline-flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-ceashyr-green" />
            <span>Stok berkurang otomatis</span>
          </span>
        </>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <SurfaceCard as="section" className="lg:col-span-8 p-5 md:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-medium text-ceashyr-ink">
              Daftar produk ({filteredProducts.length})
            </h2>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-lg bg-ceashyr-field border border-ceashyr-border p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setAvailabilityFilter("all")}
                  className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                    availabilityFilter === "all"
                      ? "bg-ceashyr-cream text-ceashyr-ink shadow-ceashyr-card"
                      : "text-ceashyr-muted hover:text-ceashyr-ink"
                  }`}
                >
                  Semua
                </button>
                <button
                  type="button"
                  onClick={() => setAvailabilityFilter("available")}
                  className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                    availabilityFilter === "available"
                      ? "bg-ceashyr-cream text-ceashyr-ink shadow-ceashyr-card"
                      : "text-ceashyr-muted hover:text-ceashyr-ink"
                  }`}
                >
                  Tersedia
                </button>
              </div>
            </div>
          </div>

          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama produk atau kategori..."
            aria-label="Cari produk di kasir"
            className="w-full h-10 px-3.5 rounded-lg bg-ceashyr-field border border-ceashyr-border text-sm text-ceashyr-ink placeholder:text-ceashyr-muted focus:outline-none focus:border-ceashyr-orange"
          />

          {cartError && (
            <StatusBanner variant="error" className="py-2.5 text-xs">
              {cartError}
            </StatusBanner>
          )}

          {filteredProducts.length === 0 ? (
            <div className="rounded-xl border border-dashed border-ceashyr-border-strong bg-ceashyr-field/50 p-6 text-center">
              <p className="text-sm font-medium text-ceashyr-ink">
                Produk tidak ditemukan
              </p>
              <p className="text-xs text-ceashyr-muted mt-1">
                Ubah kata kunci pencarian atau pilih filter &ldquo;Semua&rdquo;.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 2xl:grid-cols-3 gap-4">
              {filteredProducts.map((product) => {
                const qtyInCart = cartQtyMap.get(product.id) ?? 0;
                const isMaxedOrOut =
                  product.stock <= 0 || qtyInCart >= product.stock;
                return (
                  <ProductCard
                    key={product.id}
                    product={product}
                    selected={qtyInCart > 0}
                    badgeText={
                      qtyInCart > 0 ? `${qtyInCart} di keranjang` : undefined
                    }
                    badgeVariant={qtyInCart > 0 ? "orange" : undefined}
                    disabled={isMaxedOrOut}
                    onClick={() => addToCart(product)}
                  />
                );
              })}
            </div>
          )}
        </SurfaceCard>

        <div ref={summaryRef} className="lg:col-span-4">
          <SurfaceCard as="aside" className="p-5 space-y-4">
            {lastTransaction ? (
              <TransactionReceipt
                transaction={lastTransaction}
                onNewSale={startNewSale}
              />
            ) : (
              <CartPanel
                cart={cart}
                totalItems={totalItems}
                totalAmount={totalAmount}
                isSaving={isSaving}
                onUpdateQty={updateQty}
                onSave={() => saveTransaction(email)}
              />
            )}
          </SurfaceCard>
        </div>
      </div>

      {totalItems > 0 && !lastTransaction && (
        <MobileCartFloatingBar
          totalItems={totalItems}
          totalAmount={totalAmount}
          onScrollToCart={() =>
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

/**
 * Halaman Kasir — otomatis mengikuti mode global (`closing_stock` per hari atau `per_sale` per transaksi)
 * yang diatur di halaman Pengaturan.
 */
export default function KasirPage() {
  const { role, email } = useSession({ fallbackRole: "pengelola" });
  const { cashierMode } = useAppSettings();

  if (cashierMode === "per_sale") {
    return <PerSalePosView role={role} email={email} />;
  }

  return <DailyClosingPosView role={role} email={email} />;
}
