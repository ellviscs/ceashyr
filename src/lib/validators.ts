import type {
  DebtFormErrors,
  DebtFormInput,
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

export const MAX_PRODUCT_NAME_LENGTH = 100;
export const MAX_CONSIGNOR_NAME_LENGTH = 80;
export const MAX_PRODUCT_PRICE = 100_000_000;
export const MAX_PRODUCT_STOCK = 100_000;
export const MAX_INCOMING_QTY = 100_000;

/**
 * Mem-parsing input harga Rupiah bulat positif (`"2500"`, `"2.500"`, `"Rp 2.500"`).
 * Menolak angka negatif, desimal tidak valid, atau karakter non-angka / overflow.
 */
export function parsePositiveRupiahInput(raw: string): number {
  const cleaned = raw
    .trim()
    .replace(/^rp\s*/i, "")
    .replace(/\s+/g, "");
  if (!cleaned) return NaN;

  let parsed = NaN;
  if (/^\d{1,3}(\.\d{3})+$/.test(cleaned)) {
    parsed = Number(cleaned.replace(/\./g, ""));
  } else if (/^\d+$/.test(cleaned)) {
    parsed = Number(cleaned);
  }
  return Number.isSafeInteger(parsed) ? parsed : NaN;
}

/**
 * Mem-parsing bilangan bulat non-negatif (`>= 0`) untuk stok dan batas stok minimum.
 */
export function parseNonNegativeIntegerInput(raw: string): number {
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return NaN;
  const parsed = Number(trimmed);
  return Number.isSafeInteger(parsed) ? parsed : NaN;
}

/**
 * Memvalidasi input Form Tambah Produk sesuai aturan validasi US-01 & US-09:
 * - Nama produk wajib diisi (maksimal 100 karakter)
 * - Harga jual harus bilangan positif (> Rp 0, maksimal Rp 100.000.000)
 * - Stok awal minimal 1 unit (maksimal 100.000 unit)
 * - Batas stok minimum harus bilangan bulat tidak negatif (>= 0, maksimal 100.000 unit)
 */
export function validateProductForm(input: ProductFormInput): ProductFormErrors {
  const errors: ProductFormErrors = {};
  const trimmedName = input.name.trim();

  if (!trimmedName) {
    errors.name = "Nama produk wajib diisi.";
  } else if (trimmedName.length > MAX_PRODUCT_NAME_LENGTH) {
    errors.name = "Nama produk maksimal 100 karakter.";
  }

  const parsedPrice = parsePositiveRupiahInput(input.price);
  if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
    errors.price = "Harga jual harus lebih dari Rp 0.";
  } else if (parsedPrice > MAX_PRODUCT_PRICE) {
    errors.price = "Harga jual maksimal Rp 100.000.000.";
  }

  const parsedStock = parseNonNegativeIntegerInput(input.stock);
  if (!Number.isFinite(parsedStock) || parsedStock < 1) {
    errors.stock = "Stok awal minimal 1 unit.";
  } else if (parsedStock > MAX_PRODUCT_STOCK) {
    errors.stock = "Stok maksimal 100.000 unit.";
  }

  if (input.ownershipType !== "consignment") {
    const parsedMinStock = parseNonNegativeIntegerInput(input.minStock);
    if (!Number.isFinite(parsedMinStock) || parsedMinStock < 0) {
      errors.minStock = "Batas stok minimum harus berupa angka bulat (≥ 0).";
    } else if (parsedMinStock > MAX_PRODUCT_STOCK) {
      errors.minStock = "Batas stok minimum maksimal 100.000 unit.";
    }
  }

  if (input.ownershipType === "consignment") {
    const trimmedConsignor = input.consignorName?.trim() ?? "";
    if (!trimmedConsignor) {
      errors.consignorName = "Nama penitip wajib diisi untuk produk titipan.";
    } else if (trimmedConsignor.length > MAX_CONSIGNOR_NAME_LENGTH) {
      errors.consignorName = "Nama penitip maksimal 80 karakter.";
    }

    const parsedConsignorPrice = parsePositiveRupiahInput(
      input.consignorPrice ?? ""
    );
    if (!Number.isFinite(parsedConsignorPrice) || parsedConsignorPrice <= 0) {
      errors.consignorPrice =
        "Harga titipan (harga asli seller) harus lebih dari Rp 0.";
    } else if (parsedConsignorPrice > MAX_PRODUCT_PRICE) {
      errors.consignorPrice = "Harga titipan maksimal Rp 100.000.000.";
    }
  } else if (input.consignorPrice && input.consignorPrice.trim()) {
    const parsedConsignorPrice = parsePositiveRupiahInput(input.consignorPrice);
    if (!Number.isFinite(parsedConsignorPrice) || parsedConsignorPrice <= 0) {
      errors.consignorPrice = "Harga titipan harus lebih dari Rp 0.";
    } else if (parsedConsignorPrice > MAX_PRODUCT_PRICE) {
      errors.consignorPrice = "Harga titipan maksimal Rp 100.000.000.";
    }
  }

  if (
    errors.name ||
    errors.price ||
    errors.stock ||
    errors.minStock ||
    errors.consignorName ||
    errors.consignorPrice
  ) {
    errors.banner =
      "Validasi gagal: periksa kembali isian form — pastikan seluruh kolom wajib terisi valid.";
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
  } else if (noteQty > MAX_INCOMING_QTY) {
    errors.noteQty = "Jumlah di nota maksimal 100.000 unit.";
  }

  const receivedQty = parseNonNegativeIntegerInput(input.receivedQty);
  if (!Number.isFinite(receivedQty) || receivedQty < 0) {
    errors.receivedQty = "Jumlah diterima minimal 0 unit.";
  } else if (receivedQty > MAX_INCOMING_QTY) {
    errors.receivedQty = "Jumlah diterima maksimal 100.000 unit.";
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
  const trimmedName = input.name.trim();

  if (!trimmedName) {
    errors.name = "Nama produk tidak boleh kosong.";
  } else if (trimmedName.length > MAX_PRODUCT_NAME_LENGTH) {
    errors.name = "Nama produk maksimal 100 karakter.";
  }

  const parsedPrice = parsePositiveRupiahInput(input.price);
  if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
    errors.price = "Harga jual harus berupa angka positif (> Rp 0).";
  } else if (parsedPrice > MAX_PRODUCT_PRICE) {
    errors.price = "Harga jual maksimal Rp 100.000.000.";
  }

  if (input.ownershipType !== "consignment") {
    const parsedMinStock = parseNonNegativeIntegerInput(input.minStock);
    if (!Number.isFinite(parsedMinStock) || parsedMinStock < 0) {
      errors.minStock = "Batas stok minimum harus berupa angka bulat (≥ 0).";
    } else if (parsedMinStock > MAX_PRODUCT_STOCK) {
      errors.minStock = "Batas stok minimum maksimal 100.000 unit.";
    }
  }

  if (input.stock !== undefined) {
    const parsedStock = parseNonNegativeIntegerInput(input.stock);
    if (!Number.isFinite(parsedStock) || parsedStock < 0) {
      errors.stock = "Jumlah stok harus berupa angka bulat (≥ 0).";
    } else if (parsedStock > MAX_PRODUCT_STOCK) {
      errors.stock = "Stok maksimal 100.000 unit.";
    }
  }

  if (input.ownershipType === "consignment") {
    const trimmedConsignor = input.consignorName?.trim() ?? "";
    if (!trimmedConsignor) {
      errors.consignorName = "Nama penitip wajib diisi untuk produk titipan.";
    } else if (trimmedConsignor.length > MAX_CONSIGNOR_NAME_LENGTH) {
      errors.consignorName = "Nama penitip maksimal 80 karakter.";
    }

    const parsedConsignorPrice = parsePositiveRupiahInput(
      input.consignorPrice ?? ""
    );
    if (!Number.isFinite(parsedConsignorPrice) || parsedConsignorPrice <= 0) {
      errors.consignorPrice =
        "Harga titipan (harga asli seller) harus lebih dari Rp 0.";
    } else if (parsedConsignorPrice > MAX_PRODUCT_PRICE) {
      errors.consignorPrice = "Harga titipan maksimal Rp 100.000.000.";
    }
  } else if (input.consignorPrice && input.consignorPrice.trim()) {
    const parsedConsignorPrice = parsePositiveRupiahInput(input.consignorPrice);
    if (!Number.isFinite(parsedConsignorPrice) || parsedConsignorPrice <= 0) {
      errors.consignorPrice = "Harga titipan harus lebih dari Rp 0.";
    } else if (parsedConsignorPrice > MAX_PRODUCT_PRICE) {
      errors.consignorPrice = "Harga titipan maksimal Rp 100.000.000.";
    }
  }

  if (
    errors.name ||
    errors.price ||
    errors.stock ||
    errors.minStock ||
    errors.consignorName ||
    errors.consignorPrice
  ) {
    errors.banner =
      "Perubahan ditolak: pastikan seluruh kolom wajib produk terisi dengan benar.";
  }

  return errors;
}

/**
 * Memvalidasi input form pencatatan utang pelanggan (US-12).
 */
export function validateDebtForm(input: DebtFormInput): DebtFormErrors {
  const errors: DebtFormErrors = {};
  const trimmedCustomer = input.customerName.trim();

  if (!trimmedCustomer) {
    errors.customerName = "Nama pelanggan wajib diisi.";
  } else if (trimmedCustomer.length < 2) {
    errors.customerName = "Nama pelanggan minimal 2 karakter.";
  } else if (trimmedCustomer.length > 80) {
    errors.customerName = "Nama pelanggan maksimal 80 karakter.";
  }

  if (!input.productId.trim()) {
    errors.productId = "Pilih produk terlebih dahulu.";
  }

  const parsedQty = parseNonNegativeIntegerInput(input.qty);
  if (!Number.isFinite(parsedQty) || parsedQty <= 0) {
    errors.qty = "Jumlah barang harus lebih dari 0.";
  } else if (parsedQty > MAX_PRODUCT_STOCK) {
    errors.qty = "Jumlah barang maksimal 100.000 unit.";
  }

  if (errors.customerName || errors.productId || errors.qty) {
    errors.banner = "Periksa kembali data utang yang belum lengkap atau tidak valid.";
  }

  return errors;
}
