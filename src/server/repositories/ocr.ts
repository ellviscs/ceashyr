import crypto from "node:crypto";
import type { Row } from "@libsql/client";
import { SAMPLE_OCR_PRESETS } from "@/constants/seed-data";
import { getDb } from "@/server/db/client";
import {
  bumpSyncVersion,
  publishSyncEvent,
  type SqlExecutor,
} from "@/server/sync-bus";
import type {
  OcrExtractedItem,
  OcrReportRecord,
  OcrReportStatus,
} from "@/types";

async function nextCodeWithPrefix(
  executor: SqlExecutor,
  prefix: "QUE-" | "RKP-"
): Promise<string> {
  const res = await executor.execute({
    sql: `SELECT COALESCE(MAX(CAST(SUBSTR(code, 5) AS INTEGER)), 0) AS max_num
          FROM ocr_reports
          WHERE code LIKE ?`,
    args: [`${prefix}%`],
  });
  const nextNum = Number(res.rows[0]?.max_num ?? 0) + 1;
  return `${prefix}${String(nextNum).padStart(4, "0")}`;
}

function hydrateReports(
  reportRows: Row[],
  itemRows: Row[]
): OcrReportRecord[] {
  const itemsByReport = new Map<string, OcrExtractedItem[]>();
  for (const row of itemRows) {
    const reportId = String(row.report_id);
    const item: OcrExtractedItem = {
      id: String(row.id),
      productName: String(row.product_name),
      matchedProductId: row.matched_product_id
        ? String(row.matched_product_id)
        : undefined,
      qtySold: Number(row.qty_sold),
      unitPrice: Number(row.unit_price),
      subtotal: Number(row.subtotal),
    };
    const bucket = itemsByReport.get(reportId);
    if (bucket) {
      bucket.push(item);
    } else {
      itemsByReport.set(reportId, [item]);
    }
  }

  return reportRows.map((row) => {
    const id = String(row.id);
    return {
      id,
      code: String(row.code),
      fileName: String(row.file_name),
      imagePreviewUrl: row.image_preview_url
        ? String(row.image_preview_url)
        : undefined,
      status: String(row.status) as OcrReportStatus,
      items: itemsByReport.get(id) ?? [],
      totalItems: Number(row.total_items),
      totalAmount: Number(row.total_amount),
      createdAt: String(row.created_at),
      syncedAt: row.synced_at ? String(row.synced_at) : undefined,
      notes: row.notes ? String(row.notes) : undefined,
    };
  });
}

async function listOcrByStatusWithExecutor(
  executor: SqlExecutor,
  status: OcrReportStatus
): Promise<OcrReportRecord[]> {
  const [reportRes, itemRes] = await Promise.all([
    executor.execute({
      sql: `SELECT id, code, file_name, image_preview_url, status, total_items, total_amount, notes, created_at, synced_at
            FROM ocr_reports
            WHERE status = ?
            ORDER BY created_at DESC, rowid DESC`,
      args: [status],
    }),
    executor.execute({
      sql: `SELECT i.id, i.report_id, i.product_name, i.matched_product_id, i.qty_sold, i.unit_price, i.subtotal
            FROM ocr_report_items i
            INNER JOIN ocr_reports r ON r.id = i.report_id
            WHERE r.status = ?
            ORDER BY i.rowid ASC`,
      args: [status],
    }),
  ]);

  return hydrateReports(reportRes.rows, itemRes.rows);
}

export async function listOcrQueueDb(): Promise<OcrReportRecord[]> {
  const db = await getDb();
  return listOcrByStatusWithExecutor(db, "queued_offline");
}

export async function listOcrReportsDb(): Promise<OcrReportRecord[]> {
  const db = await getDb();
  return listOcrByStatusWithExecutor(db, "saved");
}

export async function enqueueOfflineOcrDb(
  fileName: string,
  presetKey?: string,
  imagePreviewUrl?: string
): Promise<OcrReportRecord> {
  const preset =
    SAMPLE_OCR_PRESETS.find((p) => p.key === presetKey) ??
    SAMPLE_OCR_PRESETS[0];
  const items: OcrExtractedItem[] = preset.items.map((item) => ({ ...item }));
  const totalItems = items.reduce((s, x) => s + x.qtySold, 0);
  const totalAmount = items.reduce((s, x) => s + x.subtotal, 0);
  const now = new Date().toISOString();
  const id = `qocr-${crypto.randomUUID()}`;
  const notes = "Menunggu Proses OCR (Tersinkron ke antrean database)";

  const db = await getDb();
  const tx = await db.transaction("write");
  try {
    const code = await nextCodeWithPrefix(tx, "QUE-");
    await tx.execute({
      sql: `INSERT INTO ocr_reports (id, code, file_name, image_preview_url, status, total_items, total_amount, notes, created_at, synced_at)
            VALUES (?, ?, ?, ?, 'queued_offline', ?, ?, ?, ?, NULL)`,
      args: [
        id,
        code,
        fileName || preset.fileName,
        imagePreviewUrl ?? null,
        totalItems,
        totalAmount,
        notes,
        now,
      ],
    });

    for (let i = 0; i < items.length; i += 1) {
      const item = items[i];
      await tx.execute({
        sql: `INSERT INTO ocr_report_items (id, report_id, product_name, matched_product_id, qty_sold, unit_price, subtotal)
              VALUES (?, ?, ?, ?, ?, ?, ?)`,
        args: [
          `${id}-item-${i + 1}`,
          id,
          item.productName,
          item.matchedProductId ?? null,
          item.qtySold,
          item.unitPrice,
          item.subtotal,
        ],
      });
    }

    const syncPayload = await bumpSyncVersion(tx, "ocr", "ocr_enqueued");
    await tx.commit();
    publishSyncEvent(syncPayload);

    return {
      id,
      code,
      fileName: fileName || preset.fileName,
      imagePreviewUrl,
      status: "queued_offline",
      items,
      totalItems,
      totalAmount,
      createdAt: now,
      notes,
    };
  } catch (err) {
    await tx.rollback().catch(() => undefined);
    throw err;
  } finally {
    tx.close();
  }
}

export async function processOcrQueueDb(
  recordId?: string
): Promise<OcrReportRecord[]> {
  const db = await getDb();
  const tx = await db.transaction("write");
  try {
    const targetsRes = recordId
      ? await tx.execute({
          sql: `SELECT id FROM ocr_reports WHERE status = 'queued_offline' AND id = ?`,
          args: [recordId],
        })
      : await tx.execute(
          `SELECT id FROM ocr_reports WHERE status = 'queued_offline' ORDER BY created_at ASC`
        );

    const now = new Date().toISOString();
    let codeCounterRes = await tx.execute({
      sql: `SELECT COALESCE(MAX(CAST(SUBSTR(code, 5) AS INTEGER)), 0) AS max_num
            FROM ocr_reports
            WHERE code LIKE 'RKP-%'`,
      args: [],
    });
    let nextRkpNum = Number(codeCounterRes.rows[0]?.max_num ?? 0) + 1;

    for (const row of targetsRes.rows) {
      const targetId = String(row.id);
      const nextCode = `RKP-${String(nextRkpNum).padStart(4, "0")}`;
      nextRkpNum += 1;
      await tx.execute({
        sql: `UPDATE ocr_reports
              SET code = ?, status = 'saved', synced_at = ?, notes = 'Diproses otomatis dari antrean offline'
              WHERE id = ?`,
        args: [nextCode, now, targetId],
      });
    }

    const syncPayload = await bumpSyncVersion(
      tx,
      "ocr",
      "ocr_queue_processed"
    );
    const remaining = await listOcrByStatusWithExecutor(tx, "queued_offline");
    await tx.commit();
    publishSyncEvent(syncPayload);

    return remaining;
  } catch (err) {
    await tx.rollback().catch(() => undefined);
    throw err;
  } finally {
    tx.close();
  }
}

export async function saveDigitalOcrReportDb(
  items: OcrExtractedItem[],
  fileName: string,
  imagePreviewUrl?: string
): Promise<OcrReportRecord> {
  const normalizedItems = items.map((item) => ({
    ...item,
    subtotal: Math.max(0, item.qtySold) * item.unitPrice,
  }));
  const totalItems = normalizedItems.reduce((s, x) => s + x.qtySold, 0);
  const totalAmount = normalizedItems.reduce((s, x) => s + x.subtotal, 0);
  const now = new Date().toISOString();
  const id = `rkp-${crypto.randomUUID()}`;

  const db = await getDb();
  const tx = await db.transaction("write");
  try {
    const code = await nextCodeWithPrefix(tx, "RKP-");
    await tx.execute({
      sql: `INSERT INTO ocr_reports (id, code, file_name, image_preview_url, status, total_items, total_amount, notes, created_at, synced_at)
            VALUES (?, ?, ?, ?, 'saved', ?, ?, NULL, ?, ?)`,
      args: [
        id,
        code,
        fileName,
        imagePreviewUrl ?? null,
        totalItems,
        totalAmount,
        now,
        now,
      ],
    });

    for (let i = 0; i < normalizedItems.length; i += 1) {
      const item = normalizedItems[i];
      await tx.execute({
        sql: `INSERT INTO ocr_report_items (id, report_id, product_name, matched_product_id, qty_sold, unit_price, subtotal)
              VALUES (?, ?, ?, ?, ?, ?, ?)`,
        args: [
          `${id}-item-${i + 1}`,
          id,
          item.productName,
          item.matchedProductId ?? null,
          item.qtySold,
          item.unitPrice,
          item.subtotal,
        ],
      });
    }

    const syncPayload = await bumpSyncVersion(tx, "ocr", "ocr_saved");
    await tx.commit();
    publishSyncEvent(syncPayload);

    return {
      id,
      code,
      fileName,
      imagePreviewUrl,
      status: "saved",
      items: normalizedItems,
      totalItems,
      totalAmount,
      createdAt: now,
      syncedAt: now,
    };
  } catch (err) {
    await tx.rollback().catch(() => undefined);
    throw err;
  } finally {
    tx.close();
  }
}
