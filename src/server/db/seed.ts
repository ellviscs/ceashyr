import crypto from "node:crypto";
import type { Client } from "@libsql/client";
import {
  SEED_INCOMING_GOODS,
  SEED_PRODUCTS,
  SEED_TRANSACTIONS,
} from "@/constants/seed-data";
import { hashPassword } from "@/server/auth/password";
import { bumpSyncVersion } from "@/server/sync-bus";
import type { UserRole } from "@/types";

function generateFallbackPassword(): string {
  const chars =
    "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*";
  const bytes = crypto.randomBytes(16);
  const raw = Array.from(bytes, (b) => chars[b % chars.length]).join("");
  return raw.match(/.{4}/g)?.join("-") ?? raw;
}

async function seedUserIfMissing(
  db: Client,
  params: {
    id: string;
    email: string;
    password?: string;
    role: UserRole;
    name: string;
    envVarName: string;
  }
): Promise<void> {
  const normalizedEmail = params.email.trim().toLowerCase();
  const existing = await db.execute({
    sql: "SELECT id FROM users WHERE email = ? LIMIT 1",
    args: [normalizedEmail],
  });
  if (existing.rows.length > 0) {
    return;
  }

  let plainPassword = params.password?.trim();
  if (!plainPassword) {
    plainPassword = generateFallbackPassword();
    console.warn(
      `[ceashyr-seed] ${params.envVarName} tidak diset. Kata sandi acak satu kali dibuat untuk ${normalizedEmail}: ${plainPassword}`
    );
  }

  const passwordHash = await hashPassword(plainPassword);
  const now = new Date().toISOString();

  await db.execute({
    sql: `INSERT INTO users (id, email, password_hash, role, name, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?)`,
    args: [
      params.id,
      normalizedEmail,
      passwordHash,
      params.role,
      params.name,
      now,
      now,
    ],
  });
}

async function insertSeedCatalogAndTransactions(db: Client): Promise<void> {
  const tx = await db.transaction("write");
  try {
    for (const product of SEED_PRODUCTS) {
      await tx.execute({
        sql: `INSERT INTO products (id, name, price, stock, min_stock, category, image_url, is_new, created_at, updated_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          product.id,
          product.name,
          product.price,
          product.stock,
          product.minStock,
          product.category ?? "Produk Kantin",
          product.imageUrl ?? null,
          product.isNew ? 1 : 0,
          product.createdAt,
          product.updatedAt,
        ],
      });
    }

    for (const trx of SEED_TRANSACTIONS) {
      await tx.execute({
        sql: `INSERT INTO transactions (id, code, total_items, total_amount, cashier_email, recording_mode, closing_date_key, created_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          trx.id,
          trx.code,
          trx.totalItems,
          trx.totalAmount,
          trx.cashierEmail,
          trx.recordingMode ?? "per_sale",
          trx.closingDateKey ?? null,
          trx.createdAt,
        ],
      });

      for (let i = 0; i < trx.items.length; i += 1) {
        const item = trx.items[i];
        await tx.execute({
          sql: `INSERT INTO transaction_items (id, transaction_id, product_id, product_name, unit_price, qty, subtotal, opening_stock, remaining_stock)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          args: [
            `${trx.id}-item-${i + 1}`,
            trx.id,
            item.productId,
            item.name,
            item.unitPrice,
            item.qty,
            item.subtotal,
            null,
            null,
          ],
        });
      }
    }

    await tx.commit();
  } catch (err) {
    await tx.rollback().catch(() => undefined);
    throw err;
  } finally {
    tx.close();
  }
}

/**
 * Mengisi data awal secara aman & idempoten:
 * - Baris `sync_state` (version = 1)
 * - 2 user awal (`admin@ceashyr.id` & `pengelola@ceashyr.id`) dengan hash scrypt
 * - Katalog & transaksi contoh jika tabel `products` masih kosong
 */
export async function ensureSeedData(db: Client): Promise<void> {
  const now = new Date().toISOString();
  await db.execute({
    sql: `INSERT OR IGNORE INTO sync_state (id, version, updated_at, last_event)
          VALUES (1, 1, ?, 'init')`,
    args: [now],
  });

  await seedUserIfMissing(db, {
    id: "acc-ketua-kwu",
    email: process.env.SEED_ADMIN_EMAIL || "admin@ceashyr.id",
    password: process.env.SEED_ADMIN_PASSWORD,
    role: "ketua_kwu",
    name: "Admin Kantin KWU",
    envVarName: "SEED_ADMIN_PASSWORD",
  });

  await seedUserIfMissing(db, {
    id: "acc-pengelola-kasir",
    email: process.env.SEED_PENGELOLA_EMAIL || "pengelola@ceashyr.id",
    password: process.env.SEED_PENGELOLA_PASSWORD,
    role: "pengelola",
    name: "Pengelola Kantin",
    envVarName: "SEED_PENGELOLA_PASSWORD",
  });

  const countRes = await db.execute("SELECT COUNT(*) AS total FROM products");
  const productCount = Number(countRes.rows[0]?.total ?? 0);
  if (productCount === 0) {
    await insertSeedCatalogAndTransactions(db);
  }
}

/**
 * Mereset data operasional (produk, transaksi, laporan OCR) ke seed awal tanpa menghapus akun & sesi pengguna.
 */
export async function resetOperationalDataToSeed(db: Client) {
  const tx = await db.transaction("write");
  try {
    await tx.execute("DELETE FROM transaction_items");
    await tx.execute("DELETE FROM transactions");
    await tx.execute("DELETE FROM ocr_report_items");
    await tx.execute("DELETE FROM ocr_reports");
    await tx.execute("DELETE FROM incoming_goods");
    await tx.execute("DELETE FROM products");

    for (const product of SEED_PRODUCTS) {
      await tx.execute({
        sql: `INSERT INTO products (id, name, price, stock, min_stock, category, image_url, is_new, created_at, updated_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          product.id,
          product.name,
          product.price,
          product.stock,
          product.minStock,
          product.category ?? "Produk Kantin",
          product.imageUrl ?? null,
          product.isNew ? 1 : 0,
          product.createdAt,
          product.updatedAt,
        ],
      });
    }

    for (const incoming of SEED_INCOMING_GOODS) {
      await tx.execute({
        sql: `INSERT INTO incoming_goods
          (id, code, supplier_name, invoice_number, received_date, product_id,
           product_name, note_qty, received_qty, discrepancy, discrepancy_status,
           stock_before, stock_after, note, recorded_by, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          incoming.id,
          incoming.code,
          incoming.supplierName,
          incoming.invoiceNumber,
          incoming.receivedDate,
          incoming.productId,
          incoming.productName,
          incoming.noteQty,
          incoming.receivedQty,
          incoming.discrepancy,
          incoming.discrepancyStatus,
          incoming.stockBefore,
          incoming.stockAfter,
          incoming.note,
          incoming.recordedBy,
          incoming.createdAt,
        ],
      });
    }

    for (const trx of SEED_TRANSACTIONS) {
      await tx.execute({
        sql: `INSERT INTO transactions (id, code, total_items, total_amount, cashier_email, recording_mode, closing_date_key, created_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          trx.id,
          trx.code,
          trx.totalItems,
          trx.totalAmount,
          trx.cashierEmail,
          trx.recordingMode ?? "per_sale",
          trx.closingDateKey ?? null,
          trx.createdAt,
        ],
      });

      for (let i = 0; i < trx.items.length; i += 1) {
        const item = trx.items[i];
        await tx.execute({
          sql: `INSERT INTO transaction_items (id, transaction_id, product_id, product_name, unit_price, qty, subtotal, opening_stock, remaining_stock)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          args: [
            `${trx.id}-item-${i + 1}`,
            trx.id,
            item.productId,
            item.name,
            item.unitPrice,
            item.qty,
            item.subtotal,
            null,
            null,
          ],
        });
      }
    }

    const syncPayload = await bumpSyncVersion(tx, "all", "reset_seed");
    await tx.commit();
    return syncPayload;
  } catch (err) {
    await tx.rollback().catch(() => undefined);
    throw err;
  } finally {
    tx.close();
  }
}
