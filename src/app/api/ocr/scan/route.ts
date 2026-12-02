import { requireSession } from "@/server/auth/session";
import { noStoreJson, unauthorizedJson } from "@/server/http";
import { listProductsDb } from "@/server/repositories/products";
import type { OcrExtractedItem } from "@/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DATA_URL_IMAGE_REGEX =
  /^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/i;

interface GeminiVisionPayload {
  rawText?: unknown;
  warning?: unknown;
  items?: unknown;
}

/**
 * Endpoint opsional untuk pembacaan foto catatan kertas menggunakan Gemini Vision
 * apabila `GEMINI_API_KEY` diset di environment server.
 * Jika tidak tersedia atau gagal, mengembalikan `{ available: false }` agar klien
 * otomatis menggunakan OCR lokal (`tesseract.js`).
 */
export async function POST(request: Request) {
  const session = await requireSession();
  if (!session) return unauthorizedJson();

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return noStoreJson({ available: false }, { status: 200 });
  }

  let body: { imageDataUrl?: unknown };
  try {
    body = (await request.json()) as { imageDataUrl?: unknown };
  } catch {
    return noStoreJson({ error: "Payload gambar tidak valid." }, { status: 400 });
  }

  if (typeof body.imageDataUrl !== "string") {
    return noStoreJson({ error: "Gambar wajib disertakan." }, { status: 400 });
  }

  const match = body.imageDataUrl.trim().match(DATA_URL_IMAGE_REGEX);
  if (!match) {
    return noStoreJson(
      { error: "Format gambar harus JPG, PNG, atau WebP." },
      { status: 400 }
    );
  }

  const mimeType = match[1].toLowerCase() === "image/jpg" ? "image/jpeg" : match[1].toLowerCase();
  const base64Data = match[2];

  const catalog = await listProductsDb();
  const catalogContext = catalog.map((p) => ({
    id: p.id,
    name: p.name,
    price: p.price,
  }));

  const systemInstruction = [
    "Anda adalah mesin pembaca catatan penjualan kantin dari foto kertas/struk.",
    "ATURAN KETAT ANTI-HALUSINASI:",
    "1. Hanya ekstrak item yang BENAR-BENAR tertulis dan terbaca di gambar.",
    "2. Jika gambar buram, kosong, bukan catatan penjualan, atau tidak ada item yang terbaca, kembalikan items = [] dan isi warning dalam Bahasa Indonesia yang jelas.",
    "3. JANGAN pernah mengarang item atau menyalin contoh dari katalog jika tidak tertulis di foto.",
    "4. Cocokkan matchedProductId ke daftar katalog yang diberikan HANYA jika nama produk di foto benar-benar merujuk ke produk tersebut.",
    "5. Kembalikan JSON dengan struktur: { rawText: string, warning: string | null, items: Array<{ productName: string, matchedProductId: string | null, qtySold: number, unitPrice: number, rawLine: string }> }.",
  ].join("\n");

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 14000);

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        signal: controller.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemInstruction }] },
          contents: [
            {
              role: "user",
              parts: [
                {
                  text: `Katalog produk kantin saat ini:\n${JSON.stringify(catalogContext)}\n\nBaca foto catatan berikut secara akurat tanpa mengarang.`,
                },
                {
                  inlineData: {
                    mimeType,
                    data: base64Data,
                  },
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0,
            responseMimeType: "application/json",
          },
        }),
      }
    );

    if (!response.ok) {
      return noStoreJson({ available: false }, { status: 200 });
    }

    const json = (await response.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };
    const textPart = json.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!textPart) {
      return noStoreJson({ available: false }, { status: 200 });
    }

    const parsed = JSON.parse(textPart) as GeminiVisionPayload;
    const rawText = typeof parsed.rawText === "string" ? parsed.rawText.trim() : "";
    const warning =
      typeof parsed.warning === "string" && parsed.warning.trim()
        ? parsed.warning.trim()
        : undefined;

    const catalogMap = new Map(catalog.map((p) => [p.id, p]));
    const rawItems = Array.isArray(parsed.items) ? parsed.items : [];
    const items: OcrExtractedItem[] = [];

    for (let i = 0; i < rawItems.length; i += 1) {
      const entry = rawItems[i] as Record<string, unknown>;
      const rawName =
        typeof entry.productName === "string" ? entry.productName.trim() : "";
      if (!rawName) continue;

      const qty = Math.max(1, Math.min(500, Math.round(Number(entry.qtySold) || 0)));
      const matchedId =
        typeof entry.matchedProductId === "string" && catalogMap.has(entry.matchedProductId)
          ? entry.matchedProductId
          : undefined;
      const matchedProduct = matchedId ? catalogMap.get(matchedId) : undefined;
      const parsedPrice = Math.max(0, Math.round(Number(entry.unitPrice) || 0));
      const unitPrice =
        parsedPrice > 0 ? parsedPrice : matchedProduct ? matchedProduct.price : 0;

      items.push({
        id: `ocr-ai-${Date.now()}-${i + 1}`,
        productName: matchedProduct ? matchedProduct.name : rawName,
        matchedProductId: matchedProduct?.id,
        qtySold: qty,
        unitPrice,
        subtotal: qty * unitPrice,
        rawLine: typeof entry.rawLine === "string" ? entry.rawLine : undefined,
        matchConfidence: matchedProduct ? 0.95 : undefined,
      });
    }

    return noStoreJson(
      {
        available: true,
        rawText,
        items,
        warning,
        confidence: items.length > 0 ? 92 : 0,
        engine: "gemini",
      },
      { status: 200 }
    );
  } catch {
    return noStoreJson({ available: false }, { status: 200 });
  } finally {
    clearTimeout(timeoutId);
  }
}
