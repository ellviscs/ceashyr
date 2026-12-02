import {
  prepareOcrImagesFromFile,
  preprocessImageDataUrlForOcr,
} from "@/features/ocr/image-preprocess";
import { parseOcrTextToItems } from "@/features/ocr/ocr-parser";
import type { OcrScanResult, Product } from "@/types";

export interface OcrProgressUpdate {
  status: string;
  progress: number;
}

/**
 * Kontrak engine ekstraksi OCR nyata untuk foto catatan penjualan kertas.
 */
export interface OcrEngine {
  extractFromFile(file: File): Promise<{
    ok: boolean;
    scan?: OcrScanResult;
    error?: string;
  }>;
  runOcr(
    scan: OcrScanResult,
    catalog: Product[],
    onProgress?: (update: OcrProgressUpdate) => void
  ): Promise<OcrScanResult>;
}

type TesseractWorkerInstance = {
  recognize: (image: string) => Promise<{
    data: {
      text: string;
      confidence: number;
    };
  }>;
};

let workerPromise: Promise<TesseractWorkerInstance> | null = null;
let activeProgressCallback: ((update: OcrProgressUpdate) => void) | undefined;

function translateTesseractStatus(status: string): string {
  switch (status) {
    case "loading tesseract core":
      return "Menyiapkan mesin pembaca teks...";
    case "initializing tesseract":
      return "Menginisialisasi pemindai...";
    case "loading language traineddata":
      return "Memuat kamus Bahasa Indonesia & Inggris...";
    case "initializing api":
      return "Menyiapkan pengenalan karakter...";
    case "recognizing text":
      return "Membaca teks pada foto catatan...";
    default:
      return "Memproses gambar catatan...";
  }
}

async function getTesseractWorker(): Promise<TesseractWorkerInstance> {
  if (!workerPromise) {
    workerPromise = (async () => {
      const { createWorker } = await import("tesseract.js");
      const worker = await createWorker(["ind", "eng"], undefined, {
        logger: (msg: { status?: string; progress?: number }) => {
          if (activeProgressCallback && msg.status) {
            activeProgressCallback({
              status: translateTesseractStatus(msg.status),
              progress: Math.round((msg.progress ?? 0) * 100),
            });
          }
        },
      });
      return worker as unknown as TesseractWorkerInstance;
    })().catch((err) => {
      workerPromise = null;
      throw err;
    });
  }
  return workerPromise;
}

async function tryServerVisionScan(
  imageDataUrl: string
): Promise<Partial<OcrScanResult> | null> {
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return null;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 14000);

  try {
    const res = await fetch("/api/ocr/scan", {
      method: "POST",
      credentials: "same-origin",
      cache: "no-store",
      signal: controller.signal,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ imageDataUrl }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      available?: boolean;
      rawText?: string;
      items?: OcrScanResult["items"];
      warning?: string;
      confidence?: number;
      engine?: OcrScanResult["engine"];
    };
    if (!data.available) return null;
    return {
      rawText: data.rawText ?? "",
      items: data.items ?? [],
      warning: data.warning,
      confidence: data.confidence,
      engine: data.engine ?? "gemini",
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Mengurai ulang teks mentah OCR terhadap katalog produk aktif saat pengguna
 * mengoreksi teks hasil pembacaan.
 */
export function reparseOcrText(rawText: string, catalog: Product[]) {
  return parseOcrTextToItems(rawText, catalog);
}

/**
 * Implementasi OCR nyata:
 * 1. Tidak pernah menyisipkan data palsu atau preset saat file diunggah.
 * 2. Menggunakan Vision AI server bila dikonfigurasi, atau Tesseract.js (`ind+eng`) + pra-pemrosesan kontras di browser.
 * 3. Mengembalikan daftar kosong dengan peringatan jujur bila gambar tidak terbaca atau bukan catatan penjualan.
 */
export const realOcrEngine: OcrEngine = {
  async extractFromFile(file: File) {
    const prepared = await prepareOcrImagesFromFile(file);
    if (!prepared.ok) {
      return { ok: false, error: prepared.error };
    }

    return {
      ok: true,
      scan: {
        fileName: file.name,
        rawText: "",
        items: [],
        previewUrl: prepared.previewUrl,
        source: "upload",
      },
    };
  },

  async runOcr(
    scan: OcrScanResult,
    catalog: Product[],
    onProgress?: (update: OcrProgressUpdate) => void
  ): Promise<OcrScanResult> {
    if (!scan.previewUrl) {
      return {
        ...scan,
        rawText: "",
        items: [],
        engine: "manual",
        warning:
          "Foto tidak ditemukan untuk dipindai. Unggah foto ulang atau tambah item secara manual.",
      };
    }

    onProgress?.({ status: "Memeriksa kualitas foto...", progress: 8 });

    const serverVision = await tryServerVisionScan(scan.previewUrl);
    if (serverVision) {
      onProgress?.({ status: "Pembacaan selesai", progress: 100 });
      return {
        ...scan,
        ...serverVision,
        items: serverVision.items ?? [],
        rawText: serverVision.rawText ?? "",
      };
    }

    try {
      onProgress?.({
        status: "Mengoptimalkan kontras foto untuk pembacaan teks...",
        progress: 15,
      });
      const ocrImageDataUrl = await preprocessImageDataUrlForOcr(scan.previewUrl);

      activeProgressCallback = onProgress;
      const worker = await getTesseractWorker();
      const { data } = await worker.recognize(ocrImageDataUrl);
      activeProgressCallback = undefined;

      const rawText = (data.text || "").trim();
      const confidence = Math.max(0, Math.min(100, Math.round(data.confidence ?? 0)));

      if (rawText.length < 2 || confidence < 18) {
        return {
          ...scan,
          rawText,
          items: [],
          confidence,
          engine: "tesseract",
          warning:
            "Teks pada foto tidak terbaca jelas atau gambar bukan catatan penjualan. Pastikan foto terang, fokus, dan tulisan terlihat jelas — atau tambah item secara manual di sebelah kanan.",
        };
      }

      const parsed = parseOcrTextToItems(rawText, catalog);
      if (parsed.items.length === 0) {
        return {
          ...scan,
          rawText,
          items: [],
          confidence,
          engine: "tesseract",
          warning:
            "Teks terbaca, tetapi belum ditemukan baris item penjualan (nama produk dan jumlah). Perbaiki teks terbaca di bawah lalu klik 'Proses ulang dari teks', atau tambah item secara manual.",
        };
      }

      const warning =
        parsed.unmatchedCount > 0
          ? `${parsed.unmatchedCount} item belum cocok otomatis dengan katalog produk. Silakan pilih produk yang sesuai di panel kanan.`
          : undefined;

      return {
        ...scan,
        rawText,
        items: parsed.items,
        confidence,
        engine: "tesseract",
        warning,
      };
    } catch {
      activeProgressCallback = undefined;
      return {
        ...scan,
        rawText: scan.rawText || "",
        items: [],
        engine: "manual",
        warning:
          "Mesin OCR sedang tidak dapat memuat kamus (mungkin offline saat pertama kali dipakai). Anda tetap dapat mengetik item catatan secara manual di panel kanan.",
      };
    }
  },
};

export const ocrEngine: OcrEngine = realOcrEngine;
