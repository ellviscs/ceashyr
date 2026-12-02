/**
 * Memformat angka ke string mata uang Rupiah Indonesia.
 * Gunakan `withSpace = false` untuk kartu produk (`Rp4.000`),
 * dan `withSpace = true` untuk total ringkasan (`Rp 10.500`).
 */
export function formatRupiah(amount: number, withSpace = false): string {
  if (!Number.isFinite(amount)) {
    return withSpace ? "Rp 0" : "Rp0";
  }
  const absVal = Math.abs(Math.round(amount));
  const prefix = amount < 0 ? "-Rp" : "Rp";
  const formatted =
    absVal > 999_999_999_999
      ? new Intl.NumberFormat("id-ID", {
          notation: "compact",
          maximumFractionDigits: 1,
        }).format(absVal)
      : new Intl.NumberFormat("id-ID").format(absVal);
  return withSpace ? `${prefix} ${formatted}` : `${prefix}${formatted}`;
}

/**
 * Memformat jumlah stok untuk sudut kanan bawah kartu produk.
 */
export function formatStockLabel(stock: number): string {
  if (!Number.isFinite(stock) || stock < 0) {
    return "Stok 0";
  }
  const safeStock = Math.floor(stock);
  const formatted =
    safeStock > 999_999_999
      ? new Intl.NumberFormat("id-ID", {
          notation: "compact",
          maximumFractionDigits: 1,
        }).format(safeStock)
      : new Intl.NumberFormat("id-ID").format(safeStock);
  return `Stok ${formatted}`;
}

/**
 * Memformat timestamp ISO ke tanggal & jam ringkas bahasa Indonesia.
 */
export function formatDateTimeId(isoString: string): string {
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return isoString;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

/**
 * Memformat objek Date ke tanggal lengkap bahasa Indonesia (mis. "Selasa, 17 November 2026").
 */
export function formatDateLongId(date: Date): string {
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

/**
 * Memformat objek Date ke tanggal ringkas bahasa Indonesia (mis. "17 Nov 2026").
 */
export function formatDateShortId(date: Date): string {
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

/**
 * Memformat timestamp ISO ke jam:menit 24 jam (mis. "09:15").
 */
export function formatTimeId(isoString: string): string {
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return "--:--";
  const hours = String(d.getHours()).padStart(2, "0");
  const minutes = String(d.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
}

/**
 * Memformat persentase desimal Indonesia (mis. "63,4%").
 */
export function formatPercentId(value: number): string {
  if (!Number.isFinite(value)) return "0,0%";
  const rounded = Math.max(0, Math.round(value * 10) / 10);
  return `${rounded.toFixed(1).replace(".", ",")}%`;
}
