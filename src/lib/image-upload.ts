export const MAX_PRODUCT_IMAGE_RAW_BYTES = 10 * 1024 * 1024;
const MAX_DIMENSION_PX = 640;
const MAX_DATA_URL_LENGTH = 450_000;

function loadImageElement(objectUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Gagal membaca berkas gambar."));
    img.src = objectUrl;
  });
}

/**
 * Mengompresi foto produk di sisi klien (maksimal 640px, format WebP/JPEG)
 * agar ringan disimpan di database SQLite / libSQL dan cepat disinkronkan.
 */
export async function processProductImageFile(
  file: File
): Promise<{ ok: true; dataUrl: string } | { ok: false; error: string }> {
  if (!file.type.startsWith("image/") || file.type === "image/svg+xml") {
    return {
      ok: false,
      error: "Format foto tidak didukung. Gunakan JPG, PNG, atau WebP.",
    };
  }

  if (file.size > MAX_PRODUCT_IMAGE_RAW_BYTES) {
    return {
      ok: false,
      error: "Ukuran file foto maksimal 10 MB sebelum dikompresi.",
    };
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageElement(objectUrl);
    const maxSide = Math.max(img.naturalWidth || 1, img.naturalHeight || 1);
    const scale = maxSide > MAX_DIMENSION_PX ? MAX_DIMENSION_PX / maxSide : 1;
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return { ok: false, error: "Browser tidak mendukung pemrosesan gambar." };
    }
    ctx.drawImage(img, 0, 0, width, height);

    let dataUrl = canvas.toDataURL("image/webp", 0.8);
    if (!dataUrl.startsWith("data:image/webp") || dataUrl.length > 420_000) {
      dataUrl = canvas.toDataURL("image/jpeg", 0.8);
    }
    if (dataUrl.length > MAX_DATA_URL_LENGTH) {
      dataUrl = canvas.toDataURL("image/jpeg", 0.65);
    }

    if (dataUrl.length > MAX_DATA_URL_LENGTH) {
      return {
        ok: false,
        error:
          "Ukuran foto masih terlalu besar setelah dikompresi. Gunakan foto yang lebih ringan.",
      };
    }

    return { ok: true, dataUrl };
  } catch {
    return {
      ok: false,
      error: "Berkas gambar tidak dapat dibaca. Pilih foto JPG, PNG, atau WebP lain.",
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
