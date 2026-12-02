/**
 * Catatan penerimaan barang dari pemasok beserta pencocokan dengan nota.
 */
export interface IncomingGoodsRecord {
  id: string;
  code: string;
  supplierName: string;
  invoiceNumber: string;
  receivedDate: string;
  productId: string;
  productName: string;
  noteQty: number;
  receivedQty: number;
  discrepancy: number;
  discrepancyStatus: "matched" | "less" | "more";
  stockBefore: number;
  stockAfter: number;
  note: string;
  recordedBy: string;
  createdAt: string;
}

export interface IncomingGoodsFormInput {
  supplierName: string;
  invoiceNumber: string;
  receivedDate: string;
  productId: string;
  noteQty: string;
  receivedQty: string;
  note: string;
}

export interface IncomingGoodsFormErrors {
  banner?: string;
  supplierName?: string;
  invoiceNumber?: string;
  receivedDate?: string;
  productId?: string;
  noteQty?: string;
  receivedQty?: string;
}

export type CreateIncomingGoodsResult =
  | { ok: true; record: IncomingGoodsRecord; records: IncomingGoodsRecord[] }
  | { ok: false; errors: IncomingGoodsFormErrors };
