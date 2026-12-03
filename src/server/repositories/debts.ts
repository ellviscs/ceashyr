import crypto from "node:crypto";
import type { Row } from "@libsql/client";
import { parseNonNegativeIntegerInput, validateDebtForm } from "@/lib/validators";
import {
  CACHE_TAGS,
  cacheExpireTags,
  cacheGet,
  cacheSet,
} from "@/server/cache";
import { getDb } from "@/server/db/client";
import {
  bumpSyncVersion,
  publishSyncEvent,
  type SqlExecutor,
} from "@/server/sync-bus";
import type {
  CreateDebtResult,
  CustomerDebtRecord,
  DebtFormInput,
  DebtStatus,
  MarkDebtPaidResult,
  Product,
} from "@/types";

function mapDebtRow(row: Row): CustomerDebtRecord {
  return {
    id: String(row.id),
    code: String(row.code),
    customerName: String(row.customer_name),
    productId: String(row.product_id),
    productName: String(row.product_name),
    unitPrice: Number(row.unit_price),
    qty: Number(row.qty),
    totalAmount: Number(row.total_amount),
    status: String(row.status) as DebtStatus,
    note: row.note ? String(row.note) : "",
    recordedBy: String(row.recorded_by),
    createdAt: String(row.created_at),
    paidAt: row.paid_at ? String(row.paid_at) : undefined,
  };
}

async function listDebtsInsideTx(
  executor: SqlExecutor
): Promise<CustomerDebtRecord[]> {
  const res = await executor.execute(
    `SELECT id, code, customer_name, product_id, product_name, unit_price, qty, total_amount, status, note, recorded_by, created_at, paid_at
     FROM customer_debts
     ORDER BY created_at DESC, rowid DESC`
  );
  return res.rows.map(mapDebtRow);
}

async function listActiveProductsInsideTx(
  executor: SqlExecutor
): Promise<Product[]> {
  const res = await executor.execute(
    `SELECT id, name, price, stock, min_stock, category, image_url, consignor_name, consignor_price, is_new, created_at, updated_at
     FROM products
     WHERE deleted_at IS NULL
     ORDER BY created_at DESC, rowid ASC`
  );
  return res.rows.map((row) => {
    const consignorName = row.consignor_name
      ? String(row.consignor_name)
      : undefined;
    const consignorPrice =
      row.consignor_price !== null && row.consignor_price !== undefined
        ? Number(row.consignor_price)
        : undefined;
    const ownershipType =
      consignorName || consignorPrice !== undefined ? "consignment" : "own";
    return {
      id: String(row.id),
      name: String(row.name),
      price: Number(row.price),
      stock: Number(row.stock),
      minStock: ownershipType === "consignment" ? 0 : Number(row.min_stock ?? 5),
      category: row.category ? String(row.category) : "Produk Kantin",
      imageUrl: row.image_url ? String(row.image_url) : undefined,
      ownershipType,
      consignorName,
      consignorPrice,
      isNew: Number(row.is_new ?? 0) === 1,
      createdAt: String(row.created_at),
      updatedAt: String(row.updated_at),
    };
  });
}

async function nextDebtCode(executor: SqlExecutor): Promise<string> {
  const res = await executor.execute(
    `SELECT COALESCE(MAX(CAST(SUBSTR(code, 5) AS INTEGER)), 0) AS max_num
     FROM customer_debts
     WHERE code LIKE 'UTG-%'`
  );
  const nextNum = Number(res.rows[0]?.max_num ?? 0) + 1;
  return `UTG-${String(nextNum).padStart(4, "0")}`;
}

export async function listDebtsDb(): Promise<CustomerDebtRecord[]> {
  const cached = await cacheGet<CustomerDebtRecord[]>("debts:list");
  if (cached) {
    return cached;
  }

  const db = await getDb();
  const debts = await listDebtsInsideTx(db);
  await cacheSet("debts:list", debts, {
    ttl: 120,
    tags: [CACHE_TAGS.DEBTS],
    name: "debts-list",
  });
  return debts;
}

export async function createDebtDb(
  input: DebtFormInput,
  recordedBy: string
): Promise<CreateDebtResult> {
  const errors = validateDebtForm(input);
  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  const customerName = input.customerName.trim();
  const qty = parseNonNegativeIntegerInput(input.qty);
  const note = input.note.trim();

  const db = await getDb();
  const tx = await db.transaction("write");
  try {
    const prodRes = await tx.execute({
      sql: `SELECT id, name, price, stock
            FROM products
            WHERE id = ? AND deleted_at IS NULL
            LIMIT 1`,
      args: [input.productId],
    });

    if (prodRes.rows.length === 0) {
      await tx.rollback().catch(() => undefined);
      return {
        ok: false,
        errors: {
          productId: "Produk tidak ditemukan.",
          banner: "Pilih produk aktif yang tersedia.",
        },
      };
    }

    const prodRow = prodRes.rows[0];
    const productName = String(prodRow.name);
    const unitPrice = Number(prodRow.price);
    const currentStock = Number(prodRow.stock);

    if (currentStock < qty) {
      await tx.rollback().catch(() => undefined);
      return {
        ok: false,
        errors: {
          qty: `Stok '${productName}' tidak mencukupi (tersisa ${currentStock} unit).`,
          banner: "Kurangi jumlah utang atau perbarui stok produk terlebih dahulu.",
        },
      };
    }

    const now = new Date().toISOString();
    const debtId = `debt-${crypto.randomUUID()}`;
    const code = await nextDebtCode(tx);
    const totalAmount = unitPrice * qty;

    const stockRes = await tx.execute({
      sql: `UPDATE products
            SET stock = stock - ?, updated_at = ?
            WHERE id = ? AND stock >= ? AND deleted_at IS NULL`,
      args: [qty, now, input.productId, qty],
    });

    if (stockRes.rowsAffected === 0) {
      await tx.rollback().catch(() => undefined);
      return {
        ok: false,
        errors: {
          qty: `Stok '${productName}' berubah sebelum utang disimpan.`,
          banner: "Silakan periksa stok terbaru lalu coba lagi.",
        },
      };
    }

    await tx.execute({
      sql: `INSERT INTO customer_debts (id, code, customer_name, product_id, product_name, unit_price, qty, total_amount, status, note, recorded_by, created_at, paid_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'unpaid', ?, ?, ?, NULL)`,
      args: [
        debtId,
        code,
        customerName,
        input.productId,
        productName,
        unitPrice,
        qty,
        totalAmount,
        note,
        recordedBy,
        now,
      ],
    });

    const syncPayload = await bumpSyncVersion(tx, "all", "debt_created");
    const [debts, products] = await Promise.all([
      listDebtsInsideTx(tx),
      listActiveProductsInsideTx(tx),
    ]);
    await tx.commit();
    publishSyncEvent(syncPayload);
    await cacheExpireTags([
      CACHE_TAGS.DEBTS,
      CACHE_TAGS.PRODUCTS,
      CACHE_TAGS.SYNC,
    ]);

    const created = debts.find((d) => d.id === debtId) ?? {
      id: debtId,
      code,
      customerName,
      productId: input.productId,
      productName,
      unitPrice,
      qty,
      totalAmount,
      status: "unpaid" as const,
      note,
      recordedBy,
      createdAt: now,
    };

    return { ok: true, debt: created, debts, products };
  } catch (err) {
    await tx.rollback().catch(() => undefined);
    throw err;
  } finally {
    tx.close();
  }
}

export async function markDebtPaidDb(id: string): Promise<MarkDebtPaidResult> {
  const db = await getDb();
  const tx = await db.transaction("write");
  try {
    const existingRes = await tx.execute({
      sql: `SELECT id, status FROM customer_debts WHERE id = ? LIMIT 1`,
      args: [id],
    });

    if (existingRes.rows.length === 0) {
      await tx.rollback().catch(() => undefined);
      return { ok: false, error: "Catatan utang tidak ditemukan." };
    }

    if (String(existingRes.rows[0].status) === "paid") {
      await tx.rollback().catch(() => undefined);
      return { ok: false, error: "Catatan utang ini sudah ditandai lunas." };
    }

    const now = new Date().toISOString();
    await tx.execute({
      sql: `UPDATE customer_debts SET status = 'paid', paid_at = ? WHERE id = ?`,
      args: [now, id],
    });

    const syncPayload = await bumpSyncVersion(tx, "all", "debt_paid");
    const debts = await listDebtsInsideTx(tx);
    await tx.commit();
    publishSyncEvent(syncPayload);
    await cacheExpireTags([CACHE_TAGS.DEBTS, CACHE_TAGS.SYNC]);

    const updated = debts.find((d) => d.id === id);
    if (!updated) {
      return { ok: false, error: "Catatan utang tidak ditemukan setelah diperbarui." };
    }
    return { ok: true, debt: updated, debts };
  } catch (err) {
    await tx.rollback().catch(() => undefined);
    throw err;
  } finally {
    tx.close();
  }
}
