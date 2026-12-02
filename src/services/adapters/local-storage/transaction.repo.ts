import { SEED_TRANSACTIONS } from "@/constants/seed-data";
import { STORAGE_KEYS } from "@/lib/storage/storage-keys";
import type { TransactionRepository } from "@/services/contracts";
import type {
  CartItem,
  ClosingStockRecordItem,
  CreateTransactionResult,
  DailyClosingInput,
  DailyClosingResult,
  Transaction,
  UpdateTransactionInput,
  UpdateTransactionResult,
} from "@/types";
import { getProductsSync } from "./product.repo";
import { createId, readJson, writeJson } from "./storage-client";

export function getTransactionsSync(): Transaction[] {
  const stored = readJson<Transaction[] | null>(
    STORAGE_KEYS.TRANSACTIONS,
    null
  );
  if (!stored) {
    writeJson(STORAGE_KEYS.TRANSACTIONS, SEED_TRANSACTIONS);
    return [...SEED_TRANSACTIONS];
  }
  return stored;
}

export function getDailyClosingSync(dateKey: string): Transaction | null {
  const existing = getTransactionsSync().find(
    (t) => t.recordingMode === "closing_stock" && t.closingDateKey === dateKey
  );
  return existing ?? null;
}

export function createTransactionSync(
  items: CartItem[],
  cashierEmail = "kasir@gmail.com"
): CreateTransactionResult {
  const validItems = items.filter((item) => item.qty > 0);
  if (validItems.length === 0) {
    return { ok: false, error: "Keranjang transaksi masih kosong." };
  }

  const products = getProductsSync();
  for (const item of validItems) {
    const product = products.find((p) => p.id === item.productId);
    if (!product) {
      return { ok: false, error: `Produk '${item.name}' tidak ditemukan.` };
    }
    if (product.stock < item.qty) {
      return {
        ok: false,
        error: `Stok '${product.name}' tidak mencukupi (tersisa ${product.stock}).`,
      };
    }
  }

  const now = new Date().toISOString();
  const existingTransactions = getTransactionsSync();
  const nextNumber = existingTransactions.length;
  const code = `TRX-${String(nextNumber).padStart(4, "0")}`;

  const normalizedItems: CartItem[] = validItems.map((item) => ({
    ...item,
    subtotal: item.unitPrice * item.qty,
  }));

  const totalItems = normalizedItems.reduce((sum, item) => sum + item.qty, 0);
  const totalAmount = normalizedItems.reduce(
    (sum, item) => sum + item.subtotal,
    0
  );

  const transaction: Transaction = {
    id: createId("trx"),
    code,
    items: normalizedItems,
    totalItems,
    totalAmount,
    cashierEmail,
    createdAt: now,
    recordingMode: "per_sale",
  };

  // US-06: Kurangi stok produk otomatis sebesar jumlah terjual
  const updatedProducts = products.map((product) => {
    const sold = normalizedItems.find((item) => item.productId === product.id);
    if (!sold) return product;
    return {
      ...product,
      stock: Math.max(0, product.stock - sold.qty),
      updatedAt: now,
    };
  });

  writeJson(STORAGE_KEYS.PRODUCTS, updatedProducts);
  writeJson(STORAGE_KEYS.TRANSACTIONS, [transaction, ...existingTransactions]);

  return { ok: true, transaction, products: updatedProducts };
}

/**
 * Mencatat penjualan harian berdasarkan selisih stok sistem dan sisa stok hari ini
 * (dicatat sekali sebelum toko ditutup).
 */
export function recordDailyClosingSync(
  input: DailyClosingInput
): DailyClosingResult {
  const { dateKey, items, cashierEmail = "kasir@gmail.com" } = input;

  if (getDailyClosingSync(dateKey)) {
    return {
      ok: false,
      error:
        "Penjualan untuk hari ini sudah dicatat sebelum tutup toko. Pencatatan hanya dilakukan 1 kali per hari.",
    };
  }

  const products = getProductsSync();
  const inputMap = new Map(items.map((item) => [item.productId, item]));

  for (const item of items) {
    const product = products.find((p) => p.id === item.productId);
    if (!product) {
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
      return {
        ok: false,
        error: `Sisa stok '${product.name}' harus berupa bilangan bulat minimal 0.`,
      };
    }
    if (item.remainingStock > product.stock) {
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
    return {
      ok: false,
      error:
        "Belum ada produk terjual (semua sisa stok masih sama dengan stok di sistem). Ubah sisa stok fisik minimal 1 produk sebelum menutup toko.",
    };
  }

  const now = new Date().toISOString();
  const existingTransactions = getTransactionsSync();
  const nextNumber = existingTransactions.length;
  const code = `TRX-${String(nextNumber).padStart(4, "0")}`;

  const totalItems = soldItems.reduce((sum, item) => sum + item.qty, 0);
  const totalAmount = soldItems.reduce((sum, item) => sum + item.subtotal, 0);

  const transaction: Transaction = {
    id: createId("trx"),
    code,
    items: soldItems,
    totalItems,
    totalAmount,
    cashierEmail,
    createdAt: now,
    recordingMode: "closing_stock",
    closingDateKey: dateKey,
    closingItems,
  };

  // US-06: Perbarui stok produk menjadi sisa stok fisik saat tutup toko
  const updatedProducts = products.map((product) => {
    const entry = inputMap.get(product.id);
    if (!entry) return product;
    return {
      ...product,
      stock: entry.remainingStock,
      updatedAt: now,
    };
  });

  writeJson(STORAGE_KEYS.PRODUCTS, updatedProducts);
  writeJson(STORAGE_KEYS.TRANSACTIONS, [transaction, ...existingTransactions]);

  return { ok: true, transaction, products: updatedProducts };
}

export function updateTransactionSync(
  id: string,
  input: UpdateTransactionInput
): UpdateTransactionResult {
  const transactions = getTransactionsSync();
  const target = transactions.find((t) => t.id === id);
  if (!target) {
    return { ok: false, error: "Catatan transaksi tidak ditemukan." };
  }

  const targetMode = target.recordingMode ?? "per_sale";
  if (targetMode !== input.recordingMode) {
    return { ok: false, error: "Mode pencatatan transaksi tidak sesuai." };
  }

  const products = getProductsSync();
  const productMap = new Map(products.map((p) => [p.id, p]));
  const stockDeltas = new Map<string, number>();

  let nextClosingItems: ClosingStockRecordItem[] | undefined;
  let nextSoldItems: CartItem[] = [];

  if (input.recordingMode === "closing_stock") {
    const inputMap = new Map(
      input.items.map((item) => [item.productId, item.remainingStock])
    );
    const existingList = target.closingItems ?? [];
    const seenIds = new Set<string>();
    const closingList: ClosingStockRecordItem[] = [];

    for (const existing of existingList) {
      seenIds.add(existing.productId);
      const nextRemaining = inputMap.has(existing.productId)
        ? inputMap.get(existing.productId)!
        : existing.remainingStock;
      if (
        !Number.isInteger(nextRemaining) ||
        nextRemaining < 0 ||
        nextRemaining > existing.openingStock
      ) {
        return {
          ok: false,
          error: `Sisa stok '${existing.name}' harus antara 0 s.d. ${existing.openingStock}.`,
        };
      }
      const newSoldQty = Math.max(0, existing.openingStock - nextRemaining);
      const delta = existing.soldQty - newSoldQty;
      if (delta !== 0) stockDeltas.set(existing.productId, delta);
      closingList.push({
        ...existing,
        remainingStock: nextRemaining,
        soldQty: newSoldQty,
        subtotal: newSoldQty * existing.unitPrice,
      });
    }

    for (const product of products) {
      if (seenIds.has(product.id)) continue;
      const nextRemaining = inputMap.has(product.id)
        ? inputMap.get(product.id)!
        : product.stock;
      if (
        !Number.isInteger(nextRemaining) ||
        nextRemaining < 0 ||
        nextRemaining > product.stock
      ) {
        return {
          ok: false,
          error: `Sisa stok '${product.name}' harus antara 0 s.d. ${product.stock}.`,
        };
      }
      const newSoldQty = Math.max(0, product.stock - nextRemaining);
      if (newSoldQty > 0) stockDeltas.set(product.id, -newSoldQty);
      closingList.push({
        productId: product.id,
        name: product.name,
        unitPrice: product.price,
        openingStock: product.stock,
        remainingStock: nextRemaining,
        soldQty: newSoldQty,
        subtotal: newSoldQty * product.price,
      });
    }

    nextSoldItems = closingList
      .filter((i) => i.soldQty > 0)
      .map((i) => ({
        productId: i.productId,
        name: i.name,
        unitPrice: i.unitPrice,
        qty: i.soldQty,
        subtotal: i.subtotal,
      }));
    if (nextSoldItems.length === 0) {
      return {
        ok: false,
        error: "Minimal 1 produk harus memiliki jumlah terjual lebih dari 0.",
      };
    }
    nextClosingItems = closingList;
  } else {
    const inputMap = new Map(input.items.map((i) => [i.productId, i.qty]));
    const seenIds = new Set<string>();

    for (const existing of target.items) {
      seenIds.add(existing.productId);
      const nextQty = inputMap.has(existing.productId)
        ? inputMap.get(existing.productId)!
        : existing.qty;
      if (!Number.isInteger(nextQty) || nextQty < 0) {
        return {
          ok: false,
          error: `Jumlah '${existing.name}' harus berupa bilangan bulat minimal 0.`,
        };
      }
      const delta = existing.qty - nextQty;
      if (delta !== 0) stockDeltas.set(existing.productId, delta);
      if (nextQty > 0) {
        nextSoldItems.push({
          ...existing,
          qty: nextQty,
          subtotal: nextQty * existing.unitPrice,
        });
      }
    }

    for (const entry of input.items) {
      if (seenIds.has(entry.productId) || entry.qty <= 0) continue;
      const product = productMap.get(entry.productId);
      if (!product) continue;
      stockDeltas.set(entry.productId, -entry.qty);
      nextSoldItems.push({
        productId: product.id,
        name: product.name,
        unitPrice: product.price,
        qty: entry.qty,
        subtotal: entry.qty * product.price,
      });
    }

    if (nextSoldItems.length === 0) {
      return {
        ok: false,
        error: "Minimal 1 item transaksi harus memiliki jumlah lebih dari 0.",
      };
    }
  }

  for (const [productId, delta] of stockDeltas.entries()) {
    const product = productMap.get(productId);
    if (!product) continue;
    if (product.stock + delta < 0) {
      return {
        ok: false,
        error: `Stok '${product.name}' saat ini (${product.stock}) tidak mencukupi untuk menambah penjualan sebanyak ${-delta} pcs.`,
      };
    }
  }

  const now = new Date().toISOString();
  const updatedProducts = products.map((product) => {
    const delta = stockDeltas.get(product.id);
    if (!delta) return product;
    return {
      ...product,
      stock: Math.max(0, product.stock + delta),
      updatedAt: now,
    };
  });

  const updatedTransaction: Transaction = {
    ...target,
    items: nextSoldItems,
    closingItems: nextClosingItems,
    totalItems: nextSoldItems.reduce((sum, i) => sum + i.qty, 0),
    totalAmount: nextSoldItems.reduce((sum, i) => sum + i.subtotal, 0),
  };

  writeJson(STORAGE_KEYS.PRODUCTS, updatedProducts);
  writeJson(
    STORAGE_KEYS.TRANSACTIONS,
    transactions.map((t) => (t.id === id ? updatedTransaction : t))
  );

  return {
    ok: true,
    transaction: updatedTransaction,
    products: updatedProducts,
  };
}

/**
 * Implementasi TransactionRepository berbasis localStorage.
 */
export const localTransactionRepository: TransactionRepository = {
  async list() {
    return getTransactionsSync();
  },
  async create(items, cashierEmail = "kasir@gmail.com") {
    return createTransactionSync(items, cashierEmail);
  },
  async getDailyClosing(dateKey) {
    return getDailyClosingSync(dateKey);
  },
  async recordDailyClosing(input) {
    return recordDailyClosingSync(input);
  },
  async update(id, input) {
    return updateTransactionSync(id, input);
  },
};
