/**
 * Status pelunasan transaksi utang pelanggan (US-12 & US-13).
 */
export type DebtStatus = "unpaid" | "paid";

/**
 * Catatan transaksi utang pelanggan tersimpan di basis data.
 */
export interface CustomerDebtRecord {
  id: string;
  code: string;
  customerName: string;
  productId: string;
  productName: string;
  unitPrice: number;
  qty: number;
  totalAmount: number;
  status: DebtStatus;
  note: string;
  recordedBy: string;
  createdAt: string;
  paidAt?: string;
}

/**
 * Input form pencatatan utang pelanggan (US-12).
 */
export interface DebtFormInput {
  customerName: string;
  productId: string;
  qty: string;
  note: string;
}

/**
 * Error validasi per field pada form pencatatan utang.
 */
export interface DebtFormErrors {
  customerName?: string;
  productId?: string;
  qty?: string;
  banner?: string;
}

/**
 * Hasil operasi pembuatan transaksi utang pelanggan.
 */
export type CreateDebtResult =
  | {
      ok: true;
      debt: CustomerDebtRecord;
      debts: CustomerDebtRecord[];
      products: import("./product").Product[];
    }
  | { ok: false; errors: DebtFormErrors };

/**
 * Hasil operasi pelunasan transaksi utang pelanggan.
 */
export type MarkDebtPaidResult =
  | { ok: true; debt: CustomerDebtRecord; debts: CustomerDebtRecord[] }
  | { ok: false; error: string };
