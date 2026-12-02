import type {
  IncomingGoodsFormErrors,
  IncomingGoodsFormInput,
  LoginValidationErrors,
  ProductFormErrors,
  ProductFormInput,
  ProductUpdateInput,
  UserAccount,
} from "@/types";
import { SEED_ACCOUNTS } from "@/constants/seed-data";

/**
 * Memvalidasi kekosongan input login (US-04).
 */
export function validateLoginInput(
  email: string,
  password: string
): LoginValidationErrors {
  const errors: LoginValidationErrors = {};
  if (!email.trim()) {
    errors.email = "Masukkan alamat email terlebih dahulu.";
  }
  if (!password.trim()) {
    errors.password = "Masukkan kata sandi terlebih dahulu.";
  }
  return errors;
}

/**
 * Memverifikasi kredensial email & kata sandi terhadap daftar akun yang tersedia.
 */
export function authenticateAccount(
  email: string,
  password: string,
  extraAccounts: UserAccount[] = []
): { account?: UserAccount; error?: string } {
  const normalizedEmail = email.trim().toLowerCase();
  const normalizedPass = password.trim();
  const allAccounts = [...SEED_ACCOUNTS, ...extraAccounts];

  const found = allAccounts.find(
    (acc) => acc.email.toLowerCase() === normalizedEmail
  );

  const isPasswordValid = Boolean(
    found && found.password && found.password === normalizedPass
  );

  if (!found || !isPasswordValid) {
    return {
      error: "Email atau kata sandi tidak sesuai. Periksa kembali akun Anda.",
    };
  }

  return { account: found };
}

/**
 * Mem-parsing input harga Rupiah bulat positif (`"2500"`, `"2.500"`, `"Rp 2.500"`).
 * Menolak angka negatif, desimal tidak valid, atau karakter non-angka.
 */
export function parsePositiveRupiahInput(raw: string): number {
  const cleaned = raw
    .trim()
    .replace(/^rp\s*/i, "")
    .replace(/\s+/g, "");
  if (!cleaned) return NaN;

  if (/^\d{1,3}(\.\d{3})+$/.test(cleaned)) {
    return Number(cleaned.replace(/\./g, ""));
  }
  if (/^\d+$/.test(cleaned)) {
    return Number(cleaned);
  }
  return NaN;
}

/**
 * Mem-parsing bilangan bulat non-negatif (`>= 0`) untuk stok dan batas stok minimum.
 */
export function parseNonNegativeIntegerInput(raw: string): number {
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return NaN;
  return Number(trimmed);
}

/**
 * Memvalidasi input Form Tambah Produk sesuai aturan validasi US-01 & US-09:
 * - Nama produk wajib diisi
 * - Harga jual harus bilangan positif (> Rp 0)
 * - Stok awal minimal 1 unit
 * - Batas stok minimum harus bilangan bulat tidak negatif (>= 0)
 */
export function validateProductForm(input: ProductFormInput): ProductFormErrors {
  const errors: ProductFormErrors = {};

  if (!input.name.trim()) {
    errors.name = "Nama produk wajib diisi.";
  }

  const parsedPrice = parsePositiveRupiahInput(input.price);
  if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
    errors.price = "Harga jual harus lebih dari Rp 0.";
  }

  const parsedStock = parseNonNegativeIntegerInput(input.stock);
  if (!Number.isFinite(parsedStock) || parsedStock < 1) {
    errors.stock = "Stok awal minimal 1 unit.";
  }

  const parsedMinStock = parseNonNegativeIntegerInput(input.minStock);
  if (!Number.isFinite(parsedMinStock) || parsedMinStock < 0) {
    errors.minStock = "Batas stok minimum harus berupa angka bulat (≥ 0).";
  }

  if (errors.name || errors.price || errors.stock || errors.minStock) {
    errors.banner =
      "Validasi gagal: periksa kembali isian form — pastikan nama, harga, stok, dan batas minimum valid.";
  }

  return errors;
}

/**
 * Memvalidasi input Modal Edit Produk sesuai aturan US-02 & US-09:
 * - Nama produk wajib diisi (tidak boleh kosong)
 * - Harga jual harus bilangan positif (> Rp 0)
 * - Batas stok minimum harus bilangan bulat tidak negatif (>= 0)
 * - Stok (jika diubah) harus bilangan bulat tidak negatif (>= 0)
 */
export function validateIncomingGoodsForm(
  input: IncomingGoodsFormInput
): IncomingGoodsFormErrors {
  const errors: IncomingGoodsFormErrors = {};

  if (!input.supplierName.trim()) {
    errors.supplierName = "Nama pemasok wajib diisi.";
  }
  if (!input.invoiceNumber.trim()) {
    errors.invoiceNumber = "Nomor nota wajib diisi.";
  }
  if (!input.receivedDate.trim()) {
    errors.receivedDate = "Tanggal penerimaan wajib diisi.";
  }
  if (!input.productId.trim()) {
    errors.productId = "Pilih produk yang diterima terlebih dahulu.";
  }

  const noteQty = parseNonNegativeIntegerInput(input.noteQty);
  if (!Number.isFinite(noteQty) || noteQty < 1) {
    errors.noteQty = "Jumlah di nota minimal 1 unit.";
  }

  const receivedQty = parseNonNegativeIntegerInput(input.receivedQty);
  if (!Number.isFinite(receivedQty) || receivedQty < 0) {
    errors.receivedQty = "Jumlah diterima minimal 0 unit.";
  }

  if (
    errors.supplierName ||
    errors.invoiceNumber ||
    errors.receivedDate ||
    errors.productId ||
    errors.noteQty ||
    errors.receivedQty
  ) {
    errors.banner = "Gagal menyimpan: periksa kolom bertanda merah.";
  }

  return errors;
}

export function validateProductEditForm(
  input: ProductUpdateInput
): ProductFormErrors {
  const errors: ProductFormErrors = {};

  if (!input.name.trim()) {
    errors.name = "Nama produk tidak boleh kosong.";
  }

  const parsedPrice = parsePositiveRupiahInput(input.price);
  if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
    errors.price = "Harga jual harus berupa angka positif (> Rp 0).";
  }

  const parsedMinStock = parseNonNegativeIntegerInput(input.minStock);
  if (!Number.isFinite(parsedMinStock) || parsedMinStock < 0) {
    errors.minStock = "Batas stok minimum harus berupa angka bulat (≥ 0).";
  }

  if (input.stock !== undefined) {
    const parsedStock = parseNonNegativeIntegerInput(input.stock);
    if (!Number.isFinite(parsedStock) || parsedStock < 0) {
      errors.stock = "Jumlah stok harus berupa angka bulat (≥ 0).";
    }
  }

  if (errors.name || errors.price || errors.stock || errors.minStock) {
    errors.banner =
      "Perubahan ditolak: pastikan nama produk tidak kosong serta harga, stok, dan stok minimum valid.";
  }

  return errors;
}
