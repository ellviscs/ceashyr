import {
  clearOperationalCaches,
  enqueueMutation,
  flushOfflineQueue,
  isNetworkError,
  isRetryableHttpStatus,
  readDebtsCache,
  readIncomingGoodsCache,
  readMutationQueue,
  readProductsCache,
  readSessionCache,
  readSettingsCache,
  readTransactionsCache,
  writeDebtsCache,
  writeIncomingGoodsCache,
  writeMutationQueue,
  writeProductsCache,
  writeSessionCache,
  writeSettingsCache,
  writeTransactionsCache,
} from "@/lib/offline-sync";
import {
  MAX_PRODUCT_STOCK,
  parseNonNegativeIntegerInput,
  parsePositiveRupiahInput,
  validateDebtForm,
  validateIncomingGoodsForm,
  validateProductEditForm,
  validateProductForm,
} from "@/lib/validators";
import type { DataProvider } from "@/services/contracts";
import type {
  AddProductResult,
  AppSettings,
  CartItem,
  ClosingStockRecordItem,
  CreateDebtResult,
  CreateIncomingGoodsResult,
  CreateTransactionResult,
  CustomerDebtRecord,
  DailyClosingInput,
  DailyClosingResult,
  DebtFormInput,
  DeleteProductResult,
  IncomingGoodsFormInput,
  IncomingGoodsRecord,
  LoginResult,
  MarkDebtPaidResult,
  Product,
  ProductFormInput,
  ProductOwnershipType,
  ProductUpdateInput,
  RegisterResult,
  SessionState,
  Transaction,
  UpdateProductResult,
  UpdateSettingsInput,
  UpdateSettingsResult,
  UpdateTransactionInput,
  UpdateTransactionResult,
  UserAccount,
  UserRole,
} from "@/types";

const BROADCAST_CHANNEL_NAME = "ceashyr-sync";
const API_TIMEOUT_MS = 12000;

class NetworkRetryError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "NetworkRetryError";
  }
}

function isBrowserOffline(): boolean {
  return typeof navigator !== "undefined" && navigator.onLine === false;
}

export function broadcastClientSync(
  scope: "products" | "transactions" | "all"
): void {
  if (typeof window === "undefined" || typeof BroadcastChannel === "undefined") {
    return;
  }
  try {
    const channel = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
    channel.postMessage({ scope, timestamp: Date.now() });
    channel.close();
  } catch {
    // Abaikan error BroadcastChannel
  }
}

async function apiJson<T>(
  url: string,
  init?: RequestInit
): Promise<{
  status: number;
  ok: boolean;
  data: T;
}> {
  if (isBrowserOffline()) {
    throw new NetworkRetryError("Browser offline");
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), API_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      credentials: "same-origin",
      cache: "no-store",
      signal: controller.signal,
      ...init,
      headers: {
        ...(init?.body ? { "Content-Type": "application/json" } : {}),
        ...(init?.headers ?? {}),
      },
    });

    if (isRetryableHttpStatus(response.status)) {
      throw new NetworkRetryError(`HTTP ${response.status}`);
    }

    const data = (await response.json()) as T;
    return { status: response.status, ok: response.ok, data };
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function flushAllOfflineQueues(): Promise<number> {
  return flushOfflineQueue();
}

async function ensureQueueFlushedIfOnline(): Promise<boolean> {
  const hasPending = readMutationQueue().length > 0;
  if (!hasPending) return false;
  if (isBrowserOffline()) return true;

  await flushOfflineQueue();
  return readMutationQueue().length > 0;
}

function createOptimisticProduct(input: ProductFormInput): Product {
  const now = new Date().toISOString();
  const trimmedName = input.name.trim();
  const isOwn = input.ownershipType === "own";
  const trimmedConsignor = isOwn ? undefined : input.consignorName?.trim() || undefined;
  const parsedConsignorPrice =
    !isOwn && input.consignorPrice?.trim()
      ? parsePositiveRupiahInput(input.consignorPrice)
      : undefined;
  const trimmedImage = input.imageUrl?.trim();
  const ownershipType: ProductOwnershipType =
    input.ownershipType === "consignment" ||
    trimmedConsignor ||
    parsedConsignorPrice !== undefined
      ? "consignment"
      : "own";

  return {
    id: `offline-prod-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: trimmedName,
    price: parsePositiveRupiahInput(input.price),
    stock: parseNonNegativeIntegerInput(input.stock),
    minStock:
      ownershipType === "consignment"
        ? 0
        : parseNonNegativeIntegerInput(input.minStock),
    category: input.category?.trim() || "Produk Kantin",
    imageUrl: trimmedImage || undefined,
    ownershipType,
    consignorName: trimmedConsignor,
    consignorPrice:
      parsedConsignorPrice !== undefined && Number.isFinite(parsedConsignorPrice)
        ? parsedConsignorPrice
        : undefined,
    isNew: true,
    createdAt: now,
    updatedAt: now,
  };
}

function queueOfflineProductCreate(input: ProductFormInput): AddProductResult {
  const errors = validateProductForm(input);
  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  const cached = readProductsCache();
  const normalizedName = input.name.trim().toLowerCase();
  if (cached.some((p) => p.name.trim().toLowerCase() === normalizedName)) {
    return {
      ok: false,
      errors: {
        name: "Nama produk sudah terdaftar.",
        banner: "Gunakan nama produk lain atau edit produk yang sudah ada.",
      },
    };
  }

  const product = createOptimisticProduct(input);
  const nextProducts = [product, ...cached];
  writeProductsCache(nextProducts);

  enqueueMutation({
    id: `mut-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    kind: "product_create",
    createdAt: product.createdAt,
    tempId: product.id,
    payload: input,
  });
  broadcastClientSync("products");

  return { ok: true, product, products: nextProducts };
}

function queueOfflineProductUpdate(
  id: string,
  input: ProductUpdateInput
): UpdateProductResult {
  const errors = validateProductEditForm(input);
  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  const cached = readProductsCache();
  const targetIndex = cached.findIndex((p) => p.id === id);
  if (targetIndex === -1) {
    return {
      ok: false,
      errors: { banner: "Produk tidak ditemukan di data tersimpan." },
    };
  }

  const current = cached[targetIndex];
  const normalizedName = input.name.trim().toLowerCase();
  if (
    cached.some(
      (p) => p.id !== id && p.name.trim().toLowerCase() === normalizedName
    )
  ) {
    return {
      ok: false,
      errors: {
        name: "Nama produk sudah digunakan produk lain.",
        banner: "Perubahan ditolak karena nama produk duplikat.",
      },
    };
  }

  const nextImageUrl =
    input.imageUrl === null
      ? undefined
      : input.imageUrl !== undefined
        ? input.imageUrl.trim() || undefined
        : current.imageUrl;

  const nextConsignor =
    input.ownershipType === "own"
      ? undefined
      : input.consignorName === null
        ? undefined
        : input.consignorName !== undefined
          ? input.consignorName.trim() || undefined
          : current.consignorName;

  let nextConsignorPrice = current.consignorPrice;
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

  const updated: Product = {
    ...current,
    name: input.name.trim(),
    price: parsePositiveRupiahInput(input.price),
    minStock:
      nextOwnershipType === "consignment"
        ? 0
        : parseNonNegativeIntegerInput(input.minStock),
    stock:
      input.stock !== undefined
        ? parseNonNegativeIntegerInput(input.stock)
        : current.stock,
    category: input.category?.trim() || current.category,
    imageUrl: nextImageUrl,
    ownershipType: nextOwnershipType,
    consignorName: nextConsignor,
    consignorPrice: nextConsignorPrice,
    updatedAt: new Date().toISOString(),
  };

  const nextProducts = cached.map((p) => (p.id === id ? updated : p));
  writeProductsCache(nextProducts);

  enqueueMutation({
    id: `mut-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    kind: "product_update",
    createdAt: updated.updatedAt,
    productId: id,
    payload: input,
  });
  broadcastClientSync("products");

  return { ok: true, product: updated, products: nextProducts };
}

function queueOfflineProductDelete(id: string): DeleteProductResult {
  const cached = readProductsCache();
  const nextProducts = cached.filter((p) => p.id !== id);
  writeProductsCache(nextProducts);

  if (id.startsWith("offline-prod-")) {
    const filteredQueue = readMutationQueue().filter(
      (item) =>
        !(item.kind === "product_create" && item.tempId === id) &&
        !(item.kind === "product_update" && item.productId === id)
    );
    writeMutationQueue(filteredQueue);
  } else {
    enqueueMutation({
      id: `mut-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      kind: "product_delete",
      createdAt: new Date().toISOString(),
      productId: id,
    });
  }

  broadcastClientSync("products");
  return { ok: true, deletedId: id, products: nextProducts };
}

function queueOfflineTransaction(
  items: CartItem[],
  cashierEmail?: string
): CreateTransactionResult {
  if (!items || items.length === 0) {
    return { ok: false, error: "Pilih minimal 1 produk sebelum menyimpan." };
  }

  const cachedProducts = readProductsCache();
  const productMap = new Map(cachedProducts.map((p) => [p.id, p]));

  for (const item of items) {
    const product = productMap.get(item.productId);
    if (product && item.qty > product.stock) {
      return {
        ok: false,
        error: `Stok ${product.name} tidak mencukupi (tersisa ${product.stock}).`,
      };
    }
  }

  const now = new Date().toISOString();
  const nextProducts = cachedProducts.map((product) => {
    const sold = items.find((i) => i.productId === product.id);
    if (!sold) return product;
    return {
      ...product,
      stock: Math.max(0, product.stock - sold.qty),
      updatedAt: now,
    };
  });

  const cachedTransactions = readTransactionsCache();
  const transaction: Transaction = {
    id: `offline-trx-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    code: `TRX-TMP-${String(cachedTransactions.length + 1).padStart(3, "0")}`,
    items,
    totalItems: items.reduce((sum, i) => sum + i.qty, 0),
    totalAmount: items.reduce((sum, i) => sum + i.subtotal, 0),
    cashierEmail: cashierEmail || readSessionCache()?.email || "pengelola@ceashyr.id",
    recordingMode: "per_sale",
    createdAt: now,
  };

  writeProductsCache(nextProducts);
  writeTransactionsCache([transaction, ...cachedTransactions]);

  enqueueMutation({
    id: `mut-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    kind: "transaction_create",
    createdAt: now,
    payload: { items, cashierEmail },
  });
  broadcastClientSync("transactions");

  return { ok: true, transaction, products: nextProducts };
}

function queueOfflineDailyClosing(
  input: DailyClosingInput
): DailyClosingResult {
  const cachedTransactions = readTransactionsCache();
  const existing = cachedTransactions.find(
    (trx) =>
      trx.recordingMode === "closing_stock" &&
      trx.closingDateKey === input.dateKey
  );
  if (existing) {
    return {
      ok: false,
      error: "Rekap tutup toko untuk tanggal hari ini sudah dicatat.",
    };
  }

  const cachedProducts = readProductsCache();
  const remainingMap = new Map(
    input.items.map((entry) => [entry.productId, entry.remainingStock])
  );

  const closingItems: ClosingStockRecordItem[] = [];
  const soldItems: CartItem[] = [];
  const now = new Date().toISOString();

  const nextProducts = cachedProducts.map((product) => {
    const remaining = remainingMap.get(product.id);
    if (remaining === undefined) return product;

    const safeRemaining = Math.max(0, Math.min(product.stock, remaining));
    const soldQty = Math.max(0, product.stock - safeRemaining);
    const subtotal = soldQty * product.price;

    closingItems.push({
      productId: product.id,
      name: product.name,
      unitPrice: product.price,
      openingStock: product.stock,
      remainingStock: safeRemaining,
      soldQty,
      subtotal,
    });

    if (soldQty > 0) {
      soldItems.push({
        productId: product.id,
        name: product.name,
        unitPrice: product.price,
        qty: soldQty,
        subtotal,
      });
    }

    return {
      ...product,
      stock: safeRemaining,
      updatedAt: now,
    };
  });

  const transaction: Transaction = {
    id: `offline-close-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    code: `CLS-TMP-${input.dateKey}`,
    items: soldItems,
    closingItems,
    totalItems: soldItems.reduce((sum, i) => sum + i.qty, 0),
    totalAmount: soldItems.reduce((sum, i) => sum + i.subtotal, 0),
    cashierEmail:
      input.cashierEmail || readSessionCache()?.email || "pengelola@ceashyr.id",
    recordingMode: "closing_stock",
    closingDateKey: input.dateKey,
    createdAt: now,
  };

  writeProductsCache(nextProducts);
  writeTransactionsCache([transaction, ...cachedTransactions]);

  enqueueMutation({
    id: `mut-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    kind: "daily_closing",
    createdAt: now,
    payload: input,
  });
  broadcastClientSync("transactions");

  return { ok: true, transaction, products: nextProducts };
}

function queueOfflineTransactionUpdate(
  id: string,
  input: UpdateTransactionInput
): UpdateTransactionResult {
  const cachedTransactions = readTransactionsCache();
  const target = cachedTransactions.find((t) => t.id === id);
  if (!target) {
    return {
      ok: false,
      error: "Catatan transaksi tidak ditemukan di cache lokal.",
    };
  }

  const targetMode = target.recordingMode ?? "per_sale";
  if (targetMode !== input.recordingMode) {
    return { ok: false, error: "Mode pencatatan transaksi tidak sesuai." };
  }

  const cachedProducts = readProductsCache();
  const productMap = new Map(cachedProducts.map((p) => [p.id, p]));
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
      if (delta !== 0) {
        stockDeltas.set(existing.productId, delta);
      }
      closingList.push({
        ...existing,
        remainingStock: nextRemaining,
        soldQty: newSoldQty,
        subtotal: newSoldQty * existing.unitPrice,
      });
    }

    for (const product of cachedProducts) {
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
      if (newSoldQty > 0) {
        stockDeltas.set(product.id, -newSoldQty);
      }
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
      if (delta !== 0) {
        stockDeltas.set(existing.productId, delta);
      }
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
  const nextProducts = cachedProducts.map((product) => {
    const delta = stockDeltas.get(product.id);
    if (!delta) return product;
    return {
      ...product,
      stock: Math.min(MAX_PRODUCT_STOCK, Math.max(0, product.stock + delta)),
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

  const nextTransactions = cachedTransactions.map((t) =>
    t.id === id ? updatedTransaction : t
  );
  writeProductsCache(nextProducts);
  writeTransactionsCache(nextTransactions);

  if (
    id.startsWith("offline-close-") &&
    input.recordingMode === "closing_stock" &&
    target.closingDateKey
  ) {
    const queue = readMutationQueue();
    const updatedQueue = queue.map((item) =>
      item.kind === "daily_closing" &&
      item.payload.dateKey === target.closingDateKey
        ? { ...item, payload: { ...item.payload, items: input.items } }
        : item
    );
    writeMutationQueue(updatedQueue);
  } else {
    enqueueMutation({
      id: `mut-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      kind: "transaction_update",
      createdAt: now,
      transactionId: id,
      payload: input,
    });
  }

  broadcastClientSync("all");
  return {
    ok: true,
    transaction: updatedTransaction,
    products: nextProducts,
  };
}

function queueOfflineIncomingGoods(
  input: IncomingGoodsFormInput
): CreateIncomingGoodsResult {
  const errors = validateIncomingGoodsForm(input);
  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  const cachedProducts = readProductsCache();
  const product = cachedProducts.find((p) => p.id === input.productId);
  if (!product) {
    return {
      ok: false,
      errors: {
        productId: "Produk tidak ditemukan.",
        banner: "Pilih produk yang tersedia di daftar.",
      },
    };
  }

  const noteQty = parseNonNegativeIntegerInput(input.noteQty);
  const receivedQty = parseNonNegativeIntegerInput(input.receivedQty);
  const discrepancy = receivedQty - noteQty;
  const discrepancyStatus: IncomingGoodsRecord["discrepancyStatus"] =
    discrepancy === 0 ? "matched" : discrepancy < 0 ? "less" : "more";

  const stockBefore = product.stock;
  const stockAfter = Math.min(MAX_PRODUCT_STOCK, stockBefore + receivedQty);
  const now = new Date().toISOString();

  const nextProducts = cachedProducts.map((p) =>
    p.id === product.id ? { ...p, stock: stockAfter, updatedAt: now } : p
  );

  const cachedRecords = readIncomingGoodsCache();
  const record: IncomingGoodsRecord = {
    id: `offline-in-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    code: `BM-TMP-${String(cachedRecords.length + 1).padStart(3, "0")}`,
    supplierName: input.supplierName.trim(),
    invoiceNumber: input.invoiceNumber.trim(),
    receivedDate: input.receivedDate.trim(),
    productId: product.id,
    productName: product.name,
    noteQty,
    receivedQty,
    discrepancy,
    discrepancyStatus,
    stockBefore,
    stockAfter,
    note: input.note.trim(),
    recordedBy: readSessionCache()?.email || "pengelola@ceashyr.id",
    createdAt: now,
  };

  const nextRecords = [record, ...cachedRecords];
  writeProductsCache(nextProducts);
  writeIncomingGoodsCache(nextRecords);

  enqueueMutation({
    id: `mut-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    kind: "incoming_goods_create",
    createdAt: now,
    payload: input,
  });
  broadcastClientSync("all");

  return { ok: true, record, records: nextRecords };
}

function queueOfflineDebtCreate(input: DebtFormInput): CreateDebtResult {
  const errors = validateDebtForm(input);
  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  const cachedProducts = readProductsCache();
  const product = cachedProducts.find((p) => p.id === input.productId);
  if (!product) {
    return {
      ok: false,
      errors: {
        productId: "Produk tidak ditemukan.",
        banner: "Pilih produk yang tersedia di katalog.",
      },
    };
  }

  const qty = parseNonNegativeIntegerInput(input.qty);
  if (product.stock < qty) {
    return {
      ok: false,
      errors: {
        qty: `Stok '${product.name}' tidak mencukupi (tersisa ${product.stock} unit).`,
        banner: "Kurangi jumlah utang atau perbarui stok produk.",
      },
    };
  }

  const now = new Date().toISOString();
  const nextProducts = cachedProducts.map((p) =>
    p.id === product.id
      ? { ...p, stock: Math.max(0, p.stock - qty), updatedAt: now }
      : p
  );

  const cachedDebts = readDebtsCache();
  const debt: CustomerDebtRecord = {
    id: `offline-debt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    code: `UTG-TMP-${String(cachedDebts.length + 1).padStart(3, "0")}`,
    customerName: input.customerName.trim(),
    productId: product.id,
    productName: product.name,
    unitPrice: product.price,
    qty,
    totalAmount: product.price * qty,
    status: "unpaid",
    note: input.note.trim(),
    recordedBy: readSessionCache()?.email || "pengelola@ceashyr.id",
    createdAt: now,
  };

  const nextDebts = [debt, ...cachedDebts];
  writeProductsCache(nextProducts);
  writeDebtsCache(nextDebts);

  enqueueMutation({
    id: `mut-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    kind: "debt_create",
    createdAt: now,
    tempId: debt.id,
    payload: input,
  });
  broadcastClientSync("all");

  return { ok: true, debt, debts: nextDebts, products: nextProducts };
}

function queueOfflineDebtMarkPaid(id: string): MarkDebtPaidResult {
  const cachedDebts = readDebtsCache();
  const target = cachedDebts.find((d) => d.id === id);
  if (!target) {
    return { ok: false, error: "Catatan utang tidak ditemukan di cache lokal." };
  }
  if (target.status === "paid") {
    return { ok: false, error: "Catatan utang ini sudah ditandai lunas." };
  }

  const now = new Date().toISOString();
  const updated: CustomerDebtRecord = {
    ...target,
    status: "paid",
    paidAt: now,
  };
  const nextDebts = cachedDebts.map((d) => (d.id === id ? updated : d));
  writeDebtsCache(nextDebts);

  enqueueMutation({
    id: `mut-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    kind: "debt_mark_paid",
    createdAt: now,
    debtId: id,
  });
  broadcastClientSync("all");

  return { ok: true, debt: updated, debts: nextDebts };
}

export const apiDataProvider: DataProvider = {
  auth: {
    async getExtraAccounts(): Promise<UserAccount[]> {
      return [];
    },
    async registerAccount(
      email: string,
      password: string,
      _role: UserRole = "pengelola"
    ): Promise<RegisterResult> {
      try {
        const res = await apiJson<RegisterResult>("/api/auth/register", {
          method: "POST",
          body: JSON.stringify({ email, password }),
        });
        return res.data;
      } catch {
        return {
          ok: false,
          error: "Tidak dapat terhubung ke server untuk mendaftar akun.",
        };
      }
    },
    async getSession(): Promise<SessionState | null> {
      try {
        const res = await apiJson<{ session: SessionState | null }>(
          "/api/auth/session"
        );
        const session = res.data.session ?? null;
        writeSessionCache(session);
        return session;
      } catch (err) {
        if (isNetworkError(err)) {
          return readSessionCache();
        }
        return null;
      }
    },
    async login(email: string, password: string): Promise<LoginResult> {
      try {
        const res = await apiJson<LoginResult>("/api/auth/login", {
          method: "POST",
          body: JSON.stringify({ email, password }),
        });
        if (res.data.ok) {
          writeSessionCache(res.data.session);
        }
        return res.data;
      } catch {
        return {
          ok: false,
          error: "Tidak dapat terhubung ke server. Periksa koneksi Anda.",
        };
      }
    },
    async switchRole(_targetRole: UserRole): Promise<SessionState> {
      const current = await apiDataProvider.auth.getSession();
      if (current) return current;
      return {
        accountId: "guest",
        email: "",
        name: "Pengguna",
        role: "pengelola",
        label: "Pengelola",
        loggedInAt: new Date().toISOString(),
      };
    },
    async logout(): Promise<void> {
      try {
        await apiJson<{ ok: boolean }>("/api/auth/logout", {
          method: "POST",
        });
      } catch {
        // Abaikan kegagalan jaringan saat logout
      } finally {
        writeSessionCache(null);
        broadcastClientSync("all");
      }
    },
  },

  products: {
    async list(): Promise<Product[]> {
      try {
        const stillHasPending = await ensureQueueFlushedIfOnline();
        if (stillHasPending) {
          return readProductsCache();
        }
        const res = await apiJson<{ products: Product[] }>("/api/products");
        const products = res.data.products ?? [];
        writeProductsCache(products);
        return products;
      } catch {
        return readProductsCache();
      }
    },
    async getById(id: string): Promise<Product | undefined> {
      try {
        const res = await apiJson<{ product?: Product }>(
          `/api/products/${encodeURIComponent(id)}`
        );
        return res.data.product;
      } catch {
        return readProductsCache().find((p) => p.id === id);
      }
    },
    async create(input: ProductFormInput): Promise<AddProductResult> {
      const validationErrors = validateProductForm(input);
      if (Object.keys(validationErrors).length > 0) {
        return { ok: false, errors: validationErrors };
      }

      if (isBrowserOffline()) {
        return queueOfflineProductCreate(input);
      }

      try {
        const res = await apiJson<AddProductResult>("/api/products", {
          method: "POST",
          body: JSON.stringify(input),
        });
        if (res.data.ok) {
          writeProductsCache(res.data.products);
          broadcastClientSync("products");
        }
        return res.data;
      } catch (err) {
        if (isNetworkError(err)) {
          return queueOfflineProductCreate(input);
        }
        return {
          ok: false,
          errors: { banner: "Gagal menyimpan produk ke server." },
        };
      }
    },
    async update(
      id: string,
      input: ProductUpdateInput
    ): Promise<UpdateProductResult> {
      const validationErrors = validateProductEditForm(input);
      if (Object.keys(validationErrors).length > 0) {
        return { ok: false, errors: validationErrors };
      }

      if (isBrowserOffline() || id.startsWith("offline-prod-")) {
        return queueOfflineProductUpdate(id, input);
      }

      try {
        const res = await apiJson<UpdateProductResult>(
          `/api/products/${encodeURIComponent(id)}`,
          {
            method: "PATCH",
            body: JSON.stringify(input),
          }
        );
        if (res.data.ok) {
          writeProductsCache(res.data.products);
          broadcastClientSync("products");
        }
        return res.data;
      } catch (err) {
        if (isNetworkError(err)) {
          return queueOfflineProductUpdate(id, input);
        }
        return {
          ok: false,
          errors: { banner: "Gagal memperbarui produk di server." },
        };
      }
    },
    async remove(id: string): Promise<DeleteProductResult> {
      if (isBrowserOffline() || id.startsWith("offline-prod-")) {
        return queueOfflineProductDelete(id);
      }

      try {
        const res = await apiJson<DeleteProductResult>(
          `/api/products/${encodeURIComponent(id)}`,
          { method: "DELETE" }
        );
        if (res.data.ok) {
          writeProductsCache(res.data.products);
          broadcastClientSync("products");
        }
        return res.data;
      } catch (err) {
        if (isNetworkError(err)) {
          return queueOfflineProductDelete(id);
        }
        return {
          ok: false,
          error: "Gagal menghapus produk di server.",
        };
      }
    },
  },

  transactions: {
    async list() {
      try {
        const stillHasPending = await ensureQueueFlushedIfOnline();
        if (stillHasPending) {
          return readTransactionsCache();
        }
        const res = await apiJson<{
          transactions: Awaited<ReturnType<DataProvider["transactions"]["list"]>>;
        }>("/api/transactions");
        const transactions = res.data.transactions ?? [];
        writeTransactionsCache(transactions);
        return transactions;
      } catch {
        return readTransactionsCache();
      }
    },
    async create(
      items: CartItem[],
      cashierEmail?: string
    ): Promise<CreateTransactionResult> {
      if (isBrowserOffline()) {
        return queueOfflineTransaction(items, cashierEmail);
      }

      try {
        const res = await apiJson<CreateTransactionResult>("/api/transactions", {
          method: "POST",
          body: JSON.stringify({ items, cashierEmail }),
        });
        if (res.data.ok) {
          writeProductsCache(res.data.products);
          broadcastClientSync("transactions");
        }
        return res.data;
      } catch (err) {
        if (isNetworkError(err)) {
          return queueOfflineTransaction(items, cashierEmail);
        }
        return {
          ok: false,
          error: "Gagal menyimpan transaksi ke server.",
        };
      }
    },
    async getDailyClosing(dateKey: string) {
      try {
        const stillHasPending = await ensureQueueFlushedIfOnline();
        if (stillHasPending) {
          return (
            readTransactionsCache().find(
              (trx) =>
                trx.recordingMode === "closing_stock" &&
                trx.closingDateKey === dateKey
            ) ?? null
          );
        }
        const res = await apiJson<{
          closing: Awaited<
            ReturnType<DataProvider["transactions"]["getDailyClosing"]>
          >;
        }>(`/api/transactions?closingDateKey=${encodeURIComponent(dateKey)}`);
        return res.data.closing ?? null;
      } catch {
        return (
          readTransactionsCache().find(
            (trx) =>
              trx.recordingMode === "closing_stock" &&
              trx.closingDateKey === dateKey
          ) ?? null
        );
      }
    },
    async recordDailyClosing(
      input: DailyClosingInput
    ): Promise<DailyClosingResult> {
      if (isBrowserOffline()) {
        return queueOfflineDailyClosing(input);
      }

      try {
        const res = await apiJson<DailyClosingResult>(
          "/api/transactions/daily-closing",
          {
            method: "POST",
            body: JSON.stringify(input),
          }
        );
        if (res.data.ok) {
          const savedTrx = res.data.transaction;
          writeProductsCache(res.data.products);
          const currentTrx = readTransactionsCache();
          writeTransactionsCache([
            savedTrx,
            ...currentTrx.filter((t) => t.id !== savedTrx.id),
          ]);
          broadcastClientSync("transactions");
        }
        return res.data;
      } catch (err) {
        if (isNetworkError(err)) {
          return queueOfflineDailyClosing(input);
        }
        return {
          ok: false,
          error: "Gagal menyimpan rekap tutup toko ke server.",
        };
      }
    },
    async update(
      id: string,
      input: UpdateTransactionInput
    ): Promise<UpdateTransactionResult> {
      if (
        isBrowserOffline() ||
        id.startsWith("offline-close-") ||
        id.startsWith("offline-trx-")
      ) {
        return queueOfflineTransactionUpdate(id, input);
      }

      try {
        const res = await apiJson<UpdateTransactionResult>(
          `/api/transactions/${encodeURIComponent(id)}`,
          {
            method: "PATCH",
            body: JSON.stringify(input),
          }
        );
        if (res.data.ok) {
          const updatedTrx = res.data.transaction;
          writeProductsCache(res.data.products);
          const currentTrx = readTransactionsCache();
          writeTransactionsCache(
            currentTrx.some((t) => t.id === updatedTrx.id)
              ? currentTrx.map((t) => (t.id === updatedTrx.id ? updatedTrx : t))
              : [updatedTrx, ...currentTrx]
          );
          broadcastClientSync("all");
        }
        return res.data;
      } catch (err) {
        if (isNetworkError(err)) {
          return queueOfflineTransactionUpdate(id, input);
        }
        return {
          ok: false,
          error: "Gagal memperbarui catatan transaksi di server.",
        };
      }
    },
  },

  incomingGoods: {
    async list(): Promise<IncomingGoodsRecord[]> {
      try {
        const stillHasPending = await ensureQueueFlushedIfOnline();
        if (stillHasPending) {
          return readIncomingGoodsCache();
        }
        const res = await apiJson<{ records: IncomingGoodsRecord[] }>(
          "/api/incoming-goods"
        );
        const records = res.data.records ?? [];
        writeIncomingGoodsCache(records);
        return records;
      } catch {
        return readIncomingGoodsCache();
      }
    },
    async create(
      input: IncomingGoodsFormInput
    ): Promise<CreateIncomingGoodsResult> {
      const validationErrors = validateIncomingGoodsForm(input);
      if (Object.keys(validationErrors).length > 0) {
        return { ok: false, errors: validationErrors };
      }

      if (isBrowserOffline()) {
        return queueOfflineIncomingGoods(input);
      }

      try {
        const res = await apiJson<CreateIncomingGoodsResult>(
          "/api/incoming-goods",
          {
            method: "POST",
            body: JSON.stringify(input),
          }
        );
        if (res.data.ok) {
          writeIncomingGoodsCache(res.data.records);
          broadcastClientSync("all");
        }
        return res.data;
      } catch (err) {
        if (isNetworkError(err)) {
          return queueOfflineIncomingGoods(input);
        }
        return {
          ok: false,
          errors: { banner: "Gagal menyimpan barang masuk ke server." },
        };
      }
    },
  },

  debts: {
    async list(): Promise<CustomerDebtRecord[]> {
      try {
        const stillHasPending = await ensureQueueFlushedIfOnline();
        if (stillHasPending) {
          return readDebtsCache();
        }
        const res = await apiJson<{ debts: CustomerDebtRecord[] }>("/api/debts");
        const debts = res.data.debts ?? [];
        writeDebtsCache(debts);
        return debts;
      } catch {
        return readDebtsCache();
      }
    },
    async create(input: DebtFormInput): Promise<CreateDebtResult> {
      const validationErrors = validateDebtForm(input);
      if (Object.keys(validationErrors).length > 0) {
        return { ok: false, errors: validationErrors };
      }

      if (isBrowserOffline() || input.productId.startsWith("offline-prod-")) {
        return queueOfflineDebtCreate(input);
      }

      try {
        const res = await apiJson<CreateDebtResult>("/api/debts", {
          method: "POST",
          body: JSON.stringify(input),
        });
        if (res.data.ok) {
          writeDebtsCache(res.data.debts);
          writeProductsCache(res.data.products);
          broadcastClientSync("all");
        }
        return res.data;
      } catch (err) {
        if (isNetworkError(err)) {
          return queueOfflineDebtCreate(input);
        }
        return {
          ok: false,
          errors: { banner: "Gagal menyimpan catatan utang ke server." },
        };
      }
    },
    async markPaid(id: string): Promise<MarkDebtPaidResult> {
      if (isBrowserOffline() || id.startsWith("offline-debt-")) {
        return queueOfflineDebtMarkPaid(id);
      }

      try {
        const res = await apiJson<MarkDebtPaidResult>(
          `/api/debts/${encodeURIComponent(id)}/pay`,
          { method: "PATCH" }
        );
        if (res.data.ok) {
          writeDebtsCache(res.data.debts);
          broadcastClientSync("all");
        }
        return res.data;
      } catch (err) {
        if (isNetworkError(err)) {
          return queueOfflineDebtMarkPaid(id);
        }
        return {
          ok: false,
          error: "Gagal menandai pelunasan utang di server.",
        };
      }
    },
  },

  settings: {
    async get(): Promise<AppSettings> {
      try {
        const stillHasPending = await ensureQueueFlushedIfOnline();
        if (stillHasPending) {
          return readSettingsCache() ?? { cashierMode: "closing_stock" };
        }
        const res = await apiJson<{ settings: AppSettings }>("/api/settings");
        const settings = res.data.settings ?? { cashierMode: "closing_stock" };
        writeSettingsCache(settings);
        return settings;
      } catch {
        return readSettingsCache() ?? { cashierMode: "closing_stock" };
      }
    },
    async update(input: UpdateSettingsInput): Promise<UpdateSettingsResult> {
      const optimistic: AppSettings = {
        cashierMode: input.cashierMode,
        updatedAt: new Date().toISOString(),
        updatedBy: readSessionCache()?.email,
      };

      if (isBrowserOffline()) {
        enqueueMutation({
          id: `mut-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          kind: "settings_update",
          createdAt: optimistic.updatedAt!,
          payload: input,
        });
        writeSettingsCache(optimistic);
        broadcastClientSync("all");
        return { ok: true, settings: optimistic, offlineQueued: true };
      }

      try {
        const res = await apiJson<UpdateSettingsResult>("/api/settings", {
          method: "PATCH",
          body: JSON.stringify(input),
        });
        if (res.data.ok && res.data.settings) {
          writeSettingsCache(res.data.settings);
          broadcastClientSync("all");
        }
        return res.data;
      } catch (err) {
        if (isNetworkError(err)) {
          enqueueMutation({
            id: `mut-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            kind: "settings_update",
            createdAt: optimistic.updatedAt!,
            payload: input,
          });
          writeSettingsCache(optimistic);
          broadcastClientSync("all");
          return { ok: true, settings: optimistic, offlineQueued: true };
        }
        return {
          ok: false,
          error: "Gagal menyimpan pengaturan global ke server.",
        };
      }
    },
  },

  async resetToSeed(): Promise<void> {
    clearOperationalCaches();
    await apiJson<{ ok: boolean }>("/api/reset", { method: "POST" });
    broadcastClientSync("all");
  },
};
