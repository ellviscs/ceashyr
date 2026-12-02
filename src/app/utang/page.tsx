"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { AppShell } from "@/components/layout/AppShell";
import {
  CheckIcon,
  CloseIcon,
  MinusIcon,
  PlusIcon,
  SearchIcon,
} from "@/components/layout/SidebarIcons";
import { KpiCard } from "@/components/ui/KpiCard";
import { StatusBanner } from "@/components/ui/StatusBanner";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { useLiveSync } from "@/hooks/useLiveSync";
import { useSession } from "@/hooks/useSession";
import { formatDateTimeId, formatRupiah } from "@/lib/formatters";
import { readDebtsCache, readProductsCache } from "@/lib/offline-sync";
import { parseNonNegativeIntegerInput } from "@/lib/validators";
import { dataProvider } from "@/services";
import type {
  CustomerDebtRecord,
  DebtFormErrors,
  Product,
} from "@/types";

interface CustomerDebtGroup {
  key: string;
  customerName: string;
  items: CustomerDebtRecord[];
  unpaidAmount: number;
  unpaidCount: number;
  paidCount: number;
}

const EMPTY_FORM = {
  customerName: "",
  productId: "",
  qty: "1",
  note: "",
};

/**
 * Halaman Catat & Daftar Utang Pelanggan (US-12 & US-13).
 */
export default function UtangPage() {
  const { role, email, isLoading: isSessionLoading, logout } = useSession();
  const [products, setProducts] = useState<Product[]>([]);
  const [debts, setDebts] = useState<CustomerDebtRecord[]>([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState<DebtFormErrors>({});
  const [notice, setNotice] = useState<{
    variant: "success" | "warning" | "error";
    text: string;
  } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [statusFilter, setStatusFilter] = useState<"all" | "unpaid" | "paid">(
    "all"
  );
  const [search, setSearch] = useState("");
  const [confirmPayTarget, setConfirmPayTarget] =
    useState<CustomerDebtRecord | null>(null);
  const [isPaying, setIsPaying] = useState(false);

  const loadDebtData = useCallback(async () => {
    const [loadedProducts, loadedDebts] = await Promise.all([
      dataProvider.products.list(),
      dataProvider.debts.list(),
    ]);
    setProducts(loadedProducts);
    setDebts(loadedDebts);
  }, []);

  useEffect(() => {
    const cachedProducts = readProductsCache();
    const cachedDebts = readDebtsCache();
    if (cachedProducts.length > 0) setProducts(cachedProducts);
    if (cachedDebts.length > 0) setDebts(cachedDebts);
    void loadDebtData();
  }, [loadDebtData]);

  useLiveSync({
    scope: "all",
    onSync: loadDebtData,
  });

  useEffect(() => {
    if (!confirmPayTarget) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isPaying) {
        setConfirmPayTarget(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [confirmPayTarget, isPaying]);

  const selectedProduct = products.find((item) => item.id === form.productId);
  const parsedQty = parseNonNegativeIntegerInput(form.qty);
  const hasValidLivePreview =
    Boolean(selectedProduct) && Number.isFinite(parsedQty) && parsedQty > 0;
  const liveTotal =
    hasValidLivePreview && selectedProduct
      ? selectedProduct.price * parsedQty
      : 0;

  const existingCustomerNames = useMemo(() => {
    const seen = new Map<string, string>();
    for (const debt of debts) {
      const key = debt.customerName.trim().toLowerCase();
      if (key && !seen.has(key)) {
        seen.set(key, debt.customerName.trim());
      }
    }
    return Array.from(seen.values()).sort((a, b) =>
      a.localeCompare(b, "id-ID")
    );
  }, [debts]);

  const unpaidDebts = useMemo(
    () => debts.filter((d) => d.status === "unpaid"),
    [debts]
  );
  const paidDebts = useMemo(
    () => debts.filter((d) => d.status === "paid"),
    [debts]
  );

  const totalUnpaidAmount = useMemo(
    () => unpaidDebts.reduce((sum, d) => sum + d.totalAmount, 0),
    [unpaidDebts]
  );
  const totalPaidAmount = useMemo(
    () => paidDebts.reduce((sum, d) => sum + d.totalAmount, 0),
    [paidDebts]
  );
  const unpaidUnits = useMemo(
    () => unpaidDebts.reduce((sum, d) => sum + d.qty, 0),
    [unpaidDebts]
  );
  const unpaidCustomerCount = useMemo(() => {
    const keys = new Set(
      unpaidDebts.map((d) => d.customerName.trim().toLowerCase())
    );
    return keys.size;
  }, [unpaidDebts]);

  const filteredGroups: CustomerDebtGroup[] = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();
    const filtered = debts.filter((debt) => {
      const matchesStatus =
        statusFilter === "all" || debt.status === statusFilter;
      const matchesSearch =
        !normalizedSearch ||
        debt.customerName.toLowerCase().includes(normalizedSearch) ||
        debt.productName.toLowerCase().includes(normalizedSearch) ||
        debt.code.toLowerCase().includes(normalizedSearch);
      return matchesStatus && matchesSearch;
    });

    const groupMap = new Map<string, CustomerDebtGroup>();
    for (const debt of filtered) {
      const key = debt.customerName.trim().toLowerCase();
      const existing = groupMap.get(key);
      if (!existing) {
        groupMap.set(key, {
          key,
          customerName: debt.customerName.trim(),
          items: [debt],
          unpaidAmount: debt.status === "unpaid" ? debt.totalAmount : 0,
          unpaidCount: debt.status === "unpaid" ? 1 : 0,
          paidCount: debt.status === "paid" ? 1 : 0,
        });
      } else {
        existing.items.push(debt);
        if (debt.status === "unpaid") {
          existing.unpaidAmount += debt.totalAmount;
          existing.unpaidCount += 1;
        } else {
          existing.paidCount += 1;
        }
      }
    }

    return Array.from(groupMap.values()).sort((a, b) => {
      if (a.unpaidCount > 0 && b.unpaidCount === 0) return -1;
      if (a.unpaidCount === 0 && b.unpaidCount > 0) return 1;
      if (b.unpaidAmount !== a.unpaidAmount) {
        return b.unpaidAmount - a.unpaidAmount;
      }
      return a.customerName.localeCompare(b.customerName, "id-ID");
    });
  }, [debts, search, statusFilter]);

  const updateField = (field: keyof typeof form, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined, banner: undefined }));
  };

  const handleStepQty = (delta: number) => {
    const current = Number.isFinite(parsedQty) && parsedQty > 0 ? parsedQty : 1;
    const maxStock = selectedProduct ? Math.max(1, selectedProduct.stock) : 99999;
    const next = Math.min(maxStock, Math.max(1, current + delta));
    updateField("qty", String(next));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setNotice(null);
    setIsSubmitting(true);
    try {
      const result = await dataProvider.debts.create(form);
      if (!result.ok) {
        setErrors(result.errors);
        return;
      }
      setErrors({});
      setDebts(result.debts);
      setProducts(result.products);
      setNotice({
        variant: "success",
        text: `Utang ${result.debt.code} untuk ${result.debt.customerName} (${result.debt.productName} × ${result.debt.qty} = ${formatRupiah(result.debt.totalAmount, true)}) dicatat. Stok produk otomatis berkurang.`,
      });
      setForm(EMPTY_FORM);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmMarkPaid = async () => {
    if (!confirmPayTarget) return;
    setIsPaying(true);
    setNotice(null);
    try {
      const res = await dataProvider.debts.markPaid(confirmPayTarget.id);
      if (!res.ok) {
        setNotice({ variant: "error", text: res.error });
        setConfirmPayTarget(null);
        return;
      }
      setDebts(res.debts);
      setNotice({
        variant: "success",
        text: `Utang ${res.debt.code} (${res.debt.customerName} — ${formatRupiah(res.debt.totalAmount, true)}) ditandai lunas.`,
      });
      setConfirmPayTarget(null);
    } finally {
      setIsPaying(false);
    }
  };

  if (isSessionLoading) {
    return (
      <main className="min-h-screen flex items-center justify-center text-sm text-ceashyr-muted">
        Memuat halaman...
      </main>
    );
  }

  return (
    <AppShell
      role={role}
      activeNav="utang"
      title="Catat & Daftar Utang"
      subtitle="Catat transaksi utang pelanggan, kurangi stok otomatis, dan kelola pelunasan"
      email={email}
      onLogout={logout}
    >
      <div className="space-y-5">
        {notice && (
          <StatusBanner
            variant={notice.variant}
            onDismiss={() => setNotice(null)}
            dismissLabel="Tutup notifikasi utang"
          >
            {notice.text}
          </StatusBanner>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <KpiCard
            label="Total utang belum lunas"
            value={formatRupiah(totalUnpaidAmount, true)}
            subtitle={`${unpaidCustomerCount} pelanggan belum lunas`}
            valueTone="orange"
          />
          <KpiCard
            label="Catatan belum lunas"
            value={`${unpaidDebts.length} Catatan`}
            subtitle={`${unpaidUnits} unit produk tercatat`}
          />
          <KpiCard
            label="Utang sudah lunas"
            value={`${paidDebts.length} Catatan`}
            subtitle={`${formatRupiah(totalPaidAmount, true)} terbayar`}
          />
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-[380px_minmax(0,1fr)] gap-5 items-start">
          {/* Form Catat Utang Pelanggan (US-12) */}
          <SurfaceCard className="p-5 h-fit">
            <div className="pb-4 mb-4 border-b border-ceashyr-border">
              <h2 className="text-base font-medium text-ceashyr-ink">
                Form catat utang pelanggan
              </h2>
              <p className="text-xs text-ceashyr-muted mt-1">
                Stok produk berkurang otomatis dan transaksi berstatus Belum Lunas.
              </p>
            </div>

            {errors.banner && (
              <StatusBanner variant="error" className="mb-4 text-xs py-2.5">
                {errors.banner}
              </StatusBanner>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div>
                <label
                  htmlFor="debt-customer-name"
                  className="block text-xs font-medium text-ceashyr-ink mb-1.5"
                >
                  Nama pelanggan
                </label>
                <input
                  id="debt-customer-name"
                  list="debt-customer-suggestions"
                  type="text"
                  maxLength={80}
                  value={form.customerName}
                  onChange={(e) => updateField("customerName", e.target.value)}
                  placeholder="Mis. Andi (Teknik Perkapalan)"
                  className={`w-full h-10 px-3.5 rounded-lg border text-sm text-ceashyr-ink placeholder:text-ceashyr-muted focus:outline-none transition-colors duration-150 ease-ceashyr ${
                    errors.customerName
                      ? "border-ceashyr-red bg-ceashyr-red-soft/50"
                      : "border-ceashyr-border bg-ceashyr-field/70 focus:bg-ceashyr-cream focus:border-ceashyr-orange"
                  }`}
                />
                <datalist id="debt-customer-suggestions">
                  {existingCustomerNames.map((name) => (
                    <option key={name} value={name} />
                  ))}
                </datalist>
                {errors.customerName && (
                  <p className="mt-1.5 text-xs font-medium text-ceashyr-red">
                    {errors.customerName}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="debt-product-select"
                  className="block text-xs font-medium text-ceashyr-ink mb-1.5"
                >
                  Pilih produk
                </label>
                <select
                  id="debt-product-select"
                  value={form.productId}
                  onChange={(e) => updateField("productId", e.target.value)}
                  className={`w-full h-10 px-3 rounded-lg border text-sm text-ceashyr-ink bg-ceashyr-cream focus:outline-none transition-colors duration-150 ease-ceashyr ${
                    errors.productId
                      ? "border-ceashyr-red bg-ceashyr-red-soft/50"
                      : "border-ceashyr-border focus:border-ceashyr-orange"
                  }`}
                >
                  <option value="">-- Pilih produk --</option>
                  {products.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name} — {formatRupiah(product.price, true)} (Stok{" "}
                      {product.stock})
                    </option>
                  ))}
                </select>
                {errors.productId && (
                  <p className="mt-1.5 text-xs font-medium text-ceashyr-red">
                    {errors.productId}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="debt-qty"
                  className="block text-xs font-medium text-ceashyr-ink mb-1.5"
                >
                  Jumlah barang
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleStepQty(-1)}
                    aria-label="Kurangi jumlah utang"
                    className="w-10 h-10 rounded-lg bg-ceashyr-field border border-ceashyr-border text-ceashyr-ink flex items-center justify-center hover:bg-ceashyr-peach transition-colors duration-150 ease-ceashyr shrink-0"
                  >
                    <MinusIcon className="w-4 h-4" />
                  </button>
                  <input
                    id="debt-qty"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={form.qty}
                    onChange={(e) => updateField("qty", e.target.value)}
                    className={`w-full h-10 px-3 rounded-lg border text-center font-mono tabular-nums text-sm font-medium text-ceashyr-ink focus:outline-none transition-colors duration-150 ease-ceashyr ${
                      errors.qty
                        ? "border-ceashyr-red bg-ceashyr-red-soft/50"
                        : "border-ceashyr-border bg-ceashyr-field/70 focus:bg-ceashyr-cream focus:border-ceashyr-orange"
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => handleStepQty(1)}
                    aria-label="Tambah jumlah utang"
                    className="w-10 h-10 rounded-lg bg-ceashyr-orange text-ceashyr-on-orange flex items-center justify-center hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr shrink-0"
                  >
                    <PlusIcon className="w-4 h-4" />
                  </button>
                </div>
                {errors.qty && (
                  <p className="mt-1.5 text-xs font-medium text-ceashyr-red">
                    {errors.qty}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="debt-note"
                  className="block text-xs font-medium text-ceashyr-ink mb-1.5"
                >
                  Catatan tambahan (opsional)
                </label>
                <input
                  id="debt-note"
                  type="text"
                  maxLength={140}
                  value={form.note}
                  onChange={(e) => updateField("note", e.target.value)}
                  placeholder="Mis. Bayar besok siang"
                  className="w-full h-10 px-3.5 rounded-lg border border-ceashyr-border bg-ceashyr-field/70 text-sm text-ceashyr-ink placeholder:text-ceashyr-muted focus:bg-ceashyr-cream focus:border-ceashyr-orange focus:outline-none transition-colors duration-150 ease-ceashyr"
                />
              </div>

              {selectedProduct && hasValidLivePreview && (
                <div className="rounded-xl bg-ceashyr-field border border-ceashyr-border px-3.5 py-2.5 space-y-1 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-ceashyr-muted">Total utang</span>
                    <span className="font-mono tabular-nums font-medium text-ceashyr-orange">
                      {formatRupiah(liveTotal, true)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-ceashyr-muted">Sisa stok produk</span>
                    <span className="font-mono tabular-nums text-ceashyr-ink">
                      {selectedProduct.stock} →{" "}
                      {Math.max(0, selectedProduct.stock - parsedQty)} pcs
                    </span>
                  </div>
                </div>
              )}

              <div className="flex items-center gap-2.5 pt-1">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 h-10 rounded-lg bg-ceashyr-orange text-ceashyr-on-orange text-xs font-medium hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr disabled:opacity-60"
                >
                  {isSubmitting ? "Menyimpan..." : "Catat utang"}
                </button>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => {
                    setForm(EMPTY_FORM);
                    setErrors({});
                  }}
                  className="px-4 h-10 rounded-lg bg-ceashyr-cream border border-ceashyr-border-strong text-ceashyr-ink text-xs font-medium hover:bg-ceashyr-field transition-colors duration-150 ease-ceashyr"
                >
                  Reset
                </button>
              </div>
            </form>
          </SurfaceCard>

          {/* Daftar Utang per Pelanggan (US-13) */}
          <SurfaceCard className="p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-medium text-ceashyr-ink">
                  Daftar utang per pelanggan
                </h2>
                <p className="text-xs text-ceashyr-muted mt-0.5">
                  Item yang sudah lunas ditandai coret segaris dan menyimpan
                  tanggal pelunasan.
                </p>
              </div>

              <div className="inline-flex rounded-lg bg-ceashyr-field border border-ceashyr-border p-1 gap-1">
                {(
                  [
                    { key: "all", label: "Semua" },
                    { key: "unpaid", label: "Belum Lunas" },
                    { key: "paid", label: "Lunas" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setStatusFilter(tab.key)}
                    className={`h-7 px-3 rounded-md text-xs font-medium transition-[background-color,color] duration-150 ease-ceashyr ${
                      statusFilter === tab.key
                        ? "bg-ceashyr-cream text-ceashyr-ink shadow-ceashyr-card"
                        : "text-ceashyr-muted hover:text-ceashyr-ink"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="relative">
              <SearchIcon className="w-4 h-4 text-ceashyr-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama pelanggan, produk, atau kode (UTG-...)..."
                aria-label="Cari catatan utang"
                className="w-full h-10 pl-10 pr-3.5 rounded-lg border border-ceashyr-border bg-ceashyr-field/70 text-sm text-ceashyr-ink placeholder:text-ceashyr-muted focus:bg-ceashyr-cream focus:border-ceashyr-orange focus:outline-none transition-colors duration-150 ease-ceashyr"
              />
            </div>

            {filteredGroups.length === 0 ? (
              <div className="rounded-xl border border-dashed border-ceashyr-border-strong bg-ceashyr-field/50 p-8 text-center space-y-1.5">
                <p className="text-sm font-medium text-ceashyr-ink">
                  Belum ada catatan utang yang cocok
                </p>
                <p className="text-xs text-ceashyr-muted">
                  Tambahkan utang baru di formulir sebelah kiri atau ubah kata
                  kunci pencarian / filter status.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredGroups.map((group) => {
                  const isFullyPaid = group.unpaidCount === 0;
                  return (
                    <div
                      key={group.key}
                      className="rounded-xl border border-ceashyr-border bg-ceashyr-field/40 overflow-hidden"
                    >
                      <div className="px-4 py-3 bg-ceashyr-field border-b border-ceashyr-border flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="text-sm font-medium text-ceashyr-ink">
                              {group.customerName}
                            </h3>
                            <span
                              className={`px-2 py-0.5 rounded-md text-[11px] font-medium ${
                                isFullyPaid
                                  ? "bg-ceashyr-green-soft text-ceashyr-green"
                                  : "bg-ceashyr-amber-bg text-ceashyr-amber-ink"
                              }`}
                            >
                              {isFullyPaid
                                ? "Lunas"
                                : `${group.unpaidCount} Belum Lunas`}
                            </span>
                          </div>
                          <p className="text-xs text-ceashyr-muted mt-0.5">
                            {group.items.length} transaksi tercatat
                          </p>
                        </div>

                        <div className="text-right">
                          <p className="text-[11px] text-ceashyr-muted">
                            Sisa tagihan
                          </p>
                          <p
                            className={`font-mono tabular-nums text-sm font-medium ${
                              isFullyPaid
                                ? "text-ceashyr-green"
                                : "text-ceashyr-orange"
                            }`}
                          >
                            {formatRupiah(group.unpaidAmount, true)}
                          </p>
                        </div>
                      </div>

                      <div className="divide-y divide-ceashyr-border">
                        {group.items.map((item) => {
                          const isPaid = item.status === "paid";
                          return (
                            <div
                              key={item.id}
                              className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 bg-ceashyr-cream/60"
                            >
                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="px-1.5 py-0.5 rounded bg-ceashyr-field border border-ceashyr-border font-mono text-[11px] text-ceashyr-muted">
                                    {item.code}
                                  </span>
                                  <span
                                    className={`text-sm font-medium ${
                                      isPaid
                                        ? "line-through text-ceashyr-muted"
                                        : "text-ceashyr-ink"
                                    }`}
                                  >
                                    {item.productName} ({item.qty} pcs)
                                  </span>
                                </div>

                                <p className="font-mono tabular-nums text-[11px] text-ceashyr-muted">
                                  Dicatat: {formatDateTimeId(item.createdAt)}
                                  {isPaid && item.paidAt
                                    ? ` · Lunas: ${formatDateTimeId(item.paidAt)}`
                                    : ""}
                                </p>

                                {item.note && (
                                  <p
                                    className={`text-xs ${
                                      isPaid
                                        ? "line-through text-ceashyr-muted"
                                        : "text-ceashyr-secondary"
                                    }`}
                                  >
                                    Catatan: {item.note}
                                  </p>
                                )}
                              </div>

                              <div className="flex items-center gap-3 shrink-0">
                                <span
                                  className={`font-mono tabular-nums text-sm font-medium ${
                                    isPaid
                                      ? "line-through text-ceashyr-muted"
                                      : "text-ceashyr-ink"
                                  }`}
                                >
                                  {formatRupiah(item.totalAmount, true)}
                                </span>

                                {isPaid ? (
                                  <span className="h-8 px-2.5 rounded-lg bg-ceashyr-green-soft text-ceashyr-green text-xs font-medium inline-flex items-center gap-1">
                                    <CheckIcon className="w-3.5 h-3.5" />
                                    <span>Lunas</span>
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmPayTarget(item)}
                                    className="h-8 px-3 rounded-lg bg-ceashyr-orange text-ceashyr-on-orange text-xs font-medium hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr"
                                  >
                                    Tandai lunas
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </SurfaceCard>
        </div>
      </div>

      {confirmPayTarget &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-pay-debt-title"
            onClick={(e) => {
              if (e.target === e.currentTarget && !isPaying) {
                setConfirmPayTarget(null);
              }
            }}
            className="fixed inset-0 z-50 bg-[var(--ceashyr-overlay)] backdrop-blur-[2px] flex items-center justify-center p-4"
          >
            <div className="w-full max-w-[440px] rounded-xl bg-ceashyr-cream border border-ceashyr-border p-5 sm:p-6 shadow-ceashyr-float space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2
                    id="confirm-pay-debt-title"
                    className="text-base font-medium text-ceashyr-ink"
                  >
                    Tandai utang sebagai lunas?
                  </h2>
                  <p className="text-xs text-ceashyr-muted mt-0.5">
                    Tanggal pelunasan akan dicatat otomatis dan item akan dicoret
                    segaris.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setConfirmPayTarget(null)}
                  disabled={isPaying}
                  aria-label="Tutup konfirmasi pelunasan"
                  className="w-8 h-8 rounded-lg bg-ceashyr-field border border-ceashyr-border text-ceashyr-secondary hover:text-ceashyr-ink flex items-center justify-center shrink-0"
                >
                  <CloseIcon className="w-4 h-4" />
                </button>
              </div>

              <div className="rounded-xl bg-ceashyr-field border border-ceashyr-border p-3.5 space-y-1.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-ceashyr-muted">Kode &amp; pelanggan</span>
                  <span className="font-medium text-ceashyr-ink">
                    <span className="font-mono">{confirmPayTarget.code}</span> ·{" "}
                    {confirmPayTarget.customerName}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-ceashyr-muted">Produk</span>
                  <span className="text-ceashyr-ink">
                    {confirmPayTarget.productName} ({confirmPayTarget.qty} pcs)
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 pt-1 border-t border-ceashyr-border">
                  <span className="text-ceashyr-muted">Nominal pelunasan</span>
                  <span className="font-mono tabular-nums text-sm font-medium text-ceashyr-orange">
                    {formatRupiah(confirmPayTarget.totalAmount, true)}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={isPaying}
                  onClick={() => setConfirmPayTarget(null)}
                  className="h-10 rounded-lg bg-ceashyr-cream border border-ceashyr-border-strong text-ceashyr-ink text-xs font-medium hover:bg-ceashyr-field transition-colors duration-150 ease-ceashyr"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={isPaying}
                  onClick={() => void handleConfirmMarkPaid()}
                  className="h-10 rounded-lg bg-ceashyr-orange text-ceashyr-on-orange text-xs font-medium hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr disabled:opacity-60"
                >
                  {isPaying ? "Menyimpan..." : "Ya, tandai lunas"}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </AppShell>
  );
}
