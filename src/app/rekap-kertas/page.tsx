"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { StatusBanner } from "@/components/ui/StatusBanner";
import { SAMPLE_OCR_PRESETS, SEED_PRODUCTS } from "@/constants/seed-data";
import { OcrHistorySection } from "@/features/ocr/components/OcrHistorySection";
import { OcrOfflineQueueSection } from "@/features/ocr/components/OcrOfflineQueueSection";
import { OcrReadyStep } from "@/features/ocr/components/OcrReadyStep";
import { OcrReviewStep } from "@/features/ocr/components/OcrReviewStep";
import { OcrSavedStep } from "@/features/ocr/components/OcrSavedStep";
import { OcrUploadStep } from "@/features/ocr/components/OcrUploadStep";
import { ocrEngine } from "@/features/ocr/ocr-engine";
import { useLiveSync } from "@/hooks/useLiveSync";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { useSession } from "@/hooks/useSession";
import { dataProvider } from "@/services";
import type {
  OcrExtractedItem,
  OcrReportRecord,
  OcrSamplePreset,
  Product,
} from "@/types";

const OCR_STEP_ITEMS: Array<{ key: OcrStep; num: string; label: string }> = [
  { key: "empty", num: "01", label: "Unggah foto" },
  { key: "ready", num: "02", label: "Siap pindai" },
  { key: "converted", num: "03", label: "Verifikasi" },
  { key: "saved", num: "04", label: "Tersimpan" },
];

type OcrStep = "empty" | "ready" | "converted" | "saved";

/**
 * Halaman Rekap Laporan Kertas OCR & Antrean Offline (US-16).
 */
export default function RekapKertasPage() {
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  const { role, email } = useSession({ fallbackRole: "pengelola" });
  const browserOnline = useOnlineStatus();

  const [products, setProducts] = useState<Product[]>(SEED_PRODUCTS);
  const [step, setStep] = useState<OcrStep>("empty");
  const [activePresetKey, setActivePresetKey] = useState<string>(
    SAMPLE_OCR_PRESETS[0].key
  );
  const [activeFileName, setActiveFileName] = useState("");
  const [previewUrl, setPreviewUrl] = useState<string | undefined>(undefined);
  const [rawText, setRawText] = useState("");
  const [extractedItems, setExtractedItems] = useState<OcrExtractedItem[]>([]);
  const [isProcessingOcr, setIsProcessingOcr] = useState(false);
  const [isSavingReport, setIsSavingReport] = useState(false);

  const [simulatedOffline, setSimulatedOffline] = useState(false);
  const [queue, setQueue] = useState<OcrReportRecord[]>([]);
  const [reports, setReports] = useState<OcrReportRecord[]>([]);
  const [lastSavedReport, setLastSavedReport] =
    useState<OcrReportRecord | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const loadOcrData = useCallback(async () => {
    const [loadedProducts, loadedQueue, loadedReports] = await Promise.all([
      dataProvider.products.list(),
      dataProvider.ocr.listQueue(),
      dataProvider.ocr.listReports(),
    ]);
    setProducts(loadedProducts);
    setQueue(loadedQueue);
    setReports(loadedReports);
  }, []);

  useEffect(() => {
    void loadOcrData();
  }, [loadOcrData]);

  useLiveSync({
    scope: "all",
    onSync: loadOcrData,
  });

  const isOffline = simulatedOffline || !browserOnline;

  const handleSelectPreset = (preset: OcrSamplePreset) => {
    setStatusNotice(null);
    const scan = ocrEngine.extractFromPreset(preset.key);
    setActivePresetKey(scan.presetKey ?? preset.key);
    setActiveFileName(scan.fileName);
    setPreviewUrl(scan.previewUrl);
    setRawText(scan.rawText);
    setExtractedItems(scan.items);
    setStep("ready");
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setStatusNotice(null);

    const scan = await ocrEngine.extractFromFile(
      file,
      SAMPLE_OCR_PRESETS[0].key
    );
    setActivePresetKey(scan.presetKey ?? SAMPLE_OCR_PRESETS[0].key);
    setActiveFileName(scan.fileName);
    setPreviewUrl(scan.previewUrl);
    setRawText(scan.rawText);
    setExtractedItems(scan.items);
    setStep("ready");
    e.target.value = "";
  };

  const handleSaveOfflineQueue = async (autoFromOcr = false) => {
    await dataProvider.ocr.enqueueOffline(
      activeFileName,
      activePresetKey,
      previewUrl
    );
    const updatedQueue = await dataProvider.ocr.listQueue();
    setQueue(updatedQueue);
    setStep("empty");
    setActiveFileName("");
    setPreviewUrl(undefined);
    setStatusNotice(
      autoFromOcr
        ? "Koneksi offline: foto otomatis disimpan ke antrean lokal perangkat agar data aman."
        : "Foto laporan disimpan ke antrean offline lokal perangkat."
    );
  };

  const handleRunOcr = async () => {
    if (step !== "ready") return;
    if (isOffline) {
      await handleSaveOfflineQueue(true);
      return;
    }

    setIsProcessingOcr(true);
    setStatusNotice(null);
    try {
      const processed = await ocrEngine.runOcr({
        fileName: activeFileName,
        rawText,
        items: extractedItems,
        previewUrl,
        presetKey: activePresetKey,
      });
      setExtractedItems(processed.items);
      setRawText(processed.rawText);
      setStep("converted");
    } finally {
      setIsProcessingOcr(false);
    }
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

  const handleSaveDigitalReport = async () => {
    setIsSavingReport(true);
    try {
      const saved = await dataProvider.ocr.saveReport(
        extractedItems,
        activeFileName,
        previewUrl
      );
      const updatedReports = await dataProvider.ocr.listReports();
      setLastSavedReport(saved);
      setReports(updatedReports);
      setStep("saved");
      setStatusNotice(null);
    } finally {
      setIsSavingReport(false);
    }
  };

  const handleProcessQueue = async (recordId?: string) => {
    if (isOffline) {
      setStatusNotice(
        "Koneksi masih offline. Aktifkan mode WiFi normal untuk memproses antrean."
      );
      return;
    }
    const [remaining, updatedReports] = await Promise.all([
      dataProvider.ocr.processQueue(recordId),
      dataProvider.ocr.listReports(),
    ]);
    setQueue(remaining);
    setReports(updatedReports);
    setStatusNotice(
      recordId
        ? "Satu foto dari antrean offline dikonversi ke rekap digital."
        : "Seluruh foto di antrean offline diproses ke rekap digital."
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
        {/* Indikator 4 Tahap Rekap OCR */}
        <nav
          aria-label="Tahap pemindaian OCR"
          className="grid grid-cols-2 sm:grid-cols-4 gap-2 rounded-xl bg-ceashyr-cream border border-ceashyr-border p-2 shadow-ceashyr-card"
        >
          {OCR_STEP_ITEMS.map((item, idx) => {
            const currentIdx = OCR_STEP_ITEMS.findIndex((s) => s.key === step);
            const isCurrent = item.key === step;
            const isDone = idx < currentIdx;
            return (
              <div
                key={item.key}
                className={`h-9 px-3 rounded-lg flex items-center gap-2 text-xs font-medium border ${
                  isCurrent
                    ? "bg-ceashyr-peach border-ceashyr-orange/35 text-ceashyr-peach-ink"
                    : isDone
                      ? "bg-ceashyr-green-soft border-ceashyr-green/25 text-ceashyr-green"
                      : "bg-ceashyr-field/50 border-transparent text-ceashyr-muted"
                }`}
              >
                <span className="font-mono tabular-nums">{item.num}</span>
                <span className="truncate">{item.label}</span>
              </div>
            );
          })}
        </nav>

        {statusNotice && (
          <StatusBanner variant={isOffline ? "warning" : "success"}>
            {statusNotice}
          </StatusBanner>
        )}

        {step === "empty" && (
          <OcrUploadStep
            products={products}
            onPickCamera={() => cameraInputRef.current?.click()}
            onPickGallery={() => galleryInputRef.current?.click()}
            onSelectPreset={handleSelectPreset}
          />
        )}

        {step === "ready" && (
          <OcrReadyStep
            fileName={activeFileName}
            previewUrl={previewUrl}
            rawText={rawText}
            products={products}
            isProcessingOcr={isProcessingOcr}
            onPickCamera={() => cameraInputRef.current?.click()}
            onPickGallery={() => galleryInputRef.current?.click()}
            onRunOcr={handleRunOcr}
            onSaveOfflineQueue={() => handleSaveOfflineQueue(false)}
          />
        )}

        {step === "converted" && (
          <OcrReviewStep
            extractedItems={extractedItems}
            rawText={rawText}
            totalItems={totalExtractedItems}
            totalAmount={totalExtractedAmount}
            isSaving={isSavingReport}
            onAdjustQty={handleAdjustOcrQty}
            onSaveDigitalReport={handleSaveDigitalReport}
          />
        )}

        {step === "saved" && lastSavedReport && (
          <OcrSavedStep
            products={products}
            savedReport={lastSavedReport}
            onResetUpload={handleResetUpload}
          />
        )}

        <OcrOfflineQueueSection
          queue={queue}
          isOffline={isOffline}
          onProcessQueue={handleProcessQueue}
        />

        <OcrHistorySection reports={reports} />
      </div>
    </AppShell>
  );
}
