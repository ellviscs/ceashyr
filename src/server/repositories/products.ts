import crypto from "node:crypto";
import type { Row } from "@libsql/client";
import { normalizeMinStock } from "@/features/products/stock-status";
import {
  parseNonNegativeIntegerInput,
  parsePositiveRupiahInput,
  validateProductEditForm,
  validateProductForm,
} from "@/lib/validators";
import { getDb } from "@/server/db/client";
import {
  bumpSyncVersion,
  publishSyncEvent,
  type SqlExecutor,
} from "@/server/sync-bus";
import type {
  AddProductResult,
  Product,
  ProductFormInput,
  ProductUpdateInput,
  UpdateProductResult,
} from "@/types";

function mapProductRow(row: Row): Product {
  return {
    id: String(row.id),
    name: String(row.name),
    price: Number(row.price),
    stock: Number(row.stock),
    minStock: normalizeMinStock(
      row.min_stock === null || row.min_stock === undefined
        ? undefined
        : Number(row.min_stock)
    ),
    category: row.category ? String(row.category) : "Produk Kantin",
    imageUrl: row.image_url ? String(row.image_url) : undefined,
    isNew: Number(row.is_new ?? 0) === 1,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

async function queryProductsList(executor: SqlExecutor): Promise<Product[]> {
  const res = await executor.execute(
    `SELECT id, name, price, stock, min_stock, category, image_url, is_new, created_at, updated_at
     FROM products
     ORDER BY created_at DESC, rowid ASC`
  );
  return res.rows.map(mapProductRow);
}

export async function listProductsDb(): Promise<Product[]> {
  const db = await getDb();
  return queryProductsList(db);
}

export async function getProductByIdDb(
  id: string
): Promise<Product | undefined> {
  const db = await getDb();
  const res = await db.execute({
    sql: `SELECT id, name, price, stock, min_stock, category, image_url, is_new, created_at, updated_at
          FROM products WHERE id = ? LIMIT 1`,
    args: [id],
  });
  return res.rows[0] ? mapProductRow(res.rows[0]) : undefined;
}

export async function createProductDb(
  input: ProductFormInput
): Promise<AddProductResult> {
  const errors = validateProductForm(input);
  if (
    errors.banner ||
    errors.name ||
    errors.price ||
    errors.stock ||
    errors.minStock
  ) {
    return { ok: false, errors };
  }

  const parsedPrice = parsePositiveRupiahInput(input.price);
  const parsedStock = parseNonNegativeIntegerInput(input.stock);
  const parsedMinStock = parseNonNegativeIntegerInput(input.minStock);
  const id = `prod-${crypto.randomUUID()}`;
  const now = new Date().toISOString();

  const newProduct: Product = {
    id,
    name: input.name.trim(),
    price: parsedPrice,
    stock: parsedStock,
    minStock: parsedMinStock,
    category: input.category?.trim() || "Produk Kantin",
    isNew: true,
    createdAt: now,
    updatedAt: now,
  };

  const db = await getDb();
  const tx = await db.transaction("write");
  try {
    await tx.execute("UPDATE products SET is_new = 0 WHERE is_new = 1");
    await tx.execute({
      sql: `INSERT INTO products (id, name, price, stock, min_stock, category, image_url, is_new, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, NULL, 1, ?, ?)`,
      args: [
        newProduct.id,
        newProduct.name,
        newProduct.price,
        newProduct.stock,
        newProduct.minStock,
        newProduct.category ?? "Produk Kantin",
        now,
        now,
      ],
    });
    const syncPayload = await bumpSyncVersion(
      tx,
      "products",
      "product_created"
    );
    const products = await queryProductsList(tx);
    await tx.commit();
    publishSyncEvent(syncPayload);
    return { ok: true, product: newProduct, products };
  } catch (err) {
    await tx.rollback().catch(() => undefined);
    throw err;
  } finally {
    tx.close();
  }
}

export async function updateProductDb(
  id: string,
  input: ProductUpdateInput
): Promise<UpdateProductResult> {
  const errors = validateProductEditForm(input);
  if (
    errors.banner ||
    errors.name ||
    errors.price ||
    errors.stock ||
    errors.minStock
  ) {
    return { ok: false, errors };
  }

  const db = await getDb();
  const tx = await db.transaction("write");
  try {
    const existingRes = await tx.execute({
      sql: `SELECT id, name, price, stock, min_stock, category, image_url, is_new, created_at, updated_at
            FROM products WHERE id = ? LIMIT 1`,
      args: [id],
    });
    const existingRow = existingRes.rows[0];
    if (!existingRow) {
      await tx.rollback().catch(() => undefined);
      return {
        ok: false,
        errors: { banner: "Produk tidak ditemukan di database." },
      };
    }

    const current = mapProductRow(existingRow);
    const now = new Date().toISOString();
    const parsedPrice = parsePositiveRupiahInput(input.price);
    const parsedMinStock = parseNonNegativeIntegerInput(input.minStock);
    const parsedStock =
      input.stock !== undefined
        ? parseNonNegativeIntegerInput(input.stock)
        : current.stock;
    const nextCategory =
      input.category?.trim() || current.category || "Produk Kantin";

    await tx.execute({
      sql: `UPDATE products
            SET name = ?, price = ?, min_stock = ?, stock = ?, category = ?, updated_at = ?
            WHERE id = ?`,
      args: [
        input.name.trim(),
        parsedPrice,
        parsedMinStock,
        parsedStock,
        nextCategory,
        now,
        id,
      ],
    });

    const syncPayload = await bumpSyncVersion(
      tx,
      "products",
      "product_updated"
    );
    const products = await queryProductsList(tx);
    await tx.commit();
    publishSyncEvent(syncPayload);

    const updatedProduct =
      products.find((p) => p.id === id) ?? {
        ...current,
        name: input.name.trim(),
        price: parsedPrice,
        minStock: parsedMinStock,
        stock: parsedStock,
        category: nextCategory,
        updatedAt: now,
      };

    return { ok: true, product: updatedProduct, products };
  } catch (err) {
    await tx.rollback().catch(() => undefined);
    throw err;
  } finally {
    tx.close();
  }
}
