import { SEED_PRODUCTS } from "@/constants/seed-data";
import {
  isConsignmentProduct,
  normalizeMinStock,
} from "@/features/products/stock-status";
import { STORAGE_KEYS } from "@/lib/storage/storage-keys";
import {
  parseNonNegativeIntegerInput,
  parsePositiveRupiahInput,
  validateProductEditForm,
  validateProductForm,
} from "@/lib/validators";
import type { ProductRepository } from "@/services/contracts";
import type {
  AddProductResult,
  DeleteProductResult,
  Product,
  ProductFormInput,
  ProductOwnershipType,
  ProductUpdateInput,
  UpdateProductResult,
} from "@/types";
import { createId, readJson, writeJson } from "./storage-client";

function withNormalizedMinStock(product: Product): Product {
  const isConsignment = isConsignmentProduct(product);
  return {
    ...product,
    ownershipType: isConsignment ? "consignment" : "own",
    minStock: isConsignment ? 0 : normalizeMinStock(product.minStock),
  };
}

export function getProductsSync(): Product[] {
  const stored = readJson<Product[] | null>(STORAGE_KEYS.PRODUCTS, null);
  if (!stored || stored.length === 0) {
    const seeded = SEED_PRODUCTS.map(withNormalizedMinStock);
    writeJson(STORAGE_KEYS.PRODUCTS, seeded);
    return seeded;
  }
  return stored.map(withNormalizedMinStock);
}

export function getProductByIdSync(id: string): Product | undefined {
  return getProductsSync().find((p) => p.id === id);
}

export function addProductSync(input: ProductFormInput): AddProductResult {
  const errors = validateProductForm(input);
  if (
    errors.banner ||
    errors.name ||
    errors.price ||
    errors.stock ||
    errors.minStock ||
    errors.consignorName ||
    errors.consignorPrice
  ) {
    return { ok: false, errors };
  }

  const now = new Date().toISOString();
  const parsedPrice = parsePositiveRupiahInput(input.price);
  const parsedStock = parseNonNegativeIntegerInput(input.stock);
  const isOwn = input.ownershipType === "own";
  const trimmedConsignor = isOwn
    ? undefined
    : input.consignorName?.trim() || undefined;
  const parsedConsignorPrice =
    !isOwn && input.consignorPrice?.trim()
      ? parsePositiveRupiahInput(input.consignorPrice)
      : undefined;
  const validConsignorPrice =
    parsedConsignorPrice !== undefined &&
    Number.isFinite(parsedConsignorPrice) &&
    parsedConsignorPrice > 0
      ? parsedConsignorPrice
      : undefined;
  const ownershipType: ProductOwnershipType =
    input.ownershipType === "consignment" ||
    trimmedConsignor ||
    validConsignorPrice !== undefined
      ? "consignment"
      : "own";
  const parsedMinStock =
    ownershipType === "consignment"
      ? 0
      : parseNonNegativeIntegerInput(input.minStock);

  const current = getProductsSync().map((p) => ({ ...p, isNew: false }));
  const newProduct: Product = {
    id: createId("prod"),
    name: input.name.trim(),
    price: parsedPrice,
    stock: parsedStock,
    minStock: parsedMinStock,
    category: input.category?.trim() || "Produk Kantin",
    imageUrl: input.imageUrl?.trim() || undefined,
    ownershipType,
    consignorName: trimmedConsignor,
    consignorPrice: validConsignorPrice,
    isNew: true,
    createdAt: now,
    updatedAt: now,
  };

  // Taruh produk baru di awal daftar (mengikuti Figma 1390:5212)
  const updated = [newProduct, ...current];
  writeJson(STORAGE_KEYS.PRODUCTS, updated);
  return { ok: true, product: newProduct, products: updated };
}

/**
 * Memperbarui data produk (nama, harga, stok minimum, dan stok opsional) ke database lokal.
 * Catatan US-02: Riwayat transaksi lama tidak diubah karena setiap transaksi menyimpan snapshot harga saat transaksi terjadi.
 */
export function updateProductSync(
  id: string,
  input: ProductUpdateInput
): UpdateProductResult {
  const errors = validateProductEditForm(input);
  if (
    errors.banner ||
    errors.name ||
    errors.price ||
    errors.stock ||
    errors.minStock ||
    errors.consignorName ||
    errors.consignorPrice
  ) {
    return { ok: false, errors };
  }

  const current = getProductsSync();
  const target = current.find((p) => p.id === id);
  if (!target) {
    return {
      ok: false,
      errors: { banner: "Produk tidak ditemukan di database." },
    };
  }

  const now = new Date().toISOString();
  const parsedPrice = parsePositiveRupiahInput(input.price);
  const parsedStock =
    input.stock !== undefined
      ? parseNonNegativeIntegerInput(input.stock)
      : target.stock;
  const nextConsignor =
    input.ownershipType === "own"
      ? undefined
      : input.consignorName === null
        ? undefined
        : input.consignorName !== undefined
          ? input.consignorName.trim() || undefined
          : target.consignorName;
  let nextConsignorPrice = target.consignorPrice;
  if (input.ownershipType === "own" || input.consignorPrice === null) {
    nextConsignorPrice = undefined;
  } else if (input.consignorPrice !== undefined) {
    const parsedCP = parsePositiveRupiahInput(input.consignorPrice);
    nextConsignorPrice =
      Number.isFinite(parsedCP) && parsedCP > 0 ? parsedCP : undefined;
  }
  const nextOwnershipType: ProductOwnershipType =
    input.ownershipType === "consignment" ||
    nextConsignor ||
    nextConsignorPrice !== undefined
      ? "consignment"
      : "own";
  const parsedMinStock =
    nextOwnershipType === "consignment"
      ? 0
      : parseNonNegativeIntegerInput(input.minStock);

  const updatedProduct: Product = {
    ...target,
    name: input.name.trim(),
    price: parsedPrice,
    minStock: parsedMinStock,
    stock: parsedStock,
    category: input.category?.trim() || target.category || "Produk Kantin",
    imageUrl:
      input.imageUrl === undefined
        ? target.imageUrl
        : input.imageUrl?.trim() || undefined,
    ownershipType: nextOwnershipType,
    consignorName: nextConsignor,
    consignorPrice: nextConsignorPrice,
    updatedAt: now,
  };

  const updatedProducts = current.map((p) =>
    p.id === id ? updatedProduct : p
  );
  writeJson(STORAGE_KEYS.PRODUCTS, updatedProducts);
  return { ok: true, product: updatedProduct, products: updatedProducts };
}

export function deleteProductSync(id: string): DeleteProductResult {
  const current = getProductsSync();
  const exists = current.some((p) => p.id === id);
  if (!exists) {
    return { ok: false, error: "Produk tidak ditemukan." };
  }
  const updated = current.filter((p) => p.id !== id);
  writeJson(STORAGE_KEYS.PRODUCTS, updated);
  return { ok: true, deletedId: id, products: updated };
}

/**
 * Implementasi ProductRepository berbasis localStorage.
 */
export const localProductRepository: ProductRepository = {
  async list() {
    return getProductsSync();
  },
  async getById(id) {
    return getProductByIdSync(id);
  },
  async create(input) {
    return addProductSync(input);
  },
  async update(id, input) {
    return updateProductSync(id, input);
  },
  async remove(id) {
    return deleteProductSync(id);
  },
};
