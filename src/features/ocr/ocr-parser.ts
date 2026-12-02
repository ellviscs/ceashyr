import type { OcrExtractedItem, Product } from "@/types";

export interface ParseOcrResult {
  items: OcrExtractedItem[];
  unmatchedCount: number;
  skippedLines: string[];
}

const NON_ITEM_KEYWORDS = [
  "rekap",
  "laporan",
  "catatan",
  "penjualan",
  "nota",
  "struk",
  "kantin",
  "kwu",
  "himatekpal",
  "tanggal",
  "tgl",
  "hari",
  "kasir",
  "admin",
  "pengelola",
  "terima kasih",
  "subtotal",
  "sub total",
  "total",
  "jumlah",
  "grand total",
  "tunai",
  "cash",
  "qris",
  "transfer",
  "bayar",
  "kembali",
  "kembalian",
  "diskon",
  "ppn",
  "pajak",
  "no nota",
  "tutup toko",
];

const SIZE_UNIT_REGEX =
  /\b(\d+(?:[.,]\d+)?)\s*(ml|l|liter|gr|gram|g|kg|oz|pcs?|bks|bungkus|botol|btl|cup|gelas|pack|pak|sachet|renteng|dus|kardus)\b/gi;

const UNIT_ONLY_REGEX = /\b(pcs?|buah|biji|unit|bks|bungkus|botol|btl|cup|gelas)\b/gi;

const PRODUCT_SIZE_PRESERVE_REGEX = /\b(\d+(?:[.,]\d+)?)\s*(ml|l|liter|gr|gram|g|kg|oz)\b/gi;

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function getBigrams(str: string): Map<string, number> {
  const map = new Map<string, number>();
  const compact = str.replace(/\s+/g, "");
  if (compact.length < 2) return map;
  for (let i = 0; i < compact.length - 1; i += 1) {
    const bg = compact.slice(i, i + 2);
    map.set(bg, (map.get(bg) ?? 0) + 1);
  }
  return map;
}

function diceSimilarity(a: string, b: string): number {
  if (!a || !b) return 0;
  if (a === b) return 1;
  const bgA = getBigrams(a);
  const bgB = getBigrams(b);
  if (bgA.size === 0 || bgB.size === 0) return 0;

  let intersection = 0;
  let totalA = 0;
  let totalB = 0;
  for (const count of bgA.values()) totalA += count;
  for (const count of bgB.values()) totalB += count;
  for (const [bg, countA] of bgA.entries()) {
    const countB = bgB.get(bg) ?? 0;
    intersection += Math.min(countA, countB);
  }
  return (2 * intersection) / (totalA + totalB);
}

function computeProductMatchScore(queryName: string, productName: string): number {
  const qNorm = normalizeText(queryName);
  const pNorm = normalizeText(productName);
  if (!qNorm || !pNorm || qNorm.length < 2) return 0;
  if (qNorm === pNorm) return 1;

  if (pNorm.includes(qNorm) && qNorm.length >= 4) {
    return 0.88;
  }
  if (qNorm.includes(pNorm) && pNorm.length >= 4) {
    return 0.9;
  }

  const qTokens = qNorm.split(" ").filter((t) => t.length >= 2);
  const pTokens = pNorm.split(" ").filter((t) => t.length >= 2);
  let tokenMatches = 0;
  for (const qt of qTokens) {
    if (pTokens.some((pt) => pt === qt || (qt.length >= 4 && pt.startsWith(qt)))) {
      tokenMatches += 1;
    }
  }
  const tokenScore =
    qTokens.length > 0 && pTokens.length > 0
      ? tokenMatches / Math.max(qTokens.length, pTokens.length)
      : 0;

  const dice = diceSimilarity(qNorm, pNorm);
  return Math.max(dice, tokenScore * 0.92, dice * 0.65 + tokenScore * 0.35);
}

function matchProductInCatalog(
  rawName: string,
  catalog: Product[]
): { product: Product; score: number } | null {
  let best: { product: Product; score: number } | null = null;
  for (const product of catalog) {
    const score = computeProductMatchScore(rawName, product.name);
    if (!best || score > best.score) {
      best = { product, score };
    }
  }
  if (best && best.score >= 0.55) {
    return best;
  }
  return null;
}

/**
 * Mem-parsing nilai Rupiah dari teks struk/catatan (`Rp 4.000`, `4.000`, `4k`, `2,5rb`, `4000`).
 */
export function parseIndonesianPriceToken(raw: string): number | null {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/^rp\.?\s*/i, "")
    .replace(/\s+/g, "");

  if (!cleaned) return null;

  const rbMatch = cleaned.match(/^(\d+(?:[.,]\d+)?)(rb|k)$/);
  if (rbMatch) {
    const num = Number(rbMatch[1].replace(",", "."));
    if (Number.isFinite(num) && num > 0 && num <= 100_000) {
      return Math.round(num * 1000);
    }
    return null;
  }

  if (/^\d{1,3}([.,]\d{3})+$/.test(cleaned)) {
    const num = Number(cleaned.replace(/[.,]/g, ""));
    return Number.isSafeInteger(num) && num >= 100 && num <= 100_000_000
      ? num
      : null;
  }

  if (/^\d{3,8}$/.test(cleaned)) {
    const num = Number(cleaned);
    return Number.isSafeInteger(num) && num >= 100 && num <= 100_000_000
      ? num
      : null;
  }

  return null;
}

function isNonItemLine(line: string): boolean {
  const norm = normalizeText(line);
  if (!norm) return true;
  const alphaCount = (norm.match(/[a-z]/g) ?? []).length;
  if (alphaCount < 2) return true;

  for (const kw of NON_ITEM_KEYWORDS) {
    const kwRegex = new RegExp(`(^|\\s)${kw}(\\s|$)`, "i");
    if (kwRegex.test(norm)) {
      return true;
    }
  }

  // Baris hanya tanggal seperti "02/12/2026" atau "2 Des 2026"
  if (/^\d{1,2}[/-]\d{1,2}[/-]\d{2,4}/.test(line.trim())) {
    return true;
  }

  return false;
}

function stripLeadingPrefix(line: string): string {
  return line
    .trim()
    .replace(/^[\-*•·]+\s*/, "")
    .replace(/^\d{1,2}[.)]\s+/, "")
    .trim();
}

function maskProductSizes(line: string): { masked: string; restore: (s: string) => string } {
  const placeholders: string[] = [];
  const masked = line.replace(PRODUCT_SIZE_PRESERVE_REGEX, (match) => {
    const idx = placeholders.length;
    placeholders.push(match);
    return `__SIZE_${idx}__`;
  });
  return {
    masked,
    restore: (s: string) =>
      s.replace(/__SIZE_(\d+)__/g, (_, i) => placeholders[Number(i)] ?? ""),
  };
}

interface ParsedLineCandidate {
  productName: string;
  qty: number | null;
  explicitPrice: number | null;
  explicitSubtotal: number | null;
}

function extractPricesFromSegment(text: string): {
  prices: number[];
  cleanedText: string;
} {
  const prices: number[] = [];
  const priceTokenRegex =
    /(?:rp\.?\s*)?\d{1,3}(?:[.,]\d{3})+|\brp\.?\s*\d{3,8}\b|\b\d+(?:[.,]\d+)?\s*(?:rb|k)\b|\b\d{4,7}\b/gi;

  const cleanedText = text.replace(priceTokenRegex, (match) => {
    const parsed = parseIndonesianPriceToken(match);
    if (parsed !== null) {
      prices.push(parsed);
      return " ";
    }
    return match;
  });

  return { prices, cleanedText: cleanedText.replace(/\s+/g, " ").trim() };
}

function parseSingleLineCandidate(rawLine: string): ParsedLineCandidate | null {
  const noPrefix = stripLeadingPrefix(rawLine);
  if (!noPrefix || isNonItemLine(noPrefix)) {
    return null;
  }

  const { masked, restore } = maskProductSizes(noPrefix);

  // Pisahkan bagian "= subtotal" jika ada di kanan
  let mainPart = masked;
  let explicitSubtotal: number | null = null;
  const eqIdx = masked.lastIndexOf("=");
  if (eqIdx > 0) {
    const rightSide = masked.slice(eqIdx + 1).trim();
    const rightPrices = extractPricesFromSegment(rightSide).prices;
    if (rightPrices.length > 0) {
      explicitSubtotal = rightPrices[rightPrices.length - 1];
      mainPart = masked.slice(0, eqIdx).trim();
    }
  }

  const { prices, cleanedText } = extractPricesFromSegment(mainPart);
  let explicitPrice: number | null = null;
  if (prices.length === 1) {
    explicitPrice = prices[0];
  } else if (prices.length >= 2) {
    explicitPrice = prices[0];
    if (explicitSubtotal === null) {
      explicitSubtotal = prices[prices.length - 1];
    }
  }

  let working = cleanedText.replace(/@/g, " ").replace(/\s+/g, " ").trim();
  let qty: number | null = null;

  // Pola 1: Qty di depan -> "4x Air Mineral", "4 pcs Air Mineral", "4 Air Mineral"
  const leadingQtyMatch = working.match(
    /^(\d{1,3})\s*(?:x|×|pcs?|buah|biji|unit|bks|bungkus|botol|btl|cup|gelas)?\s+(.+)$/i
  );
  if (leadingQtyMatch) {
    const q = Number(leadingQtyMatch[1]);
    if (q > 0 && q <= 500) {
      qty = q;
      working = leadingQtyMatch[2].trim();
    }
  }

  // Pola 2: Qty di belakang dengan x/× -> "Air Mineral x 4", "Air Mineral x4 pcs"
  if (qty === null) {
    const trailingXMatch = working.match(
      /^(.+?)\s*(?:x|×)\s*(\d{1,3})\s*(?:pcs?|buah|biji|unit|bks|bungkus|botol|btl|cup|gelas)?$/i
    );
    if (trailingXMatch) {
      const q = Number(trailingXMatch[2]);
      if (q > 0 && q <= 500) {
        qty = q;
        working = trailingXMatch[1].trim();
      }
    }
  }

  // Pola 3: Qty di belakang dengan pemisah :, -, (), atau spasi -> "Bang-Bang : 3 pcs", "Chocolatas - 5", "Oreo (4)"
  if (qty === null) {
    const trailingSepMatch = working.match(
      /^(.+?)(?:\s*[:\-–—]\s*|\s+\(|\s+)(\d{1,3})\)?\s*(?:pcs?|buah|biji|unit|bks|bungkus|botol|btl|cup|gelas)?$/i
    );
    if (trailingSepMatch) {
      const q = Number(trailingSepMatch[2]);
      if (q > 0 && q <= 500) {
        qty = q;
        working = trailingSepMatch[1].trim();
      }
    }
  }

  // Bersihkan sisa unit atau tanda baca di tepi
  working = working
    .replace(UNIT_ONLY_REGEX, " ")
    .replace(/^[\s:;\-–—,|/]+|[\s:;\-–—,|/()]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();

  const restoredName = restore(working)
    .replace(SIZE_UNIT_REGEX, (m) => m)
    .replace(/\s+/g, " ")
    .trim();

  const alphaLen = (restoredName.match(/[a-zA-Z]/g) ?? []).length;
  if (alphaLen < 2) {
    return null;
  }

  return {
    productName: restoredName,
    qty,
    explicitPrice,
    explicitSubtotal,
  };
}

/**
 * Mengurai teks mentah hasil OCR menjadi daftar baris penjualan terstruktur
 * tanpa mengarang item yang tidak ada pada catatan.
 */
export function parseOcrTextToItems(
  rawText: string,
  catalog: Product[]
): ParseOcrResult {
  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const items: OcrExtractedItem[] = [];
  const skippedLines: string[] = [];
  let unmatchedCount = 0;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const candidate = parseSingleLineCandidate(line);
    if (!candidate) {
      skippedLines.push(line);
      continue;
    }

    const match = matchProductInCatalog(candidate.productName, catalog);

    // Guardrail anti-halusinasi: baris tanpa qty & tanpa harga harus punya kecocokan katalog sangat kuat (>= 0.72)
    if (
      candidate.qty === null &&
      candidate.explicitPrice === null &&
      candidate.explicitSubtotal === null &&
      (!match || match.score < 0.72)
    ) {
      skippedLines.push(line);
      continue;
    }

    const qtySold = candidate.qty ?? 1;
    let unitPrice = 0;

    if (match) {
      if (
        candidate.explicitPrice !== null &&
        candidate.explicitPrice > 0 &&
        candidate.explicitPrice !== qtySold * match.product.price
      ) {
        unitPrice = candidate.explicitPrice;
      } else {
        unitPrice = match.product.price;
      }
    } else {
      unmatchedCount += 1;
      if (candidate.explicitPrice !== null) {
        unitPrice = candidate.explicitPrice;
      } else if (candidate.explicitSubtotal !== null && qtySold > 0) {
        unitPrice = Math.round(candidate.explicitSubtotal / qtySold);
      }
    }

    items.push({
      id: `ocr-item-${Date.now()}-${i + 1}-${Math.random().toString(36).slice(2, 6)}`,
      productName: match ? match.product.name : candidate.productName,
      matchedProductId: match ? match.product.id : undefined,
      qtySold,
      unitPrice,
      subtotal: qtySold * unitPrice,
      rawLine: line,
      matchConfidence: match ? Number(match.score.toFixed(2)) : undefined,
    });
  }

  return { items, unmatchedCount, skippedLines };
}
