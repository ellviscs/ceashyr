export const MAX_OCR_IMAGE_RAW_BYTES = 15 * 1024 * 1024;
const MAX_PREVIEW_SIDE_PX = 1200;
const MAX_PREVIEW_DATA_URL_LENGTH = 420_000;
const MIN_OCR_LONG_SIDE_PX = 1000;
const MAX_OCR_LONG_SIDE_PX = 1800;

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Gagal membaca berkas gambar."));
    img.src = src;
  });
}

function renderCompressedPreview(img: HTMLImageElement): string {
  const naturalW = img.naturalWidth || 1;
  const naturalH = img.naturalHeight || 1;
  const maxSide = Math.max(naturalW, naturalH);
  const scale = maxSide > MAX_PREVIEW_SIDE_PX ? MAX_PREVIEW_SIDE_PX / maxSide : 1;
  const width = Math.max(1, Math.round(naturalW * scale));
  const height = Math.max(1, Math.round(naturalH * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Browser tidak mendukung pemrosesan gambar.");
  }
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  let dataUrl = canvas.toDataURL("image/webp", 0.85);
  if (!dataUrl.startsWith("data:image/webp") || dataUrl.length > MAX_PREVIEW_DATA_URL_LENGTH) {
    dataUrl = canvas.toDataURL("image/jpeg", 0.84);
  }
  if (dataUrl.length > MAX_PREVIEW_DATA_URL_LENGTH) {
    dataUrl = canvas.toDataURL("image/jpeg", 0.68);
  }
  return dataUrl;
}

function renderOcrEnhancedPng(img: HTMLImageElement): string {
  const naturalW = img.naturalWidth || 1;
  const naturalH = img.naturalHeight || 1;
  const maxSide = Math.max(naturalW, naturalH);

  let scale = 1;
  if (maxSide < MIN_OCR_LONG_SIDE_PX) {
    scale = Math.min(2, MIN_OCR_LONG_SIDE_PX / maxSide);
  } else if (maxSide > MAX_OCR_LONG_SIDE_PX) {
    scale = MAX_OCR_LONG_SIDE_PX / maxSide;
  }

  const width = Math.max(1, Math.round(naturalW * scale));
  const height = Math.max(1, Math.round(naturalH * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Browser tidak mendukung pemrosesan gambar.");
  }

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;
  const pixelCount = width * height;
  const histogram = new Uint32Array(256);

  for (let i = 0; i < data.length; i += 4) {
    const lum = Math.round(
      0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]
    );
    histogram[lum] += 1;
  }

  // Ambil persentil 2% dan 98% untuk contrast stretching yang aman terhadap bayangan
  const lowTarget = Math.floor(pixelCount * 0.02);
  const highTarget = Math.floor(pixelCount * 0.98);
  let cumulative = 0;
  let low = 0;
  let high = 255;

  for (let v = 0; v < 256; v += 1) {
    cumulative += histogram[v];
    if (cumulative >= lowTarget) {
      low = v;
      break;
    }
  }

  cumulative = 0;
  for (let v = 0; v < 256; v += 1) {
    cumulative += histogram[v];
    if (cumulative >= highTarget) {
      high = v;
      break;
    }
  }

  const range = Math.max(16, high - low);
  const lut = new Uint8ClampedArray(256);
  for (let v = 0; v < 256; v += 1) {
    const normalized = Math.min(1, Math.max(0, (v - low) / range));
    const gammaAdjusted = Math.pow(normalized, 0.9);
    lut[v] = Math.round(gammaAdjusted * 255);
  }

  for (let i = 0; i < data.length; i += 4) {
    const lum = Math.round(
      0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]
    );
    const enhanced = lut[lum];
    data[i] = enhanced;
    data[i + 1] = enhanced;
    data[i + 2] = enhanced;
    data[i + 3] = 255;
  }

  ctx.putImageData(imageData, 0, 0);
  return canvas.toDataURL("image/png");
}

/**
 * Memvalidasi file foto catatan kertas lalu menyiapkan data URL pratinjau berwarna.
 */
export async function prepareOcrImagesFromFile(
  file: File
): Promise<
  | { ok: true; previewUrl: string; width: number; height: number }
  | { ok: false; error: string }
> {
  if (!file.type.startsWith("image/") || file.type === "image/svg+xml") {
    return {
      ok: false,
      error: "Format foto tidak didukung. Gunakan JPG, PNG, atau WebP.",
    };
  }

  if (file.size > MAX_OCR_IMAGE_RAW_BYTES) {
    return {
      ok: false,
      error: "Ukuran file foto maksimal 15 MB.",
    };
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageElement(objectUrl);
    const previewUrl = renderCompressedPreview(img);
    return {
      ok: true,
      previewUrl,
      width: img.naturalWidth || 0,
      height: img.naturalHeight || 0,
    };
  } catch {
    return {
      ok: false,
      error: "Berkas foto tidak dapat dibaca. Pilih foto JPG, PNG, atau WebP lain.",
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Mengoptimalkan gambar pratinjau menjadi PNG kontras tinggi untuk pembacaan Tesseract.js.
 */
export async function preprocessImageDataUrlForOcr(
  dataUrl: string
): Promise<string> {
  if (typeof document === "undefined") {
    return dataUrl;
  }
  const img = await loadImageElement(dataUrl);
  return renderOcrEnhancedPng(img);
}
