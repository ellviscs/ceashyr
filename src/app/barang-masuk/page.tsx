"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { KpiCard } from "@/components/ui/KpiCard";
import { StatusBanner } from "@/components/ui/StatusBanner";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { useLiveSync } from "@/hooks/useLiveSync";
import { useSession } from "@/hooks/useSession";
import { readIncomingGoodsCache, readProductsCache } from "@/lib/offline-sync";
import { dataProvider } from "@/services";
import type {
  IncomingGoodsFormErrors,
  IncomingGoodsRecord,
  Product,
} from "@/types";

const EMPTY_FORM = {
  supplierName: "",
  invoiceNumber: "",
  receivedDate: new Date().toISOString().slice(0, 10),
  productId: "",
  noteQty: "",
  receivedQty: "",
  note: "",
};

export default function BarangMasukPage() {
  const { role, email, isLoading: isSessionLoading, logout } = useSession();
  const [products, setProducts] = useState<Product[]>([]);
  const [records, setRecords] = useState<IncomingGoodsRecord[]>([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState<IncomingGoodsFormErrors>({});
  const [notice, setNotice] = useState<{ variant: "success" | "warning" | "error"; text: string } | null>(null);
  const [filter, setFilter] = useState<"all" | "matched" | "discrepancy">("all");
  const [search, setSearch] = useState("");

  const loadIncomingGoodsData = useCallback(async () => {
    const [loadedProducts, loadedRecords] = await Promise.all([
      dataProvider.products.list(),
      dataProvider.incomingGoods.list(),
    ]);
    setProducts(loadedProducts);
    setRecords(loadedRecords);
  }, []);

  useEffect(() => {
    const cachedProducts = readProductsCache();
    const cachedRecords = readIncomingGoodsCache();
    if (cachedProducts.length > 0) setProducts(cachedProducts);
    if (cachedRecords.length > 0) setRecords(cachedRecords);
    void loadIncomingGoodsData();
  }, [loadIncomingGoodsData]);

  useLiveSync({
    scope: "all",
    onSync: loadIncomingGoodsData,
  });

  const selectedProduct = products.find((item) => item.id === form.productId);
  const noteQty = Number(form.noteQty);
  const receivedQty = Number(form.receivedQty);
  const hasLiveQty = Number.isFinite(noteQty) && Number.isFinite(receivedQty);
  const liveDiscrepancy = hasLiveQty ? receivedQty - noteQty : 0;

  const filteredRecords = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();
    return records.filter((record) => {
      const matchesFilter =
        filter === "all" ||
        (filter === "matched" && record.discrepancy === 0) ||
        (filter === "discrepancy" && record.discrepancy !== 0);
      const matchesSearch =
        !normalizedSearch ||
        record.supplierName.toLowerCase().includes(normalizedSearch) ||
        record.invoiceNumber.toLowerCase().includes(normalizedSearch) ||
        record.productName.toLowerCase().includes(normalizedSearch);
      return matchesFilter && matchesSearch;
    });
  }, [filter, records, search]);

  const todayRecords = records.filter((record) => record.receivedDate === new Date().toISOString().slice(0, 10));
  const matchedRecords = records.filter((record) => record.discrepancy === 0);
  const discrepancyRecords = records.filter((record) => record.discrepancy !== 0);
  const todayUnits = todayRecords.reduce((sum, record) => sum + record.receivedQty, 0);

  const updateField = (field: keyof typeof form, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const resetForm = () => {
    setForm({ ...EMPTY_FORM, receivedDate: new Date().toISOString().slice(0, 10) });
    setErrors({});
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setNotice(null);

    const result = await dataProvider.incomingGoods.create(form);

    if (!result.ok) {
      setErrors(result.errors);
      return;
    }

    setErrors({});
    setRecords(result.records);
    const [loadedProducts] = await Promise.all([dataProvider.products.list()]);
    setProducts(loadedProducts);

    const text = `${result.record.invoiceNumber} disimpan. Stok ${result.record.productName} menjadi ${result.record.stockAfter} (+${result.record.receivedQty} diterima), selisih ${result.record.discrepancy > 0 ? "+" : ""}${result.record.discrepancy} unit.`;
    setNotice({
      variant: result.record.discrepancy === 0 ? "success" : "warning",
      text,
    });
    resetForm();
  };

  if (isSessionLoading) {
    return <main className="min-h-screen flex items-center justify-center text-sm text-ceashyr-muted">Memuat halaman...</main>;
  }

  return (
    <AppShell
      role={role}
      activeNav="barang_masuk"
      title="Catat Barang Masuk"
      subtitle="Catat penerimaan barang dari pemasok dan cocokkan dengan jumlah di nota"
      email={email}
      onLogout={logout}
    >
      <div className="space-y-5">
        {notice && (
          <StatusBanner variant={notice.variant} onDismiss={() => setNotice(null)}>
            {notice.text}
          </StatusBanner>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <KpiCard label="Total penerimaan hari ini" value={`${todayRecords.length} Nota`} subtitle={`${todayUnits} unit diterima`} />
          <KpiCard label="Catatan sesuai nota" value={`${matchedRecords.length} Nota`} subtitle="Selisih 0 unit" />
          <KpiCard label="Catatan ada selisih" value={`${discrepancyRecords.length} Nota`} subtitle="Perlu konfirmasi pemasok" valueTone="orange" />
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-[380px_minmax(0,1fr)] gap-5">
          <SurfaceCard className="p-5 h-fit">
            <div className="pb-4 mb-4 border-b border-ceashyr-border">
              <h2 className="text-base font-medium">Form catat barang masuk</h2>
              <p className="text-xs text-ceashyr-muted mt-1">Stok diperbarui sesuai jumlah barang diterima.</p>
            </div>

            {errors.banner && <StatusBanner variant="error" className="mb-4">{errors.banner}</StatusBanner>}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2 gap-3">
                <Field label="Nama pemasok" error={errors.supplierName}>
                  <input value={form.supplierName} onChange={(event) => updateField("supplierName", event.target.value)} className="ceashyr-input" placeholder="PT Sumber Segar" />
                </Field>
                <Field label="Nomor nota" error={errors.invoiceNumber}>
                  <input value={form.invoiceNumber} onChange={(event) => updateField("invoiceNumber", event.target.value)} className="ceashyr-input" placeholder="NOTA-2026-004" />
                </Field>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2 gap-3">
                <Field label="Pilih produk" error={errors.productId}>
                  <select value={form.productId} onChange={(event) => updateField("productId", event.target.value)} className="ceashyr-input">
                    <option value="">-- Pilih produk --</option>
                    {products.map((product) => <option key={product.id} value={product.id}>{product.name} (Stok: {product.stock})</option>)}
                  </select>
                </Field>
                <Field label="Tanggal" error={errors.receivedDate}>
                  <input type="date" value={form.receivedDate} onChange={(event) => updateField("receivedDate", event.target.value)} className="ceashyr-input" />
                </Field>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Field label="Jumlah di nota" error={errors.noteQty}>
                  <input type="number" min="1" value={form.noteQty} onChange={(event) => updateField("noteQty", event.target.value)} className="ceashyr-input tabular-nums" placeholder="24" />
                </Field>
                <Field label="Jumlah diterima" error={errors.receivedQty}>
                  <input type="number" min="0" value={form.receivedQty} onChange={(event) => updateField("receivedQty", event.target.value)} className="ceashyr-input tabular-nums" placeholder="24" />
                </Field>
              </div>

              {form.noteQty !== "" && form.receivedQty !== "" && selectedProduct && (
                <div className={`rounded-lg border px-3.5 py-3 text-xs ${liveDiscrepancy === 0 ? "bg-ceashyr-green-soft border-ceashyr-green/30 text-ceashyr-green" : "bg-ceashyr-amber-bg border-ceashyr-amber-border text-ceashyr-amber-ink"}`}>
                  <p className="font-medium">Status pencocokan: {liveDiscrepancy === 0 ? "Sesuai nota" : liveDiscrepancy < 0 ? "Kurang dari nota" : "Lebih dari nota"}</p>
                  <p className="mt-1 font-mono tabular-nums">Selisih: {liveDiscrepancy > 0 ? "+" : ""}{liveDiscrepancy}</p>
                  <p className="mt-1">Stok {selectedProduct.name}: {selectedProduct.stock} → {selectedProduct.stock + (receivedQty >= 0 ? receivedQty : 0)} ({receivedQty >= 0 ? `+${receivedQty}` : "+0"} unit)</p>
                </div>
              )}

              <Field label="Catatan tambahan (opsional)">
                <textarea value={form.note} onChange={(event) => updateField("note", event.target.value)} className="ceashyr-input min-h-20 resize-y" placeholder="Kondisi barang, catatan selisih..." />
              </Field>

              <div className="flex gap-2">
                <button type="submit" className="h-10 flex-1 rounded-lg bg-ceashyr-orange text-ceashyr-on-orange text-sm font-medium hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr">Simpan barang masuk</button>
                <button type="button" onClick={resetForm} className="h-10 px-4 rounded-lg bg-ceashyr-cream border border-ceashyr-border text-ceashyr-ink text-sm font-medium hover:bg-ceashyr-field transition-colors duration-150 ease-ceashyr">Reset</button>
              </div>
            </form>
          </SurfaceCard>

          <SurfaceCard className="p-5 min-w-0">
            <div className="pb-4 mb-4 border-b border-ceashyr-border flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-base font-medium">Daftar barang masuk</h2>
                <p className="text-xs text-ceashyr-muted mt-1">Selisih dihitung otomatis: diterima − nota.</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <input value={search} onChange={(event) => setSearch(event.target.value)} className="ceashyr-input h-9 w-full sm:w-52" placeholder="Cari pemasok, nota, produk..." />
                <select value={filter} onChange={(event) => setFilter(event.target.value as typeof filter)} className="ceashyr-input h-9 w-36">
                  <option value="all">Semua</option>
                  <option value="matched">Sesuai</option>
                  <option value="discrepancy">Selisih</option>
                </select>
              </div>
            </div>

            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-ceashyr-field border-y border-ceashyr-border text-ceashyr-muted">
                    <th className="text-left py-2.5 px-2.5 font-medium">Nota & Pemasok</th>
                    <th className="text-left py-2.5 px-2.5 font-medium">Produk</th>
                    <th className="text-right py-2.5 px-2.5 font-medium">Nota</th>
                    <th className="text-right py-2.5 px-2.5 font-medium">Terima</th>
                    <th className="text-right py-2.5 px-2.5 font-medium">Selisih</th>
                    <th className="text-right py-2.5 px-2.5 font-medium">Stok</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRecords.map((record) => (
                    <tr key={record.id} className="border-b border-ceashyr-border/60 last:border-0 hover:bg-ceashyr-field/40 transition-colors duration-150 ease-ceashyr">
                      <td className="py-3 px-2"><p className="font-mono font-medium">{record.invoiceNumber}</p><p className="text-ceashyr-muted mt-1">{record.supplierName}</p></td>
                      <td className="py-3 px-2 font-medium">{record.productName}</td>
                      <td className="py-3 px-2 text-right font-mono tabular-nums">{record.noteQty}</td>
                      <td className="py-3 px-2 text-right font-mono tabular-nums">{record.receivedQty}</td>
                      <td className="py-3 px-2 text-right"><span className={`inline-flex rounded-md px-2 py-1 font-mono font-medium tabular-nums ${record.discrepancy === 0 ? "bg-ceashyr-green-soft text-ceashyr-green" : "bg-ceashyr-amber-bg text-ceashyr-amber-ink"}`}>{record.discrepancy > 0 ? "+" : ""}{record.discrepancy} ({record.discrepancy === 0 ? "Sesuai" : record.discrepancy < 0 ? "Kurang" : "Lebih"})</span></td>
                      <td className="py-3 px-2 text-right font-mono tabular-nums">{record.stockBefore}→{record.stockAfter}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="lg:hidden space-y-3">
              {filteredRecords.map((record) => (
                <div key={record.id} className="rounded-lg border border-ceashyr-border p-3">
                  <div className="flex justify-between gap-2"><div><p className="text-sm font-medium">{record.productName}</p><p className="text-xs text-ceashyr-muted mt-1">{record.invoiceNumber} · {record.supplierName}</p></div><span className={`h-fit rounded-md px-2 py-1 text-xs font-mono font-medium ${record.discrepancy === 0 ? "bg-ceashyr-green-soft text-ceashyr-green" : "bg-ceashyr-amber-bg text-ceashyr-amber-ink"}`}>{record.discrepancy > 0 ? "+" : ""}{record.discrepancy}</span></div>
                  <p className="text-xs mt-3">Nota {record.noteQty} · Terima {record.receivedQty} · Stok {record.stockBefore}→{record.stockAfter}</p>
                </div>
              ))}
            </div>

            {filteredRecords.length === 0 && <p className="text-sm text-ceashyr-muted py-8 text-center">Belum ada data yang cocok dengan filter.</p>}
          </SurfaceCard>
        </div>
      </div>
    </AppShell>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-medium text-ceashyr-secondary">{label}</span>
      {children}
      {error && <span className="block text-xs text-ceashyr-red">{error}</span>}
    </label>
  );
}
