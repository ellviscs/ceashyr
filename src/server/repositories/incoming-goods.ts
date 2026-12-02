import crypto from "node:crypto";
import type { Row } from "@libsql/client";
import { parseNonNegativeIntegerInput, validateIncomingGoodsForm } from "@/lib/validators";
import {
  CACHE_TAGS,
  cacheExpireTags,
  cacheGet,
  cacheSet,
} from "@/server/cache";
import { getDb } from "@/server/db/client";
import { bumpSyncVersion, publishSyncEvent } from "@/server/sync-bus";
import type {
  CreateIncomingGoodsResult,
  IncomingGoodsFormInput,
  IncomingGoodsRecord,
} from "@/types";

function mapIncomingGoodsRow(row: Row): IncomingGoodsRecord {
  return {
    id: String(row.id),
    code: String(row.code),
    supplierName: String(row.supplier_name),
    invoiceNumber: String(row.invoice_number),
    receivedDate: String(row.received_date),
    productId: String(row.product_id),
    productName: String(row.product_name),
    noteQty: Number(row.note_qty),
    receivedQty: Number(row.received_qty),
    discrepancy: Number(row.discrepancy),
    discrepancyStatus: String(row.discrepancy_status) as IncomingGoodsRecord["discrepancyStatus"],
    stockBefore: Number(row.stock_before),
    stockAfter: Number(row.stock_after),
    note: String(row.note ?? ""),
    recordedBy: String(row.recorded_by),
    createdAt: String(row.created_at),
  };
}

const SELECT_FIELDS = `id, code, supplier_name, invoice_number, received_date,
  product_id, product_name, note_qty, received_qty, discrepancy,
  discrepancy_status, stock_before, stock_after, note, recorded_by, created_at`;

export async function listIncomingGoodsDb(): Promise<IncomingGoodsRecord[]> {
  const cached = await cacheGet<IncomingGoodsRecord[]>("incoming-goods:list");
  if (cached) {
    return cached;
  }

  const db = await getDb();
  const result = await db.execute(
    `SELECT ${SELECT_FIELDS} FROM incoming_goods
     ORDER BY created_at DESC, rowid DESC`
  );
  const records = result.rows.map(mapIncomingGoodsRow);
  await cacheSet("incoming-goods:list", records, {
    ttl: 120,
    tags: [CACHE_TAGS.INCOMING_GOODS],
    name: "incoming-goods-list",
  });
  return records;
}

export async function createIncomingGoodsDb(
  input: IncomingGoodsFormInput,
  recordedBy: string
): Promise<CreateIncomingGoodsResult> {
  const errors = validateIncomingGoodsForm(input);
  if (
    errors.banner ||
    errors.supplierName ||
    errors.invoiceNumber ||
    errors.receivedDate ||
    errors.productId ||
    errors.noteQty ||
    errors.receivedQty
  ) {
    return { ok: false, errors };
  }

  const noteQty = parseNonNegativeIntegerInput(input.noteQty);
  const receivedQty = parseNonNegativeIntegerInput(input.receivedQty);
  const db = await getDb();
  const tx = await db.transaction("write");

  try {
    const productResult = await tx.execute({
      sql: `SELECT id, name, stock FROM products WHERE id = ? AND deleted_at IS NULL LIMIT 1`,
      args: [input.productId],
    });
    const productRow = productResult.rows[0];
    if (!productRow) {
      await tx.rollback().catch(() => undefined);
      return {
        ok: false,
        errors: { banner: "Produk tidak ditemukan.", productId: "Pilih produk yang valid." },
      };
    }

    const stockBefore = Number(productRow.stock);
    const stockAfter = stockBefore + receivedQty;
    const discrepancy = receivedQty - noteQty;
    const now = new Date().toISOString();
    const id = `incoming-${crypto.randomUUID()}`;

    const codeMaxRes = await tx.execute(
      "SELECT COALESCE(MAX(CAST(SUBSTR(code, 6) AS INTEGER)), 0) AS max_num FROM incoming_goods WHERE code LIKE 'NOTA-%'"
    );
    const code = `NOTA-${String(Number(codeMaxRes.rows[0]?.max_num ?? 0) + 1).padStart(3, "0")}`;

    const record: IncomingGoodsRecord = {
      id,
      code,
      supplierName: input.supplierName.trim(),
      invoiceNumber: input.invoiceNumber.trim(),
      receivedDate: input.receivedDate,
      productId: String(productRow.id),
      productName: String(productRow.name),
      noteQty,
      receivedQty,
      discrepancy,
      discrepancyStatus: discrepancy === 0 ? "matched" : discrepancy < 0 ? "less" : "more",
      stockBefore,
      stockAfter,
      note: input.note.trim(),
      recordedBy,
      createdAt: now,
    };

    await tx.execute({
      sql: `INSERT INTO incoming_goods
        (id, code, supplier_name, invoice_number, received_date, product_id,
         product_name, note_qty, received_qty, discrepancy, discrepancy_status,
         stock_before, stock_after, note, recorded_by, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        record.id, record.code, record.supplierName, record.invoiceNumber,
        record.receivedDate, record.productId, record.productName,
        record.noteQty, record.receivedQty, record.discrepancy,
        record.discrepancyStatus, record.stockBefore, record.stockAfter,
        record.note, record.recordedBy, record.createdAt,
      ],
    });

    await tx.execute({
      sql: "UPDATE products SET stock = ?, updated_at = ? WHERE id = ?",
      args: [stockAfter, now, record.productId],
    });

    const syncPayload = await bumpSyncVersion(tx, "all", "incoming_goods_created");
    const recordsResult = await tx.execute(
      `SELECT ${SELECT_FIELDS} FROM incoming_goods
       ORDER BY created_at DESC, rowid DESC`
    );
    await tx.commit();
    publishSyncEvent(syncPayload);
    await cacheExpireTags([
      CACHE_TAGS.INCOMING_GOODS,
      CACHE_TAGS.PRODUCTS,
      CACHE_TAGS.SYNC,
    ]);

    return { ok: true, record, records: recordsResult.rows.map(mapIncomingGoodsRow) };
  } catch (error) {
    await tx.rollback().catch(() => undefined);
    throw error;
  } finally {
    tx.close();
  }
}
