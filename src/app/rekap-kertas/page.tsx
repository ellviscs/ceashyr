"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { StatusBanner } from "@/components/ui/StatusBanner";
import { OcrHistorySection } from "@/features/ocr/components/OcrHistorySection";
import { OcrOfflineQueueSection } from "@/features/ocr/components/OcrOfflineQueueSection";
import { OcrReadyStep } from "@/features/ocr/components/OcrReadyStep";
import { OcrReviewStep } from "@/features/ocr/components/OcrReviewStep";
import { OcrSavedStep } from "@/features/ocr/components/OcrSavedStep";
import { OcrUploadStep } from "@/features/ocr/components/OcrUploadStep";
import {
  ocrEngine,
  type OcrProgressUpdate,
  reparseOcrText,
} from "@/features/ocr/ocr-engine";
import { useLiveSync } from "@/hooks/useLiveSync";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { useSession } from "@/hooks/useSession";
import { dataProvider } from "@/services";
import type {
  OcrExtractedItem,
  OcrReportRecord,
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

  const [products, setProducts] = useState<Product[]>([]);
  const [step, setStep] = useState<OcrStep>("empty");
  const [activeFileName, setActiveFileName] = useState("");
  const [previewUrl, setPreviewUrl] = useState<string | undefined>(undefined);
  const [activeQueueRecordId, setActiveQueueRecordId] = useState<string | null>(
    null
  );
  const [rawText, setRawText] = useState("");
  const [scanWarning, setScanWarning] = useState<string | undefined>(undefined);
  const [scanConfidence, setScanConfidence] = useState<number | undefined>(
    undefined
  );
  const [extractedItems, setExtractedItems] = useState<OcrExtractedItem[]>([]);
  const [isProcessingOcr, setIsProcessingOcr] = useState(false);
  const [ocrProgress, setOcrProgress] = useState<OcrProgressUpdate | null>(null);
  const [isSavingReport, setIsSavingReport] = useState(false);

  const [queue, setQueue] = useState<OcrReportRecord[]>([]);
  const [reports, setReports] = useState<OcrReportRecord[]>([]);
  const [lastSavedReport, setLastSavedReport] =
    useState<OcrReportRecord | null>(null);
  const [statusNotice, setStatusNotice] = useState<{
    variant: "success" | "warning" | "error";
    text: string;
  } | null>(null);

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

  const isOffline = !browserOnline;

  const handleSelectedFile = async (file: File) => {
    setStatusNotice(null);
    setScanWarning(undefined);
    setScanConfidence(undefined);
    setActiveQueueRecordId(null);

    const extracted = await ocrEngine.extractFromFile(file);
    if (!extracted.ok || !extracted.scan) {
      setStatusNotice({
        variant: "error",
        text: extracted.error || "Foto tidak dapat diproses.",
      });
      return;
    }

    setActiveFileName(extracted.scan.fileName);
    setPreviewUrl(extracted.scan.previewUrl);
    setRawText("");
    setExtractedItems([]);
    setStep("ready");
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await handleSelectedFile(file);
    e.target.value = "";
  };

  const handleSaveOfflineQueue = async (autoFromOcr = false) => {
    await dataProvider.ocr.enqueueOffline(
      activeFileName,
      undefined,
      previewUrl
    );
    const updatedQueue = await dataProvider.ocr.listQueue();
    setQueue(updatedQueue);
    setStep("empty");
    setActiveFileName("");
    setPreviewUrl(undefined);
    setActiveQueueRecordId(null);
    setStatusNotice({
      variant: "warning",
      text: autoFromOcr
        ? "Foto disimpan sementara ke antrean menunggu koneksi."
        : "Foto laporan disimpan ke antrean untuk dipindai nanti.",
    });
  };

  const handleRunOcr = async () => {
    if (step !== "ready") return;
    setIsProcessingOcr(true);
    setStatusNotice(null);
    setScanWarning(undefined);
    setOcrProgress({ status: "Memulai pemindaian foto...", progress: 5 });

    try {
      const processed = await ocrEngine.runOcr(
        {
          fileName: activeFileName,
          rawText: "",
          items: [],
          previewUrl,
          source: activeQueueRecordId ? "queue" : "upload",
        },
        products,
        setOcrProgress
      );
      setExtractedItems(processed.items);
      setRawText(processed.rawText);
      setScanWarning(processed.warning);
      setScanConfidence(processed.confidence);
      setStep("converted");
    } finally {
      setIsProcessingOcr(false);
      setOcrProgress(null);
    }
  };

  const handleReparseFromRawText = () => {
    const parsed = reparseOcrText(rawText, products);
    setExtractedItems(parsed.items);
    if (parsed.items.length === 0) {
      setScanWarning(
        "Belum ada baris item yang dapat dikenali dari teks. Contoh format: Air Mineral 600 ml x 4"
      );
    } else if (parsed.unmatchedCount > 0) {
      setScanWarning(
        `${parsed.unmatchedCount} item belum cocok otomatis dengan katalog produk. Pilih produk yang sesuai di panel kanan.`
      );
    } else {
      setScanWarning(undefined);
    }
  };

  const handleAdjustOcrQty = (itemId: string, delta: number) => {
    setExtractedItems((prev) =>
      prev.map((item) => {
        if (item.id !== itemId) return item;
        const nextQty = Math.max(0, Math.min(500, item.qtySold + delta));
        return {
          ...item,
          qtySold: nextQty,
          subtotal: nextQty * item.unitPrice,
        };
      })
    );
  };

  const handleSetQty = (itemId: string, nextQty: number) => {
    setExtractedItems((prev) =>
      prev.map((item) =>
        item.id === itemId
          ? { ...item, qtySold: nextQty, subtotal: nextQty * item.unitPrice }
          : item
      )
    );
  };

  const handleSetPrice = (itemId: string, nextPrice: number) => {
    setExtractedItems((prev) =>
      prev.map((item) =>
        item.id === itemId
          ? {
              ...item,
              unitPrice: nextPrice,
              subtotal: item.qtySold * nextPrice,
            }
          : item
      )
    );
  };

  const handleSelectCatalogProduct = (itemId: string, productId: string) => {
    const catalogProduct = products.find((p) => p.id === productId);
    setExtractedItems((prev) =>
      prev.map((item) => {
        if (item.id !== itemId) return item;
        if (!catalogProduct) {
          return {
            ...item,
            matchedProductId: undefined,
            matchConfidence: undefined,
          };
        }
        return {
          ...item,
          matchedProductId: catalogProduct.id,
          productName: catalogProduct.name,
          unitPrice: catalogProduct.price,
          subtotal: item.qtySold * catalogProduct.price,
          matchConfidence: 1,
        };
      })
    );
  };

  const handleUpdateManualName = (itemId: string, name: string) => {
    setExtractedItems((prev) =>
      prev.map((item) =>
        item.id === itemId ? { ...item, productName: name } : item
      )
    );
  };

  const handleRemoveItem = (itemId: string) => {
    setExtractedItems((prev) => prev.filter((item) => item.id !== itemId));
  };

  const handleAddManualItem = () => {
    const defaultProduct = products[0];
    const unitPrice = defaultProduct?.price ?? 0;
    const newItem: OcrExtractedItem = {
      id: `ocr-manual-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      productName: defaultProduct?.name ?? "Item baru",
      matchedProductId: defaultProduct?.id,
      qtySold: 1,
      unitPrice,
      subtotal: unitPrice,
      matchConfidence: defaultProduct ? 1 : undefined,
    };
    setExtractedItems((prev) => [...prev, newItem]);
  };

  const handleSaveDigitalReport = async () => {
    const validItems = extractedItems.filter(
      (item) => item.qtySold > 0 && item.productName.trim().length > 0
    );
    if (validItems.length === 0) {
      setStatusNotice({
        variant: "error",
        text: "Tambahkan minimal 1 item dengan jumlah lebih dari 0 sebelum menyimpan.",
      });
      return;
    }

    setIsSavingReport(true);
    try {
      const saved = await dataProvider.ocr.saveReport(
        validItems,
        activeFileName || "rekap-kertas.jpg",
        previewUrl
      );

      if (activeQueueRecordId && dataProvider.ocr.removeQueueItem) {
        await dataProvider.ocr.removeQueueItem(activeQueueRecordId);
        const updatedQueue = await dataProvider.ocr.listQueue();
        setQueue(updatedQueue);
      }

      const updatedReports = await dataProvider.ocr.listReports();
      setLastSavedReport(saved);
      setReports(updatedReports);
      setActiveQueueRecordId(null);
      setStep("saved");
      setStatusNotice(null);
    } finally {
      setIsSavingReport(false);
    }
  };

  const handleProcessQueue = async (recordId?: string) => {
    const target =
      (recordId ? queue.find((item) => item.id === recordId) : queue[0]) ??
      null;
    if (!target) return;

    setStatusNotice(null);
    setActiveQueueRecordId(target.id);
    setActiveFileName(target.fileName);
    setPreviewUrl(target.imagePreviewUrl);
    setRawText("");
    setExtractedItems([]);
    setScanWarning(undefined);
    setScanConfidence(undefined);
    setStep("ready");

    if (target.imagePreviewUrl) {
      setIsProcessingOcr(true);
      setOcrProgress({ status: "Memindai foto dari antrean...", progress: 10 });
      try {
        const processed = await ocrEngine.runOcr(
          {
            fileName: target.fileName,
            rawText: "",
            items: [],
            previewUrl: target.imagePreviewUrl,
            source: "queue",
          },
          products,
          setOcrProgress
        );
        setExtractedItems(processed.items);
        setRawText(processed.rawText);
        setScanWarning(processed.warning);
        setScanConfidence(processed.confidence);
        setStep("converted");
      } finally {
        setIsProcessingOcr(false);
        setOcrProgress(null);
      }
    }
  };

  const handleResetUpload = () => {
    setStep("empty");
    setActiveFileName("");
    setPreviewUrl(undefined);
    setActiveQueueRecordId(null);
    setRawText("");
    setExtractedItems([]);
    setScanWarning(undefined);
    setScanConfidence(undefined);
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
          <StatusBanner
            variant={statusNotice.variant}
            onDismiss={() => setStatusNotice(null)}
          >
            {statusNotice.text}
          </StatusBanner>
        )}

        {step === "empty" && (
          <OcrUploadStep
            products={products}
            onPickCamera={() => cameraInputRef.current?.click()}
            onPickGallery={() => galleryInputRef.current?.click()}
            onFileDrop={handleSelectedFile}
          />
        )}

        {step === "ready" && (
          <OcrReadyStep
            fileName={activeFileName}
            previewUrl={previewUrl}
            products={products}
            isProcessingOcr={isProcessingOcr}
            ocrProgress={ocrProgress}
            onPickCamera={() => cameraInputRef.current?.click()}
            onPickGallery={() => galleryInputRef.current?.click()}
            onRunOcr={handleRunOcr}
            onSaveOfflineQueue={() => handleSaveOfflineQueue(false)}
          />
        )}

        {step === "converted" && (
          <OcrReviewStep
            fileName={activeFileName}
            previewUrl={previewUrl}
            products={products}
            extractedItems={extractedItems}
            rawText={rawText}
            warning={scanWarning}
            confidence={scanConfidence}
            totalItems={totalExtractedItems}
            totalAmount={totalExtractedAmount}
            isSaving={isSavingReport}
            onRawTextChange={setRawText}
            onReparseFromRawText={handleReparseFromRawText}
            onChangePhoto={handleResetUpload}
            onAdjustQty={handleAdjustOcrQty}
            onSetQty={handleSetQty}
            onSetPrice={handleSetPrice}
            onSelectCatalogProduct={handleSelectCatalogProduct}
            onUpdateManualName={handleUpdateManualName}
            onRemoveItem={handleRemoveItem}
            onAddManualItem={handleAddManualItem}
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
