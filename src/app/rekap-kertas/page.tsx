"use client";

import React, { useEffect, useRef, useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import {
  AlertTriangleIcon,
  CheckIcon,
  ImageIcon,
  MinusIcon,
  PaperOcrCameraIcon,
  PlusIcon,
} from "@/components/layout/SidebarIcons";
import { SAMPLE_OCR_PRESETS, SEED_PRODUCTS } from "@/constants/seed-data";
import { formatDateTimeId, formatRupiah } from "@/lib/formatters";
import {
  enqueueOfflineOcr,
  getOcrQueue,
  getOcrReports,
  getProducts,
  getSession,
  processOcrQueue,
  saveDigitalOcrReport,
} from "@/lib/storage/repository";
import type {
  OcrExtractedItem,
  OcrReportRecord,
  OcrSamplePreset,
  Product,
  UserRole,
} from "@/types";

type OcrStep = "empty" | "ready" | "converted" | "saved";

/**
 * Halaman Rekap Laporan Kertas OCR & Antrean Offline (US-16).
 */
export default function RekapKertasPage() {
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  const [role, setRole] = useState<UserRole>("pengelola");
  const [email, setEmail] = useState<string | undefined>(undefined);
  const [products, setProducts] = useState<Product[]>(SEED_PRODUCTS);

  const [step, setStep] = useState<OcrStep>("empty");
  const [activePreset, setActivePreset] = useState<OcrSamplePreset>(
    SAMPLE_OCR_PRESETS[0]
  );
  const [activeFileName, setActiveFileName] = useState("");
  const [previewUrl, setPreviewUrl] = useState<string | undefined>(undefined);
  const [rawText, setRawText] = useState("");
  const [extractedItems, setExtractedItems] = useState<OcrExtractedItem[]>([]);
  const [isProcessingOcr, setIsProcessingOcr] = useState(false);

  const [simulatedOffline, setSimulatedOffline] = useState(false);
  const [browserOnline, setBrowserOnline] = useState(true);

  const [queue, setQueue] = useState<OcrReportRecord[]>([]);
  const [reports, setReports] = useState<OcrReportRecord[]>([]);
  const [lastSavedReport, setLastSavedReport] =
    useState<OcrReportRecord | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  useEffect(() => {
    const session = getSession();
    if (session) {
      setRole(session.role);
      setEmail(session.email);
    }
    setProducts(getProducts());
    setQueue(getOcrQueue());
    setReports(getOcrReports());

    const online = typeof navigator !== "undefined" ? navigator.onLine : true;
    setBrowserOnline(online);
    const onOnline = () => setBrowserOnline(true);
    const onOffline = () => setBrowserOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  const isOffline = simulatedOffline || !browserOnline;

  const handleSelectPreset = (preset: OcrSamplePreset) => {
    setStatusNotice(null);
    setActivePreset(preset);
    setActiveFileName(preset.fileName);
    setPreviewUrl(undefined);
    setRawText(preset.rawText);
    setExtractedItems(preset.items.map((item) => ({ ...item })));
    setStep("ready");
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setStatusNotice(null);

    const fallbackPreset = SAMPLE_OCR_PRESETS[0];
    setActivePreset(fallbackPreset);
    setActiveFileName(file.name);
    setRawText(fallbackPreset.rawText);
    setExtractedItems(fallbackPreset.items.map((item) => ({ ...item })));

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setPreviewUrl(reader.result);
      }
      setStep("ready");
    };
    reader.onerror = () => {
      setPreviewUrl(undefined);
      setStep("ready");
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleSaveOfflineQueue = (autoFromOcr = false) => {
    enqueueOfflineOcr(
      activeFileName || activePreset.fileName,
      activePreset.key,
      previewUrl
    );
    setQueue(getOcrQueue());
    setStep("empty");
    setActiveFileName("");
    setPreviewUrl(undefined);
    setStatusNotice(
      autoFromOcr
        ? "Koneksi offline: foto otomatis disimpan ke antrean lokal perangkat agar data aman."
        : "Foto laporan disimpan ke antrean offline lokal perangkat."
    );
  };

  const handleRunOcr = () => {
    if (step !== "ready") return;
    if (isOffline) {
      handleSaveOfflineQueue(true);
      return;
    }

    setIsProcessingOcr(true);
    setStatusNotice(null);
    setTimeout(() => {
      setIsProcessingOcr(false);
      setStep("converted");
    }, 350);
  };

  const handleAdjustOcrQty = (itemId: string, delta: number) => {
    setExtractedItems((prev) =>
      prev.map((item) => {
        if (item.id !== itemId) return item;
        const nextQty = Math.max(0, item.qtySold + delta);
        return {
          ...item,
          qtySold: nextQty,
          subtotal: nextQty * item.unitPrice,
        };
      })
    );
  };

  const handleSaveDigitalReport = () => {
    const saved = saveDigitalOcrReport(
      extractedItems,
      activeFileName || activePreset.fileName,
      previewUrl
    );
    setLastSavedReport(saved);
    setReports(getOcrReports());
    setStep("saved");
    setStatusNotice(null);
  };

  const handleProcessQueue = (recordId?: string) => {
    if (isOffline) {
      setStatusNotice(
        "Koneksi masih offline. Aktifkan mode WiFi normal untuk memproses antrean."
      );
      return;
    }
    const remaining = processOcrQueue(recordId);
    setQueue(remaining);
    setReports(getOcrReports());
    setStatusNotice(
      recordId
        ? "Satu foto dari antrean offline berhasil dikonversi ke rekap digital."
        : "Seluruh foto di antrean offline berhasil diproses ke rekap digital."
    );
  };

  const handleResetUpload = () => {
    setStep("empty");
    setActiveFileName("");
    setPreviewUrl(undefined);
    setLastSavedReport(null);
    setStatusNotice(null);
  };

  const totalExtractedItems = extractedItems.reduce(
    (sum, item) => sum + item.qtySold,
    0
  );
  const totalExtractedAmount = extractedItems.reduce(
    (sum, item) => sum + item.subtotal,
    0
  );

  return (
    <AppShell
      role={role}
      activeNav="rekap"
      email={email}
      title="Rekap laporan kertas"
      subtitle="Unggah foto catatan harian kertas untuk dikonversi menjadi data digital"
      headerRightSlot={
        <button
          type="button"
          onClick={() => setSimulatedOffline((prev) => !prev)}
          className={`h-9 px-3 rounded-lg border text-xs font-medium inline-flex items-center gap-2 transition-colors duration-150 ease-ceashyr ${
            isOffline
              ? "bg-ceashyr-amber-bg border-ceashyr-amber-border text-ceashyr-amber-ink"
              : "bg-ceashyr-cream border-ceashyr-border text-ceashyr-secondary hover:text-ceashyr-ink"
          }`}
        >
          <span
            className={`w-2 h-2 rounded-full ${
              isOffline ? "bg-ceashyr-amber-ink" : "bg-ceashyr-green"
            }`}
          />
          <span>
            {isOffline
              ? "Simulasi offline aktif"
              : "WiFi normal (simulasi offline)"}
          </span>
        </button>
      }
    >
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileChange}
        className="hidden"
      />
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />

      <div className="space-y-5">
        {statusNotice && (
          <div
            role="status"
            className={`rounded-lg border px-4 py-3 text-xs md:text-sm font-medium flex items-center gap-2 ${
              isOffline
                ? "bg-ceashyr-amber-bg border-ceashyr-amber-border text-ceashyr-amber-ink"
                : "bg-ceashyr-green-soft border-ceashyr-green/30 text-ceashyr-green"
            }`}
          >
            {isOffline ? (
              <AlertTriangleIcon className="w-4 h-4 shrink-0" />
            ) : (
              <CheckIcon className="w-4 h-4 shrink-0" />
            )}
            <span>{statusNotice}</span>
          </div>
        )}

        {/* State 1: Empty Upload */}
        {step === "empty" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <section className="lg:col-span-5 rounded-2xl bg-ceashyr-cream border border-ceashyr-border p-5 md:p-6 shadow-ceashyr-card space-y-4">
              <h2 className="text-base font-medium text-ceashyr-ink">
                Ambil atau unggah foto catatan
              </h2>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  className="h-10 px-3 rounded-lg bg-ceashyr-orange text-white text-xs font-medium hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr inline-flex items-center justify-center gap-1.5"
                >
                  <PaperOcrCameraIcon className="w-4 h-4" />
                  <span>Ambil foto</span>
                </button>
                <button
                  type="button"
                  onClick={() => galleryInputRef.current?.click()}
                  className="h-10 px-3 rounded-lg bg-ceashyr-cream border border-ceashyr-border text-ceashyr-ink text-xs font-medium hover:bg-ceashyr-field transition-colors duration-150 ease-ceashyr inline-flex items-center justify-center gap-1.5"
                >
                  <ImageIcon className="w-4 h-4" />
                  <span>Pilih galeri</span>
                </button>
              </div>

              <div className="rounded-xl border border-dashed border-ceashyr-border-strong bg-ceashyr-field/50 p-6 text-center space-y-1.5">
                <p className="text-xs font-medium text-ceashyr-ink">
                  Belum ada foto laporan dipilih
                </p>
                <p className="text-xs text-ceashyr-muted leading-relaxed">
                  Ambil foto catatan harian di kertas atau pilih gambar dari
                  perangkat untuk diubah menjadi data digital.
                </p>
              </div>

              <div className="pt-3 border-t border-ceashyr-border space-y-2">
                <p className="text-xs text-ceashyr-muted">
                  Contoh foto laporan (3 sampel preset)
                </p>
                <div className="space-y-1.5">
                  {SAMPLE_OCR_PRESETS.map((preset) => (
                    <button
                      key={preset.key}
                      type="button"
                      onClick={() => handleSelectPreset(preset)}
                      className="w-full text-left h-9 px-3 rounded-lg bg-ceashyr-field/60 border border-ceashyr-border text-xs font-medium text-ceashyr-ink hover:border-ceashyr-border-strong hover:bg-ceashyr-field transition-colors duration-150 ease-ceashyr"
                    >
                      {preset.title}
                    </button>
                  ))}
                </div>
              </div>
            </section>

            <section className="lg:col-span-7 rounded-2xl bg-ceashyr-cream border border-ceashyr-border p-5 md:p-6 shadow-ceashyr-card space-y-4">
              <h2 className="text-base font-medium text-ceashyr-ink">
                Katalog &amp; pratinjau konversi digital
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {products.slice(0, 3).map((p) => (
                  <div
                    key={p.id}
                    className="h-32 rounded-xl bg-ceashyr-forest p-4 flex flex-col justify-between text-white"
                  >
                    <span className="text-sm font-medium line-clamp-2">
                      {p.name}
                    </span>
                    <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                      <span className="text-ceashyr-forest-sub">
                        {formatRupiah(p.price, true)}
                      </span>
                      <span>0 pcs</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-ceashyr-border">
                <span className="text-xs font-medium text-ceashyr-secondary">
                  Total rekap digital (0 item)
                </span>
                <span className="font-mono tabular-nums text-base font-medium text-ceashyr-ink">
                  Rp 0
                </span>
              </div>
            </section>
          </div>
        )}

        {/* State 2: Foto Siap Diproses */}
        {step === "ready" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <section className="lg:col-span-5 rounded-2xl bg-ceashyr-cream border border-ceashyr-border p-5 md:p-6 shadow-ceashyr-card space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-medium text-ceashyr-ink">
                  Foto laporan terpilih
                </h2>
                <span className="px-2.5 py-0.5 rounded-md bg-ceashyr-green-soft text-ceashyr-green text-xs font-medium">
                  Siap diproses
                </span>
              </div>

              <p className="font-mono text-xs text-ceashyr-muted">
                {activeFileName}
              </p>

              {previewUrl && (
                <div className="rounded-xl overflow-hidden border border-ceashyr-border bg-white max-h-48">
                  <img
                    src={previewUrl}
                    alt={activeFileName}
                    className="w-full h-44 object-contain"
                  />
                </div>
              )}

              <pre className="rounded-xl bg-ceashyr-field border border-ceashyr-border p-3.5 text-xs text-ceashyr-ink whitespace-pre-wrap font-mono leading-relaxed">
                {rawText}
              </pre>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  className="h-9 px-3 rounded-lg bg-ceashyr-cream border border-ceashyr-border text-ceashyr-ink text-xs font-medium hover:bg-ceashyr-field transition-colors duration-150 ease-ceashyr"
                >
                  Ganti via kamera
                </button>
                <button
                  type="button"
                  onClick={() => galleryInputRef.current?.click()}
                  className="h-9 px-3 rounded-lg bg-ceashyr-cream border border-ceashyr-border text-ceashyr-ink text-xs font-medium hover:bg-ceashyr-field transition-colors duration-150 ease-ceashyr"
                >
                  Pilih ulang galeri
                </button>
              </div>
            </section>

            <section className="lg:col-span-7 rounded-2xl bg-ceashyr-cream border border-ceashyr-border p-5 md:p-6 shadow-ceashyr-card space-y-4">
              <h2 className="text-base font-medium text-ceashyr-ink">
                Konversi ke data digital
              </h2>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={handleRunOcr}
                  disabled={isProcessingOcr}
                  className="w-full h-10 rounded-lg bg-ceashyr-orange text-white text-sm font-medium hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr disabled:opacity-60"
                >
                  {isProcessingOcr
                    ? "Membaca teks foto"
                    : "Baca teks foto (OCR)"}
                </button>

                <button
                  type="button"
                  onClick={() => handleSaveOfflineQueue(false)}
                  className="w-full h-10 rounded-lg bg-ceashyr-amber-bg border border-ceashyr-amber-border text-ceashyr-amber-ink text-xs font-medium hover:bg-ceashyr-field transition-colors duration-150 ease-ceashyr"
                >
                  Simpan ke antrean offline
                </button>
              </div>

              <div className="pt-2 space-y-2.5">
                <p className="text-xs font-medium text-ceashyr-secondary">
                  Referensi produk kantin ({products.length} item)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {products.slice(0, 3).map((p) => (
                    <div
                      key={p.id}
                      className="h-28 rounded-xl bg-ceashyr-forest p-3.5 flex flex-col justify-between text-white"
                    >
                      <span className="text-xs font-medium line-clamp-2">
                        {p.name}
                      </span>
                      <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                        <span className="text-ceashyr-forest-sub">
                          {formatRupiah(p.price, true)}
                        </span>
                        <span>Stok {p.stock}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </div>
        )}

        {/* State 3: Hasil Konversi & Koreksi */}
        {step === "converted" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <section className="lg:col-span-7 rounded-2xl bg-ceashyr-cream border border-ceashyr-border p-5 md:p-6 shadow-ceashyr-card space-y-4">
              <h2 className="text-base font-medium text-ceashyr-ink">
                Hasil pembacaan OCR ({extractedItems.length} produk)
              </h2>

              <div className="rounded-lg bg-ceashyr-green-soft border border-ceashyr-green/30 text-ceashyr-green px-4 py-2.5 text-xs font-medium flex items-center gap-2">
                <CheckIcon className="w-4 h-4 shrink-0" />
                <span>
                  {extractedItems.length} baris barang dikonversi menjadi data
                  digital
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {extractedItems.map((item) => (
                  <div
                    key={item.id}
                    className="h-32 rounded-xl bg-ceashyr-forest p-4 flex flex-col justify-between text-white"
                  >
                    <span className="text-sm font-medium line-clamp-2">
                      {item.productName}
                    </span>
                    <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                      <span className="text-ceashyr-forest-sub">
                        {formatRupiah(item.unitPrice, true)}
                      </span>
                      <span>{item.qtySold} pcs</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="rounded-xl bg-ceashyr-field border border-ceashyr-border p-3.5 space-y-1">
                <p className="text-xs font-medium text-ceashyr-ink">
                  Teks terbaca dari foto
                </p>
                <p className="text-xs font-mono text-ceashyr-secondary whitespace-pre-wrap">
                  {rawText}
                </p>
              </div>
            </section>

            <aside className="lg:col-span-5 rounded-2xl bg-ceashyr-cream border border-ceashyr-border p-5 md:p-6 shadow-ceashyr-card space-y-4">
              <h2 className="text-base font-medium text-ceashyr-ink">
                Koreksi &amp; simpan rekap digital
              </h2>

              <div className="space-y-2.5">
                {extractedItems.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl bg-ceashyr-field border border-ceashyr-border p-3 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-ceashyr-ink truncate">
                        {item.productName}
                      </p>
                      <p className="font-mono tabular-nums text-[11px] text-ceashyr-muted">
                        {item.qtySold} × {formatRupiah(item.unitPrice, true)}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleAdjustOcrQty(item.id, -1)}
                        aria-label={`Kurangi ${item.productName}`}
                        className="w-7 h-7 rounded-lg bg-ceashyr-cream border border-ceashyr-border text-ceashyr-ink flex items-center justify-center hover:bg-ceashyr-peach transition-colors duration-150 ease-ceashyr"
                      >
                        <MinusIcon className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-6 text-center font-mono tabular-nums text-xs font-medium">
                        {item.qtySold}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleAdjustOcrQty(item.id, 1)}
                        aria-label={`Tambah ${item.productName}`}
                        className="w-7 h-7 rounded-lg bg-ceashyr-orange text-white flex items-center justify-center hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr"
                      >
                        <PlusIcon className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-20 text-right font-mono tabular-nums text-xs font-medium text-ceashyr-ink">
                        {formatRupiah(item.subtotal, true)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-ceashyr-border">
                <span className="text-xs font-medium text-ceashyr-secondary">
                  Total rekap ({totalExtractedItems} item)
                </span>
                <span className="font-mono tabular-nums text-lg font-medium text-ceashyr-ink">
                  {formatRupiah(totalExtractedAmount, true)}
                </span>
              </div>

              <button
                type="button"
                onClick={handleSaveDigitalReport}
                className="w-full h-10 rounded-lg bg-ceashyr-orange text-white text-sm font-medium hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr"
              >
                Simpan rekap digital
              </button>
            </aside>
          </div>
        )}

        {/* State 4: Rekap Tersimpan */}
        {step === "saved" && lastSavedReport && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <section className="lg:col-span-7 rounded-2xl bg-ceashyr-cream border border-ceashyr-border p-5 md:p-6 shadow-ceashyr-card space-y-4">
              <h2 className="text-base font-medium text-ceashyr-ink">
                Ringkasan uji sampel &amp; produk
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {products.slice(0, 3).map((p) => (
                  <div
                    key={p.id}
                    className="h-28 rounded-xl bg-ceashyr-forest p-3.5 flex flex-col justify-between text-white"
                  >
                    <span className="text-xs font-medium line-clamp-2">
                      {p.name}
                    </span>
                    <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                      <span className="text-ceashyr-forest-sub">
                        {formatRupiah(p.price, true)}
                      </span>
                      <span>Stok {p.stock}</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-2 pt-1">
                <p className="text-xs font-medium text-ceashyr-secondary">
                  Akurasi sampel foto laporan
                </p>
                {SAMPLE_OCR_PRESETS.map((preset) => (
                  <div
                    key={preset.key}
                    className="rounded-lg bg-ceashyr-green-soft border border-ceashyr-green/30 text-ceashyr-green px-3.5 py-2 text-xs font-medium"
                  >
                    {preset.accuracyLabel.replace(/^✓\s*/, "")}
                  </div>
                ))}
              </div>
            </section>

            <aside className="lg:col-span-5 rounded-2xl bg-ceashyr-cream border border-ceashyr-border p-5 md:p-6 shadow-ceashyr-card space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-md bg-ceashyr-green-soft text-ceashyr-green flex items-center justify-center shrink-0">
                    <CheckIcon className="w-4 h-4" />
                  </span>
                  <h2 className="text-base font-medium text-ceashyr-ink">
                    Rekap kertas tersimpan
                  </h2>
                </div>
                <span className="font-mono text-xs text-ceashyr-secondary bg-ceashyr-field border border-ceashyr-border px-2 py-0.5 rounded-md">
                  {lastSavedReport.code}
                </span>
              </div>

              <div className="rounded-xl bg-ceashyr-field border border-ceashyr-border divide-y divide-ceashyr-border text-xs">
                <div className="flex items-center justify-between px-3.5 py-2.5">
                  <span className="text-ceashyr-muted">Tanggal</span>
                  <span className="font-mono tabular-nums text-ceashyr-ink">
                    {formatDateTimeId(lastSavedReport.createdAt)}
                  </span>
                </div>
                <div className="flex items-center justify-between px-3.5 py-2.5">
                  <span className="text-ceashyr-muted">Total barang</span>
                  <span className="font-mono tabular-nums font-medium text-ceashyr-ink">
                    {lastSavedReport.totalItems} pcs
                  </span>
                </div>
                <div className="flex items-center justify-between px-3.5 py-3">
                  <span className="text-ceashyr-muted">Total rekap</span>
                  <span className="font-mono tabular-nums text-base font-medium text-ceashyr-orange">
                    {formatRupiah(lastSavedReport.totalAmount, true)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleResetUpload}
                className="w-full h-10 rounded-lg bg-ceashyr-orange text-white text-sm font-medium hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr"
              >
                Unggah foto laporan baru
              </button>
            </aside>
          </div>
        )}

        {/* Antrean Offline Lokal */}
        {queue.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <section className="lg:col-span-8 rounded-2xl bg-ceashyr-cream border border-ceashyr-border p-5 md:p-6 shadow-ceashyr-card space-y-3">
              <h2 className="text-base font-medium text-ceashyr-ink">
                Antrean foto offline (penyimpanan lokal)
              </h2>

              <div className="rounded-lg bg-ceashyr-amber-bg border border-ceashyr-amber-border text-ceashyr-amber-ink px-4 py-2.5 text-xs font-medium flex items-center gap-2">
                <AlertTriangleIcon className="w-4 h-4 shrink-0" />
                <span>
                  Saat WiFi bermasalah, foto disimpan di perangkat agar data
                  tidak hilang.
                </span>
              </div>

              {!isOffline && (
                <div className="rounded-lg bg-ceashyr-green-soft border border-ceashyr-green/30 text-ceashyr-green px-4 py-2.5 text-xs font-medium flex items-center gap-2">
                  <CheckIcon className="w-4 h-4 shrink-0" />
                  <span>
                    Koneksi normal: {queue.length} foto siap diproses ke data
                    digital.
                  </span>
                </div>
              )}

              <div className="space-y-2.5">
                {queue.map((rec) => (
                  <div
                    key={rec.id}
                    className="rounded-xl bg-ceashyr-field border border-ceashyr-border p-3.5 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <p className="font-mono text-xs font-medium text-ceashyr-ink">
                        {rec.fileName}
                      </p>
                      <p className="text-[11px] text-ceashyr-muted mt-0.5">
                        {formatDateTimeId(rec.createdAt)} — {rec.notes}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleProcessQueue(rec.id)}
                      className="h-9 px-3.5 rounded-lg bg-ceashyr-orange text-white text-xs font-medium hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr"
                    >
                      Proses sekarang
                    </button>
                  </div>
                ))}
              </div>
            </section>

            <aside className="lg:col-span-4 rounded-2xl bg-ceashyr-cream border border-ceashyr-border p-5 md:p-6 shadow-ceashyr-card space-y-3">
              <h2 className="text-base font-medium text-ceashyr-ink">
                Status penyimpanan perangkat
              </h2>
              <p className="text-xs font-medium text-ceashyr-green">
                Penyimpanan lokal aktif
              </p>
              <p className="font-mono tabular-nums text-lg font-medium text-ceashyr-ink">
                {queue.length} foto tersimpan
              </p>
              <p className="text-xs text-ceashyr-muted leading-relaxed">
                Foto di antrean siap dikonversi ke data digital saat koneksi
                tersambung kembali.
              </p>
              <button
                type="button"
                onClick={() => handleProcessQueue()}
                className="w-full h-10 rounded-lg bg-ceashyr-orange text-white text-xs font-medium hover:bg-ceashyr-orange-hover transition-colors duration-150 ease-ceashyr"
              >
                Proses semua antrean ({queue.length})
              </button>
            </aside>
          </div>
        )}

        {/* Riwayat Rekap Tersimpan */}
        {reports.length > 0 && (
          <section className="rounded-2xl bg-ceashyr-cream border border-ceashyr-border p-5 md:p-6 shadow-ceashyr-card space-y-3">
            <h2 className="text-base font-medium text-ceashyr-ink">
              Riwayat rekap digital ({reports.length} laporan)
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {reports.map((rep) => (
                <div
                  key={rep.id}
                  className="rounded-xl bg-ceashyr-field border border-ceashyr-border p-3.5 space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-medium text-ceashyr-ink">
                      {rep.code}
                    </span>
                    <span className="font-mono tabular-nums font-medium text-ceashyr-orange">
                      {formatRupiah(rep.totalAmount, true)}
                    </span>
                  </div>
                  <p className="text-xs text-ceashyr-secondary truncate">
                    {rep.fileName} · {rep.totalItems} pcs
                  </p>
                  <p className="font-mono text-[11px] text-ceashyr-muted">
                    {formatDateTimeId(rep.createdAt)}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </AppShell>
  );
}
