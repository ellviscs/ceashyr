import crypto from "node:crypto";
import type { Row } from "@libsql/client";
import { getDb } from "@/server/db/client";
import { listProductsDb } from "@/server/repositories/products";
import {
  bumpSyncVersion,
  publishSyncEvent,
  type SqlExecutor,
} from "@/server/sync-bus";
import type {
  CartItem,
  ClosingStockRecordItem,
  CreateTransactionResult,
  DailyClosingInput,
  DailyClosingResult,
  Product,
  SaleRecordingMode,
  Transaction,
} from "@/types";

async function nextTransactionCode(executor: SqlExecutor): Promise<string> {
  const res = await executor.execute(
    `SELECT COALESCE(MAX(CAST(SUBSTR(code, 5) AS INTEGER)), -1) AS max_num
     FROM transactions
     WHERE code LIKE 'TRX-%'`
  );
  const nextNum = Number(res.rows[0]?.max_num ?? -1) + 1;
  return `TRX-${String(nextNum).padStart(4, "0")}`;
}

function hydrateTransactions(
  trxRows: Row[],
  itemRows: Row[]
): Transaction[] {
  const itemsByTrx = new Map<string, Row[]>();
  for (const row of itemRows) {
    const trxId = String(row.transaction_id);
    const bucket = itemsByTrx.get(trxId);
    if (bucket) {
      bucket.push(row);
    } else {
      itemsByTrx.set(trxId, [row]);
    }
  }

  return trxRows.map((row) => {
    const trxId = String(row.id);
    const recordingMode = String(
      row.recording_mode ?? "per_sale"
    ) as SaleRecordingMode;
    const rawItems = itemsByTrx.get(trxId) ?? [];

    const items: CartItem[] = [];
    const closingItems: ClosingStockRecordItem[] = [];

    for (const itemRow of rawItems) {
      const qty = Number(itemRow.qty);
      const unitPrice = Number(itemRow.unit_price);
      const subtotal = Number(itemRow.subtotal);
      const productId = String(itemRow.product_id);
      const name = String(itemRow.product_name);

      if (qty > 0) {
        items.push({
          productId,
          name,
          unitPrice,
          qty,
          subtotal,
        });
      }

      if (recordingMode === "closing_stock") {
        closingItems.push({
          productId,
          name,
          unitPrice,
          openingStock:
            itemRow.opening_stock === null ||
            itemRow.opening_stock === undefined
              ? qty
              : Number(itemRow.opening_stock),
          remainingStock:
            itemRow.remaining_stock === null ||
            itemRow.remaining_stock === undefined
              ? 0
              : Number(itemRow.remaining_stock),
          soldQty: qty,
          subtotal,
        });
      }
    }

    return {
      id: trxId,
      code: String(row.code),
      items,
      totalItems: Number(row.total_items),
      totalAmount: Number(row.total_amount),
      cashierEmail: String(row.cashier_email),
      createdAt: String(row.created_at),
      recordingMode,
      closingDateKey: row.closing_date_key
        ? String(row.closing_date_key)
        : undefined,
      closingItems:
        recordingMode === "closing_stock" ? closingItems : undefined,
    };
  });
}

export async function listTransactionsDb(): Promise<Transaction[]> {
  const db = await getDb();
  const [trxRes, itemsRes] = await Promise.all([
    db.execute(
      `SELECT id, code, total_items, total_amount, cashier_email, recording_mode, closing_date_key, created_at
       FROM transactions
       ORDER BY created_at DESC, rowid DESC`
    ),
    db.execute(
      `SELECT id, transaction_id, product_id, product_name, unit_price, qty, subtotal, opening_stock, remaining_stock
       FROM transaction_items
       ORDER BY rowid ASC`
    ),
  ]);

  return hydrateTransactions(trxRes.rows, itemsRes.rows);
}

export async function getDailyClosingDb(
  dateKey: string
): Promise<Transaction | null> {
  const db = await getDb();
  const trxRes = await db.execute({
    sql: `SELECT id, code, total_items, total_amount, cashier_email, recording_mode, closing_date_key, created_at
          FROM transactions
          WHERE recording_mode = 'closing_stock' AND closing_date_key = ?
          LIMIT 1`,
    args: [dateKey],
  });

  if (trxRes.rows.length === 0) {
    return null;
  }

  const trxId = String(trxRes.rows[0].id);
  const itemsRes = await db.execute({
    sql: `SELECT id, transaction_id, product_id, product_name, unit_price, qty, subtotal, opening_stock, remaining_stock
          FROM transaction_items
          WHERE transaction_id = ?
          ORDER BY rowid ASC`,
    args: [trxId],
  });

  return hydrateTransactions(trxRes.rows, itemsRes.rows)[0] ?? null;
}

async function listProductsInsideTx(executor: SqlExecutor): Promise<Product[]> {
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
    return {
      id: String(row.id),
      name: String(row.name),
      price: Number(row.price),
      stock: Number(row.stock),
      minStock: Number(row.min_stock ?? 5),
      category: row.category ? String(row.category) : "Produk Kantin",
      imageUrl: row.image_url ? String(row.image_url) : undefined,
      ownershipType:
        consignorName || consignorPrice !== undefined ? "consignment" : "own",
      consignorName,
      consignorPrice,
      isNew: Number(row.is_new ?? 0) === 1,
      createdAt: String(row.created_at),
      updatedAt: String(row.updated_at),
    };
  });
}

export async function createTransactionDb(
  items: CartItem[],
  cashierEmail: string
): Promise<CreateTransactionResult> {
  const validItems = items.filter((item) => item.qty > 0);
  if (validItems.length === 0) {
    return { ok: false, error: "Keranjang transaksi masih kosong." };
  }

  const db = await getDb();
  const tx = await db.transaction("write");
  try {
    const products = await listProductsInsideTx(tx);
    const productMap = new Map(products.map((p) => [p.id, p]));

    const normalizedItems: CartItem[] = [];
    for (const item of validItems) {
      const product = productMap.get(item.productId);
      if (!product) {
        await tx.rollback().catch(() => undefined);
        return { ok: false, error: `Produk '${item.name}' tidak ditemukan.` };
      }
      if (!Number.isInteger(item.qty) || item.qty <= 0) {
        await tx.rollback().catch(() => undefined);
        return {
          ok: false,
          error: `Jumlah '${product.name}' tidak valid.`,
        };
      }
      if (product.stock < item.qty) {
        await tx.rollback().catch(() => undefined);
        return {
          ok: false,
          error: `Stok '${product.name}' tidak mencukupi (tersisa ${product.stock}).`,
        };
      }

      normalizedItems.push({
        productId: product.id,
        name: product.name,
        unitPrice: product.price,
        qty: item.qty,
        subtotal: product.price * item.qty,
      });
    }

    const now = new Date().toISOString();
    const trxId = `trx-${crypto.randomUUID()}`;
    const code = await nextTransactionCode(tx);
    const totalItems = normalizedItems.reduce((sum, item) => sum + item.qty, 0);
    const totalAmount = normalizedItems.reduce(
      (sum, item) => sum + item.subtotal,
      0
    );

    await tx.execute({
      sql: `INSERT INTO transactions (id, code, total_items, total_amount, cashier_email, recording_mode, closing_date_key, created_at)
            VALUES (?, ?, ?, ?, ?, 'per_sale', NULL, ?)`,
      args: [trxId, code, totalItems, totalAmount, cashierEmail, now],
    });

    for (let i = 0; i < normalizedItems.length; i += 1) {
      const item = normalizedItems[i];
      const stockRes = await tx.execute({
        sql: `UPDATE products
              SET stock = stock - ?, updated_at = ?
              WHERE id = ? AND stock >= ?`,
        args: [item.qty, now, item.productId, item.qty],
      });
      if (stockRes.rowsAffected === 0) {
        await tx.rollback().catch(() => undefined);
        return {
          ok: false,
          error: `Stok '${item.name}' berubah sebelum transaksi disimpan.`,
        };
      }

      await tx.execute({
        sql: `INSERT INTO transaction_items (id, transaction_id, product_id, product_name, unit_price, qty, subtotal, opening_stock, remaining_stock)
              VALUES (?, ?, ?, ?, ?, ?, ?, NULL, NULL)`,
        args: [
          `${trxId}-item-${i + 1}`,
          trxId,
          item.productId,
          item.name,
          item.unitPrice,
          item.qty,
          item.subtotal,
        ],
      });
    }

    const syncPayload = await bumpSyncVersion(
      tx,
      "transactions",
      "transaction_created"
    );
    const updatedProducts = await listProductsInsideTx(tx);
    await tx.commit();
    publishSyncEvent(syncPayload);

    return {
      ok: true,
      transaction: {
        id: trxId,
        code,
        items: normalizedItems,
        totalItems,
        totalAmount,
        cashierEmail,
        createdAt: now,
        recordingMode: "per_sale",
      },
      products: updatedProducts,
    };
  } catch (err) {
    await tx.rollback().catch(() => undefined);
    throw err;
  } finally {
    tx.close();
  }
}

export async function recordDailyClosingDb(
  input: DailyClosingInput,
  authenticatedEmail: string
): Promise<DailyClosingResult> {
  const { dateKey, items } = input;
  const cashierEmail = authenticatedEmail || input.cashierEmail || "pengelola@ceashyr.id";

  const db = await getDb();
  const tx = await db.transaction("write");
  try {
    const existingClosing = await tx.execute({
      sql: `SELECT id FROM transactions
            WHERE recording_mode = 'closing_stock' AND closing_date_key = ?
            LIMIT 1`,
      args: [dateKey],
    });
    if (existingClosing.rows.length > 0) {
      await tx.rollback().catch(() => undefined);
      return {
        ok: false,
        error:
          "Penjualan untuk hari ini sudah dicatat sebelum tutup toko. Pencatatan hanya dilakukan 1 kali per hari.",
      };
    }

    const products = await listProductsInsideTx(tx);
    const productMap = new Map(products.map((p) => [p.id, p]));
    const inputMap = new Map(items.map((item) => [item.productId, item]));

    for (const item of items) {
      const product = productMap.get(item.productId);
      if (!product) {
        await tx.rollback().catch(() => undefined);
        return {
          ok: false,
          error: `Produk dengan ID '${item.productId}' tidak ditemukan.`,
        };
      }
      if (
        !Number.isFinite(item.remainingStock) ||
        !Number.isInteger(item.remainingStock) ||
        item.remainingStock < 0
      ) {
        await tx.rollback().catch(() => undefined);
        return {
          ok: false,
          error: `Sisa stok '${product.name}' harus berupa bilangan bulat minimal 0.`,
        };
      }
      if (item.remainingStock > product.stock) {
        await tx.rollback().catch(() => undefined);
        return {
          ok: false,
          error: `Sisa stok '${product.name}' (${item.remainingStock}) tidak boleh melebihi stok di sistem (${product.stock}).`,
        };
      }
    }

    const closingItems: ClosingStockRecordItem[] = products.map((product) => {
      const entry = inputMap.get(product.id);
      const remainingStock = entry ? entry.remainingStock : product.stock;
      const soldQty = Math.max(0, product.stock - remainingStock);
      return {
        productId: product.id,
        name: product.name,
        unitPrice: product.price,
        openingStock: product.stock,
        remainingStock,
        soldQty,
        subtotal: soldQty * product.price,
      };
    });

    const soldItems: CartItem[] = closingItems
      .filter((item) => item.soldQty > 0)
      .map((item) => ({
        productId: item.productId,
        name: item.name,
        unitPrice: item.unitPrice,
        qty: item.soldQty,
        subtotal: item.subtotal,
      }));

    if (soldItems.length === 0) {
      await tx.rollback().catch(() => undefined);
      return {
        ok: false,
        error:
          "Belum ada produk terjual (semua sisa stok masih sama dengan stok di sistem). Ubah sisa stok fisik minimal 1 produk sebelum menutup toko.",
      };
    }

    const now = new Date().toISOString();
    const trxId = `trx-${crypto.randomUUID()}`;
    const code = await nextTransactionCode(tx);
    const totalItems = soldItems.reduce((sum, item) => sum + item.qty, 0);
    const totalAmount = soldItems.reduce(
      (sum, item) => sum + item.subtotal,
      0
    );

    await tx.execute({
      sql: `INSERT INTO transactions (id, code, total_items, total_amount, cashier_email, recording_mode, closing_date_key, created_at)
            VALUES (?, ?, ?, ?, ?, 'closing_stock', ?, ?)`,
      args: [trxId, code, totalItems, totalAmount, cashierEmail, dateKey, now],
    });

    for (let i = 0; i < closingItems.length; i += 1) {
      const cItem = closingItems[i];
      await tx.execute({
        sql: `INSERT INTO transaction_items (id, transaction_id, product_id, product_name, unit_price, qty, subtotal, opening_stock, remaining_stock)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          `${trxId}-item-${i + 1}`,
          trxId,
          cItem.productId,
          cItem.name,
          cItem.unitPrice,
          cItem.soldQty,
          cItem.subtotal,
          cItem.openingStock,
          cItem.remainingStock,
        ],
      });
    }

    for (const entry of items) {
      await tx.execute({
        sql: `UPDATE products SET stock = ?, updated_at = ? WHERE id = ?`,
        args: [entry.remainingStock, now, entry.productId],
      });
    }

    const syncPayload = await bumpSyncVersion(
      tx,
      "transactions",
      "daily_closing_recorded"
    );
    const updatedProducts = await listProductsInsideTx(tx);
    await tx.commit();
    publishSyncEvent(syncPayload);

    return {
      ok: true,
      transaction: {
        id: trxId,
        code,
        items: soldItems,
        totalItems,
        totalAmount,
        cashierEmail,
        createdAt: now,
        recordingMode: "closing_stock",
        closingDateKey: dateKey,
        closingItems,
      },
      products: updatedProducts,
    };
  } catch (err) {
    await tx.rollback().catch(() => undefined);
    if (
      err instanceof Error &&
      /UNIQUE constraint failed/i.test(err.message)
    ) {
      return {
        ok: false,
        error:
          "Penjualan untuk hari ini sudah dicatat sebelum tutup toko. Pencatatan hanya dilakukan 1 kali per hari.",
      };
    }
    throw err;
  } finally {
    tx.close();
  }
}

export { listProductsDb };
