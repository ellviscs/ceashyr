import crypto from "node:crypto";
import type { Row } from "@libsql/client";
import { normalizeMinStock } from "@/features/products/stock-status";
import {
  MAX_CONSIGNOR_NAME_LENGTH,
  MAX_PRODUCT_PRICE,
  parseNonNegativeIntegerInput,
  parsePositiveRupiahInput,
  validateProductEditForm,
  validateProductForm,
} from "@/lib/validators";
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
  AddProductResult,
  DeleteProductResult,
  Product,
  ProductFormInput,
  ProductOwnershipType,
  ProductUpdateInput,
  UpdateProductResult,
} from "@/types";

const MAX_IMAGE_URL_LENGTH = 450_000;
const SAFE_DATA_IMAGE_RE = /^data:image\/(webp|jpeg|jpg|png|gif);base64,[A-Za-z0-9+/=]+$/i;
const SAFE_HTTPS_IMAGE_RE = /^https:\/\/[^\s]+$/i;
const SAFE_LOCAL_IMAGE_RE = /^\/images\/[^\s]+$/i;

function validateAndNormalizeImageUrl(
  raw: string | null | undefined
):
  | { ok: true; value: string | null | undefined }
  | { ok: false; error: string } {
  if (raw === undefined) {
    return { ok: true, value: undefined };
  }
  if (raw === null) {
    return { ok: true, value: null };
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: true, value: null };
  }
  if (trimmed.length > MAX_IMAGE_URL_LENGTH) {
    return {
      ok: false,
      error:
        "Ukuran foto produk terlalu besar setelah dikompresi. Gunakan foto yang lebih ringan.",
    };
  }
  if (
    SAFE_DATA_IMAGE_RE.test(trimmed) ||
    SAFE_HTTPS_IMAGE_RE.test(trimmed) ||
    SAFE_LOCAL_IMAGE_RE.test(trimmed)
  ) {
    return { ok: true, value: trimmed };
  }
  return {
    ok: false,
    error: "Format foto produk tidak didukung. Gunakan JPG, PNG, atau WebP.",
  };
}

function validateAndNormalizeConsignorName(
  raw: string | null | undefined
):
  | { ok: true; value: string | null | undefined }
  | { ok: false; error: string } {
  if (raw === undefined) {
    return { ok: true, value: undefined };
  }
  if (raw === null) {
    return { ok: true, value: null };
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: true, value: null };
  }
  if (trimmed.length > MAX_CONSIGNOR_NAME_LENGTH) {
    return {
      ok: false,
      error: "Nama penitip maksimal 80 karakter.",
    };
  }
  return { ok: true, value: trimmed };
}

function validateAndNormalizeConsignorPrice(
  raw: string | null | undefined,
  ownershipType?: ProductOwnershipType
):
  | { ok: true; value: number | null | undefined }
  | { ok: false; error: string } {
  if (ownershipType === "own") {
    return { ok: true, value: null };
  }
  if (raw === undefined) {
    return { ok: true, value: undefined };
  }
  if (raw === null) {
    return { ok: true, value: null };
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: true, value: null };
  }
  const parsed = parsePositiveRupiahInput(trimmed);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return {
      ok: false,
      error: "Harga titipan (harga asli seller) harus lebih dari Rp 0.",
    };
  }
  if (parsed > MAX_PRODUCT_PRICE) {
    return {
      ok: false,
      error: "Harga titipan maksimal Rp 100.000.000.",
    };
  }
  return { ok: true, value: parsed };
}

function mapProductRow(row: Row): Product {
  const consignorName = row.consignor_name
    ? String(row.consignor_name)
    : undefined;
  const consignorPrice =
    row.consignor_price !== null && row.consignor_price !== undefined
      ? Number(row.consignor_price)
      : undefined;
  const ownershipType: ProductOwnershipType =
    consignorName || consignorPrice !== undefined ? "consignment" : "own";

  return {
    id: String(row.id),
    name: String(row.name),
    price: Number(row.price),
    stock: Number(row.stock),
    minStock:
      ownershipType === "consignment"
        ? 0
        : normalizeMinStock(
            row.min_stock === null || row.min_stock === undefined
              ? undefined
              : Number(row.min_stock)
          ),
    category: row.category ? String(row.category) : "Produk Kantin",
    imageUrl: row.image_url ? String(row.image_url) : undefined,
    ownershipType,
    consignorName,
    consignorPrice,
    isNew: Number(row.is_new ?? 0) === 1,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

async function queryProductsList(executor: SqlExecutor): Promise<Product[]> {
  const res = await executor.execute(
    `SELECT id, name, price, stock, min_stock, category, image_url, consignor_name, consignor_price, is_new, created_at, updated_at
     FROM products
     WHERE deleted_at IS NULL
     ORDER BY created_at DESC, rowid ASC`
  );
  return res.rows.map(mapProductRow);
}

export async function listProductsDb(): Promise<Product[]> {
  const cached = await cacheGet<Product[]>("products:list");
  if (cached) {
    return cached;
  }

  const db = await getDb();
  const products = await queryProductsList(db);
  await cacheSet("products:list", products, {
    ttl: 120,
    tags: [CACHE_TAGS.PRODUCTS],
    name: "products-list",
  });
  return products;
}

export async function getProductByIdDb(
  id: string
): Promise<Product | undefined> {
  const db = await getDb();
  const res = await db.execute({
    sql: `SELECT id, name, price, stock, min_stock, category, image_url, consignor_name, consignor_price, is_new, created_at, updated_at
          FROM products WHERE id = ? AND deleted_at IS NULL LIMIT 1`,
    args: [id],
  });
  return res.rows[0] ? mapProductRow(res.rows[0]) : undefined;
}

export async function createProductDb(
  input: ProductFormInput
): Promise<AddProductResult> {
  const errors = validateProductForm(input);
  const imgCheck = validateAndNormalizeImageUrl(input.imageUrl);
  if (!imgCheck.ok) {
    errors.imageUrl = imgCheck.error;
  }
  const consignorInput =
    input.ownershipType === "own" ? null : input.consignorName;
  const consignorCheck = validateAndNormalizeConsignorName(consignorInput);
  if (!consignorCheck.ok) {
    errors.consignorName = consignorCheck.error;
  }
  const consignorPriceCheck = validateAndNormalizeConsignorPrice(
    input.consignorPrice,
    input.ownershipType
  );
  if (!consignorPriceCheck.ok) {
    errors.consignorPrice = consignorPriceCheck.error;
  }
  if (
    errors.banner ||
    errors.name ||
    errors.price ||
    errors.stock ||
    errors.minStock ||
    errors.imageUrl ||
    errors.consignorName ||
    errors.consignorPrice ||
    !imgCheck.ok ||
    !consignorCheck.ok ||
    !consignorPriceCheck.ok
  ) {
    return { ok: false, errors };
  }

  const parsedPrice = parsePositiveRupiahInput(input.price);
  const parsedStock = parseNonNegativeIntegerInput(input.stock);
  const id = `prod-${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  const normalizedImageUrl = imgCheck.value ?? null;
  const normalizedConsignorName = consignorCheck.value ?? null;
  const normalizedConsignorPrice = consignorPriceCheck.value ?? null;
  const ownershipType: ProductOwnershipType =
    input.ownershipType === "consignment" ||
    normalizedConsignorName ||
    normalizedConsignorPrice !== null
      ? "consignment"
      : "own";
  const parsedMinStock =
    ownershipType === "consignment"
      ? 0
      : parseNonNegativeIntegerInput(input.minStock);

  const newProduct: Product = {
    id,
    name: input.name.trim(),
    price: parsedPrice,
    stock: parsedStock,
    minStock: parsedMinStock,
    category: input.category?.trim() || "Produk Kantin",
    imageUrl: normalizedImageUrl ?? undefined,
    ownershipType,
    consignorName: normalizedConsignorName ?? undefined,
    consignorPrice: normalizedConsignorPrice ?? undefined,
    isNew: true,
    createdAt: now,
    updatedAt: now,
  };

  const db = await getDb();
  const tx = await db.transaction("write");
  try {
    await tx.execute("UPDATE products SET is_new = 0 WHERE is_new = 1");
    await tx.execute({
      sql: `INSERT INTO products (id, name, price, stock, min_stock, category, image_url, consignor_name, consignor_price, is_new, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
      args: [
        newProduct.id,
        newProduct.name,
        newProduct.price,
        newProduct.stock,
        newProduct.minStock,
        newProduct.category ?? "Produk Kantin",
        normalizedImageUrl,
        normalizedConsignorName,
        normalizedConsignorPrice,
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
    await cacheExpireTags([CACHE_TAGS.PRODUCTS, CACHE_TAGS.SYNC]);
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
  const imgCheck = validateAndNormalizeImageUrl(input.imageUrl);
  if (!imgCheck.ok) {
    errors.imageUrl = imgCheck.error;
  }
  const consignorInput =
    input.ownershipType === "own" ? null : input.consignorName;
  const consignorCheck = validateAndNormalizeConsignorName(consignorInput);
  if (!consignorCheck.ok) {
    errors.consignorName = consignorCheck.error;
  }
  const consignorPriceCheck = validateAndNormalizeConsignorPrice(
    input.consignorPrice,
    input.ownershipType
  );
  if (!consignorPriceCheck.ok) {
    errors.consignorPrice = consignorPriceCheck.error;
  }
  if (
    errors.banner ||
    errors.name ||
    errors.price ||
    errors.stock ||
    errors.minStock ||
    errors.imageUrl ||
    errors.consignorName ||
    errors.consignorPrice ||
    !imgCheck.ok ||
    !consignorCheck.ok ||
    !consignorPriceCheck.ok
  ) {
    return { ok: false, errors };
  }

  const db = await getDb();
  const tx = await db.transaction("write");
  try {
    const existingRes = await tx.execute({
      sql: `SELECT id, name, price, stock, min_stock, category, image_url, consignor_name, consignor_price, is_new, created_at, updated_at
            FROM products WHERE id = ? AND deleted_at IS NULL LIMIT 1`,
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
    const parsedStock =
      input.stock !== undefined
        ? parseNonNegativeIntegerInput(input.stock)
        : current.stock;
    const nextCategory =
      input.category?.trim() || current.category || "Produk Kantin";
    const nextImageUrl =
      imgCheck.value === undefined
        ? (current.imageUrl ?? null)
        : imgCheck.value;
    const nextConsignorName =
      consignorCheck.value === undefined
        ? (current.consignorName ?? null)
        : consignorCheck.value;
    const nextConsignorPrice =
      consignorPriceCheck.value === undefined
        ? (current.consignorPrice ?? null)
        : consignorPriceCheck.value;
    const nextOwnershipType: ProductOwnershipType =
      input.ownershipType === "consignment" ||
      nextConsignorName ||
      nextConsignorPrice !== null
        ? "consignment"
        : "own";
    const parsedMinStock =
      nextOwnershipType === "consignment"
        ? 0
        : parseNonNegativeIntegerInput(input.minStock);

    await tx.execute({
      sql: `UPDATE products
            SET name = ?, price = ?, min_stock = ?, stock = ?, category = ?, image_url = ?, consignor_name = ?, consignor_price = ?, updated_at = ?
            WHERE id = ?`,
      args: [
        input.name.trim(),
        parsedPrice,
        parsedMinStock,
        parsedStock,
        nextCategory,
        nextImageUrl,
        nextConsignorName,
        nextConsignorPrice,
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
    await cacheExpireTags([CACHE_TAGS.PRODUCTS, CACHE_TAGS.SYNC]);

    const updatedProduct =
      products.find((p) => p.id === id) ?? {
        ...current,
        name: input.name.trim(),
        price: parsedPrice,
        minStock: parsedMinStock,
        stock: parsedStock,
        category: nextCategory,
        imageUrl: nextImageUrl ?? undefined,
        ownershipType: nextOwnershipType,
        consignorName: nextConsignorName ?? undefined,
        consignorPrice: nextConsignorPrice ?? undefined,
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

export async function deleteProductDb(
  id: string
): Promise<DeleteProductResult> {
  const db = await getDb();
  const tx = await db.transaction("write");
  try {
    const existingRes = await tx.execute({
      sql: `SELECT id FROM products WHERE id = ? AND deleted_at IS NULL LIMIT 1`,
      args: [id],
    });
    if (!existingRes.rows[0]) {
      await tx.rollback().catch(() => undefined);
      return { ok: false, error: "Produk tidak ditemukan." };
    }

    const now = new Date().toISOString();
    await tx.execute({
      sql: `UPDATE products SET deleted_at = ?, is_new = 0, updated_at = ? WHERE id = ?`,
      args: [now, now, id],
    });

    const syncPayload = await bumpSyncVersion(
      tx,
      "products",
      "product_deleted"
    );
    const products = await queryProductsList(tx);
    await tx.commit();
    publishSyncEvent(syncPayload);
    await cacheExpireTags([CACHE_TAGS.PRODUCTS, CACHE_TAGS.SYNC]);

    return { ok: true, deletedId: id, products };
  } catch (err) {
    await tx.rollback().catch(() => undefined);
    throw err;
  } finally {
    tx.close();
  }
}
