import {
  clearOperationalCaches,
  emitSyncStateChanged,
  enqueueMutation,
  flushOfflineQueue,
  isNetworkError,
  isRetryableHttpStatus,
  readIncomingGoodsCache,
  readMutationQueue,
  readOcrReportsCache,
  readProductsCache,
  readSessionCache,
  readTransactionsCache,
  registerExtraOfflineFlush,
  writeIncomingGoodsCache,
  writeOcrReportsCache,
  writeProductsCache,
  writeSessionCache,
  writeTransactionsCache,
} from "@/lib/offline-sync";
import {
  MAX_PRODUCT_STOCK,
  parseNonNegativeIntegerInput,
  parsePositiveRupiahInput,
  validateIncomingGoodsForm,
  validateProductEditForm,
  validateProductForm,
} from "@/lib/validators";
import type { DataProvider } from "@/services/contracts";
import type {
  AddProductResult,
  CartItem,
  ClosingStockRecordItem,
  CreateIncomingGoodsResult,
  CreateTransactionResult,
  DailyClosingInput,
  DailyClosingResult,
  IncomingGoodsFormInput,
  IncomingGoodsRecord,
  LoginResult,
  OcrExtractedItem,
  OcrReportRecord,
  Product,
  ProductFormInput,
  ProductUpdateInput,
  RegisterResult,
  SessionState,
  Transaction,
  UpdateProductResult,
  UserAccount,
  UserRole,
} from "@/types";

const OUTBOX_STORAGE_KEY = "ceashyr_pending_ocr_outbox";
const BROADCAST_CHANNEL_NAME = "ceashyr-sync";
const API_TIMEOUT_MS = 12000;

interface PendingOfflineOcrItem {
  id: string;
  fileName: string;
  presetKey?: string;
  imagePreviewUrl?: string;
  createdAt: string;
}

class NetworkRetryError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "NetworkRetryError";
  }
}

function isBrowserOffline(): boolean {
  return typeof navigator !== "undefined" && navigator.onLine === false;
}

function readOutbox(): PendingOfflineOcrItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(OUTBOX_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as PendingOfflineOcrItem[]) : [];
  } catch {
    return [];
  }
}

function writeOutbox(items: PendingOfflineOcrItem[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(OUTBOX_STORAGE_KEY, JSON.stringify(items));
    emitSyncStateChanged();
  } catch {
    // Abaikan kuota storage penuh
  }
}

function toPendingReportRecord(
  pending: PendingOfflineOcrItem,
  idx: number
): OcrReportRecord {
  return {
    id: pending.id,
    code: `OUT-${String(idx + 1).padStart(4, "0")}`,
    fileName: pending.fileName || "foto-catatan.jpg",
    imagePreviewUrl: pending.imagePreviewUrl,
    status: "queued_offline",
    items: [],
    totalItems: 0,
    totalAmount: 0,
    createdAt: pending.createdAt,
    notes: "Foto tersimpan di perangkat — menunggu dipindai",
  };
}

export function broadcastClientSync(
  scope: "products" | "transactions" | "ocr" | "all"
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

export async function flushPendingOfflineOcr(): Promise<number> {
  const outbox = readOutbox();
  if (outbox.length === 0) return 0;

  const remaining: PendingOfflineOcrItem[] = [];
  let flushedCount = 0;

  for (const item of outbox) {
    try {
      const res = await apiJson<{ record: OcrReportRecord }>("/api/ocr/queue", {
        method: "POST",
        body: JSON.stringify({
          fileName: item.fileName,
          presetKey: item.presetKey,
          imagePreviewUrl: item.imagePreviewUrl,
        }),
      });
      if (res.ok) {
        flushedCount += 1;
      } else {
        remaining.push(item);
      }
    } catch {
      remaining.push(item);
    }
  }

  writeOutbox(remaining);
  if (flushedCount > 0) {
    broadcastClientSync("ocr");
  }
  return flushedCount;
}

registerExtraOfflineFlush(flushPendingOfflineOcr);

export async function flushAllOfflineQueues(): Promise<number> {
  return flushOfflineQueue(flushPendingOfflineOcr);
}

async function ensureQueueFlushedIfOnline(): Promise<boolean> {
  const hasPending = readMutationQueue().length > 0;
  if (!hasPending) return false;
  if (isBrowserOffline()) return true;

  await flushOfflineQueue(flushPendingOfflineOcr);
  return readMutationQueue().length > 0;
}

function createOptimisticProduct(input: ProductFormInput): Product {
  const now = new Date().toISOString();
  const trimmedName = input.name.trim();
  const trimmedConsignor = input.consignorName?.trim();
  const trimmedImage = input.imageUrl?.trim();

  return {
    id: `offline-prod-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: trimmedName,
    price: parsePositiveRupiahInput(input.price),
    stock: parseNonNegativeIntegerInput(input.stock),
    minStock: parseNonNegativeIntegerInput(input.minStock),
    category: input.category?.trim() || "Produk Kantin",
    imageUrl: trimmedImage || undefined,
    consignorName: trimmedConsignor || undefined,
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
    input.consignorName === null
      ? undefined
      : input.consignorName !== undefined
        ? input.consignorName.trim() || undefined
        : current.consignorName;

  const updated: Product = {
    ...current,
    name: input.name.trim(),
    price: parsePositiveRupiahInput(input.price),
    minStock: parseNonNegativeIntegerInput(input.minStock),
    stock:
      input.stock !== undefined
        ? parseNonNegativeIntegerInput(input.stock)
        : current.stock,
    category: input.category?.trim() || current.category,
    imageUrl: nextImageUrl,
    consignorName: nextConsignor,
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

  ocr: {
    async listQueue(): Promise<OcrReportRecord[]> {
      try {
        await flushPendingOfflineOcr();
        const res = await apiJson<{ queue: OcrReportRecord[] }>(
          "/api/ocr/queue"
        );
        const pendingLocal = readOutbox().map(toPendingReportRecord);
        return [...pendingLocal, ...(res.data.queue ?? [])];
      } catch {
        return readOutbox().map(toPendingReportRecord);
      }
    },
    async listReports(): Promise<OcrReportRecord[]> {
      try {
        const stillHasPending = await ensureQueueFlushedIfOnline();
        if (stillHasPending) {
          return readOcrReportsCache();
        }
        const res = await apiJson<{ reports: OcrReportRecord[] }>(
          "/api/ocr/reports"
        );
        const reports = res.data.reports ?? [];
        writeOcrReportsCache(reports);
        return reports;
      } catch {
        return readOcrReportsCache();
      }
    },
    async enqueueOffline(
      fileName: string,
      presetKey?: string,
      imagePreviewUrl?: string
    ): Promise<OcrReportRecord> {
      try {
        const res = await apiJson<{ record: OcrReportRecord }>(
          "/api/ocr/queue",
          {
            method: "POST",
            body: JSON.stringify({ fileName, presetKey, imagePreviewUrl }),
          }
        );
        if (res.ok && res.data.record) {
          broadcastClientSync("ocr");
          return res.data.record;
        }
      } catch {
        // Fallback ke outbox lokal saat benar-benar offline
      }

      const pending: PendingOfflineOcrItem = {
        id: `outbox-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        fileName,
        presetKey,
        imagePreviewUrl,
        createdAt: new Date().toISOString(),
      };
      const updated = [pending, ...readOutbox()];
      writeOutbox(updated);
      broadcastClientSync("ocr");
      return toPendingReportRecord(pending, 0);
    },
    async processQueue(recordId?: string): Promise<OcrReportRecord[]> {
      await flushPendingOfflineOcr();
      const res = await apiJson<{ remaining: OcrReportRecord[] }>(
        "/api/ocr/queue/process",
        {
          method: "POST",
          body: JSON.stringify({ recordId }),
        }
      );
      broadcastClientSync("ocr");
      return res.data.remaining ?? [];
    },
    async removeQueueItem(recordId: string): Promise<void> {
      if (recordId.startsWith("outbox-")) {
        writeOutbox(readOutbox().filter((item) => item.id !== recordId));
        broadcastClientSync("ocr");
        return;
      }
      try {
        await apiJson<{ ok: boolean }>(
          `/api/ocr/queue?id=${encodeURIComponent(recordId)}`,
          { method: "DELETE" }
        );
        broadcastClientSync("ocr");
      } catch {
        // Abaikan jika gagal menghapus antrean sementara
      }
    },
    async saveReport(
      items: OcrExtractedItem[],
      fileName: string,
      imagePreviewUrl?: string
    ): Promise<OcrReportRecord> {
      const queueOfflineSave = (): OcrReportRecord => {
        const now = new Date().toISOString();
        const cached = readOcrReportsCache();
        const report: OcrReportRecord = {
          id: `offline-ocr-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          code: `OCR-TMP-${String(cached.length + 1).padStart(3, "0")}`,
          fileName,
          imagePreviewUrl,
          status: "saved",
          items,
          totalItems: items.reduce((sum, item) => sum + item.qtySold, 0),
          totalAmount: items.reduce((sum, item) => sum + item.subtotal, 0),
          createdAt: now,
          notes: "Disimpan sementara di perangkat, akan dikirim ke server saat online",
        };
        writeOcrReportsCache([report, ...cached]);
        enqueueMutation({
          id: `mut-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          kind: "ocr_save",
          createdAt: now,
          payload: { items, fileName, imagePreviewUrl },
        });
        broadcastClientSync("ocr");
        return report;
      };

      if (isBrowserOffline()) {
        return queueOfflineSave();
      }

      try {
        const res = await apiJson<{ report: OcrReportRecord }>(
          "/api/ocr/reports",
          {
            method: "POST",
            body: JSON.stringify({ items, fileName, imagePreviewUrl }),
          }
        );
        const cached = readOcrReportsCache();
        writeOcrReportsCache([res.data.report, ...cached]);
        broadcastClientSync("ocr");
        return res.data.report;
      } catch (err) {
        if (isNetworkError(err)) {
          return queueOfflineSave();
        }
        throw err;
      }
    },
  },

  async resetToSeed(): Promise<void> {
    writeOutbox([]);
    clearOperationalCaches();
    await apiJson<{ ok: boolean }>("/api/reset", { method: "POST" });
    broadcastClientSync("all");
  },
};
