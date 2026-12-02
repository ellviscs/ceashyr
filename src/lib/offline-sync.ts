import type {
  AddProductResult,
  AppSettings,
  CartItem,
  CreateDebtResult,
  CustomerDebtRecord,
  DailyClosingInput,
  DebtFormInput,
  IncomingGoodsFormInput,
  IncomingGoodsRecord,
  Product,
  ProductFormInput,
  ProductUpdateInput,
  SessionState,
  Transaction,
  UpdateSettingsInput,
  UpdateSettingsResult,
  UpdateTransactionInput,
} from "@/types";

export const OFFLINE_SYNC_CHANGE_EVENT = "ceashyr-offline-sync-change";
export const OFFLINE_SYNC_FLUSHED_EVENT = "ceashyr-offline-sync-flushed";

const CACHE_SESSION_KEY = "ceashyr_cache_session_v1";
const CACHE_PRODUCTS_KEY = "ceashyr_cache_products_v1";
const CACHE_TRANSACTIONS_KEY = "ceashyr_cache_transactions_v1";
const CACHE_INCOMING_GOODS_KEY = "ceashyr_cache_incoming_goods_v1";
const CACHE_DEBTS_KEY = "ceashyr_cache_debts_v1";
const CACHE_SETTINGS_KEY = "ceashyr_cache_settings_v1";
const OFFLINE_QUEUE_KEY = "ceashyr_offline_queue_v1";
const BROADCAST_CHANNEL_NAME = "ceashyr-sync";

export type QueuedMutation =
  | {
      id: string;
      kind: "product_create";
      createdAt: string;
      tempId: string;
      payload: ProductFormInput;
    }
  | {
      id: string;
      kind: "product_update";
      createdAt: string;
      productId: string;
      payload: ProductUpdateInput;
    }
  | {
      id: string;
      kind: "product_delete";
      createdAt: string;
      productId: string;
    }
  | {
      id: string;
      kind: "daily_closing";
      createdAt: string;
      payload: DailyClosingInput;
    }
  | {
      id: string;
      kind: "transaction_create";
      createdAt: string;
      payload: { items: CartItem[]; cashierEmail?: string };
    }
  | {
      id: string;
      kind: "transaction_update";
      createdAt: string;
      transactionId: string;
      payload: UpdateTransactionInput;
    }
  | {
      id: string;
      kind: "incoming_goods_create";
      createdAt: string;
      payload: IncomingGoodsFormInput;
    }
  | {
      id: string;
      kind: "debt_create";
      createdAt: string;
      tempId: string;
      payload: DebtFormInput;
    }
  | {
      id: string;
      kind: "debt_mark_paid";
      createdAt: string;
      debtId: string;
    }
  | {
      id: string;
      kind: "settings_update";
      createdAt: string;
      payload: UpdateSettingsInput;
    };

export interface OfflineSyncSnapshot {
  isOnline: boolean;
  pendingCount: number;
  isSyncing: boolean;
  justSynced: boolean;
  lastError: string | null;
}

function readJsonStorage<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJsonStorage<T>(key: string, value: T): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function removeStorage(key: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Abaikan kegagalan storage
  }
}

export function readSessionCache(): SessionState | null {
  return readJsonStorage<SessionState | null>(CACHE_SESSION_KEY, null);
}

export function writeSessionCache(session: SessionState | null): void {
  if (!session) {
    removeStorage(CACHE_SESSION_KEY);
    return;
  }
  writeJsonStorage(CACHE_SESSION_KEY, session);
}

export function readProductsCache(): Product[] {
  return readJsonStorage<Product[]>(CACHE_PRODUCTS_KEY, []);
}

export function writeProductsCache(products: Product[]): void {
  const saved = writeJsonStorage(CACHE_PRODUCTS_KEY, products);
  if (!saved && products.length > 0) {
    // Jika kuota penuh karena gambar base64, simpan versi ringkas tanpa imageUrl
    const compact = products.map((product) => ({
      ...product,
      imageUrl: undefined,
    }));
    writeJsonStorage(CACHE_PRODUCTS_KEY, compact);
  }
}

export function readTransactionsCache(): Transaction[] {
  return readJsonStorage<Transaction[]>(CACHE_TRANSACTIONS_KEY, []);
}

export function writeTransactionsCache(transactions: Transaction[]): void {
  writeJsonStorage(CACHE_TRANSACTIONS_KEY, transactions);
}

export function readIncomingGoodsCache(): IncomingGoodsRecord[] {
  return readJsonStorage<IncomingGoodsRecord[]>(CACHE_INCOMING_GOODS_KEY, []);
}

export function writeIncomingGoodsCache(records: IncomingGoodsRecord[]): void {
  writeJsonStorage(CACHE_INCOMING_GOODS_KEY, records);
}

export function readDebtsCache(): CustomerDebtRecord[] {
  return readJsonStorage<CustomerDebtRecord[]>(CACHE_DEBTS_KEY, []);
}

export function writeDebtsCache(debts: CustomerDebtRecord[]): void {
  writeJsonStorage(CACHE_DEBTS_KEY, debts);
}

export function readSettingsCache(): AppSettings | null {
  return readJsonStorage<AppSettings | null>(CACHE_SETTINGS_KEY, null);
}

export function writeSettingsCache(settings: AppSettings): void {
  writeJsonStorage(CACHE_SETTINGS_KEY, settings);
}

export function clearOperationalCaches(): void {
  removeStorage(CACHE_PRODUCTS_KEY);
  removeStorage(CACHE_TRANSACTIONS_KEY);
  removeStorage(CACHE_INCOMING_GOODS_KEY);
  removeStorage(CACHE_DEBTS_KEY);
  removeStorage(CACHE_SETTINGS_KEY);
  removeStorage(OFFLINE_QUEUE_KEY);
  emitSyncStateChanged();
}

export function readMutationQueue(): QueuedMutation[] {
  return readJsonStorage<QueuedMutation[]>(OFFLINE_QUEUE_KEY, []);
}

export function writeMutationQueue(queue: QueuedMutation[]): void {
  writeJsonStorage(OFFLINE_QUEUE_KEY, queue);
  emitSyncStateChanged();
}

export function getPendingSyncCount(): number {
  return readMutationQueue().length;
}

export function enqueueMutation(mutation: QueuedMutation): void {
  const current = readMutationQueue();
  writeMutationQueue([...current, mutation]);
}

export function isNetworkError(error: unknown): boolean {
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return true;
  }
  if (error instanceof TypeError) {
    return true;
  }
  if (
    typeof error === "object" &&
    error !== null &&
    "name" in error &&
    ((error as { name?: string }).name === "AbortError" ||
      (error as { name?: string }).name === "NetworkRetryError")
  ) {
    return true;
  }
  return false;
}

export function isRetryableHttpStatus(status: number): boolean {
  return status === 0 || status === 502 || status === 503 || status === 504;
}

type SyncListener = () => void;

const listeners = new Set<SyncListener>();
let inFlightFlush: Promise<number> | null = null;
let justSyncedTimer: ReturnType<typeof setTimeout> | null = null;

let syncState: OfflineSyncSnapshot = {
  isOnline: true,
  pendingCount: 0,
  isSyncing: false,
  justSynced: false,
  lastError: null,
};

function notifyListeners(): void {
  for (const listener of listeners) {
    listener();
  }
}

export function emitSyncStateChanged(): void {
  const nextOnline =
    typeof navigator !== "undefined" ? navigator.onLine : syncState.isOnline;
  const nextPending = getPendingSyncCount();
  syncState = {
    ...syncState,
    isOnline: nextOnline,
    pendingCount: nextPending,
  };
  notifyListeners();
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(OFFLINE_SYNC_CHANGE_EVENT));
  }
}

export function setOnlineSnapshot(isOnline: boolean): void {
  syncState = {
    ...syncState,
    isOnline,
    pendingCount: getPendingSyncCount(),
  };
  notifyListeners();
}

export function getOfflineSyncSnapshot(): OfflineSyncSnapshot {
  return syncState;
}

export function subscribeOfflineSync(listener: SyncListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function broadcastAllSync(): void {
  if (typeof window === "undefined" || typeof BroadcastChannel === "undefined") {
    return;
  }
  try {
    const channel = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
    channel.postMessage({ scope: "all", timestamp: Date.now() });
    channel.close();
  } catch {
    // Abaikan error BroadcastChannel
  }
}

function remapMutationIds(
  item: QueuedMutation,
  tempIdMap: Map<string, string>
): QueuedMutation {
  switch (item.kind) {
    case "product_update": {
      const mappedId = tempIdMap.get(item.productId) ?? item.productId;
      return mappedId === item.productId ? item : { ...item, productId: mappedId };
    }
    case "product_delete": {
      const mappedId = tempIdMap.get(item.productId) ?? item.productId;
      return mappedId === item.productId ? item : { ...item, productId: mappedId };
    }
    case "incoming_goods_create": {
      const mappedId =
        tempIdMap.get(item.payload.productId) ?? item.payload.productId;
      return mappedId === item.payload.productId
        ? item
        : { ...item, payload: { ...item.payload, productId: mappedId } };
    }
    case "daily_closing": {
      const nextItems = item.payload.items.map((entry) => ({
        ...entry,
        productId: tempIdMap.get(entry.productId) ?? entry.productId,
      }));
      return { ...item, payload: { ...item.payload, items: nextItems } };
    }
    case "transaction_create": {
      const nextItems = item.payload.items.map((entry) => ({
        ...entry,
        productId: tempIdMap.get(entry.productId) ?? entry.productId,
      }));
      return { ...item, payload: { ...item.payload, items: nextItems } };
    }
    case "transaction_update": {
      if (item.payload.recordingMode === "closing_stock") {
        const nextItems = item.payload.items.map((entry) => ({
          ...entry,
          productId: tempIdMap.get(entry.productId) ?? entry.productId,
        }));
        return { ...item, payload: { ...item.payload, items: nextItems } };
      }
      const nextItems = item.payload.items.map((entry) => ({
        ...entry,
        productId: tempIdMap.get(entry.productId) ?? entry.productId,
      }));
      return { ...item, payload: { ...item.payload, items: nextItems } };
    }
    case "debt_create": {
      const mappedId =
        tempIdMap.get(item.payload.productId) ?? item.payload.productId;
      return mappedId === item.payload.productId
        ? item
        : { ...item, payload: { ...item.payload, productId: mappedId } };
    }
    case "debt_mark_paid": {
      const mappedId = tempIdMap.get(item.debtId) ?? item.debtId;
      return mappedId === item.debtId ? item : { ...item, debtId: mappedId };
    }
    default:
      return item;
  }
}

async function sendQueuedMutation(
  item: QueuedMutation
): Promise<{ ok: boolean; status: number; tempServerId?: string }> {
  let url = "";
  let method: "POST" | "PATCH" | "DELETE" = "POST";
  let body: unknown = "payload" in item ? item.payload : undefined;

  switch (item.kind) {
    case "product_create":
      url = "/api/products";
      method = "POST";
      break;
    case "product_update":
      url = `/api/products/${encodeURIComponent(item.productId)}`;
      method = "PATCH";
      break;
    case "product_delete":
      url = `/api/products/${encodeURIComponent(item.productId)}`;
      method = "DELETE";
      body = undefined;
      break;
    case "daily_closing":
      url = "/api/transactions/daily-closing";
      method = "POST";
      break;
    case "transaction_create":
      url = "/api/transactions";
      method = "POST";
      break;
    case "transaction_update":
      url = `/api/transactions/${encodeURIComponent(item.transactionId)}`;
      method = "PATCH";
      break;
    case "incoming_goods_create":
      url = "/api/incoming-goods";
      method = "POST";
      break;
    case "debt_create":
      url = "/api/debts";
      method = "POST";
      break;
    case "debt_mark_paid":
      url = `/api/debts/${encodeURIComponent(item.debtId)}/pay`;
      method = "PATCH";
      body = undefined;
      break;
    case "settings_update":
      url = "/api/settings";
      method = "PATCH";
      break;
  }

  const response = await fetch(url, {
    method,
    credentials: "same-origin",
    cache: "no-store",
    headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  let tempServerId: string | undefined;
  if (item.kind === "product_create" && response.ok) {
    try {
      const data = (await response.clone().json()) as AddProductResult;
      if (data.ok) {
        tempServerId = data.product.id;
      }
    } catch {
      // Abaikan kegagalan parsing opsional
    }
  } else if (item.kind === "debt_create" && response.ok) {
    try {
      const data = (await response.clone().json()) as CreateDebtResult;
      if (data.ok) {
        tempServerId = data.debt.id;
      }
    } catch {
      // Abaikan kegagalan parsing opsional
    }
  } else if (item.kind === "settings_update" && response.ok) {
    try {
      const data = (await response.clone().json()) as UpdateSettingsResult;
      if (data.ok && data.settings) {
        writeSettingsCache(data.settings);
      }
    } catch {
      // Abaikan kegagalan parsing opsional
    }
  }

  return { ok: response.ok, status: response.status, tempServerId };
}

/**
 * Mengirim antrean mutasi offline ke server secara berurutan (FIFO).
 */
export async function flushOfflineQueue(): Promise<number> {
  if (typeof window === "undefined") return 0;
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    setOnlineSnapshot(false);
    return 0;
  }

  if (inFlightFlush) {
    return inFlightFlush;
  }

  inFlightFlush = (async () => {
    const initialQueue = readMutationQueue();
    if (initialQueue.length === 0) {
      return 0;
    }

    syncState = {
      ...syncState,
      isOnline: true,
      isSyncing: true,
      lastError: null,
    };
    notifyListeners();

    const tempIdMap = new Map<string, string>();
    const remaining: QueuedMutation[] = [...initialQueue];
    let flushedCount = 0;
    let errorMsg: string | null = null;

    while (remaining.length > 0) {
      const current = remapMutationIds(remaining[0], tempIdMap);
      try {
        const result = await sendQueuedMutation(current);
        if (
          result.ok ||
          (current.kind === "daily_closing" && result.status === 409) ||
          (current.kind === "product_delete" && result.status === 404)
        ) {
          if (
            (current.kind === "product_create" || current.kind === "debt_create") &&
            result.tempServerId
          ) {
            tempIdMap.set(current.tempId, result.tempServerId);
          }
          remaining.shift();
          writeJsonStorage(OFFLINE_QUEUE_KEY, remaining);
          flushedCount += 1;
          continue;
        }

        if (result.status === 401) {
          errorMsg =
            "Sesi berakhir. Masuk kembali agar perubahan tersimpan dapat dikirim ke server.";
          break;
        }

        if (isRetryableHttpStatus(result.status)) {
          break;
        }

        // Error validasi 4xx lainnya tidak dapat diulang otomatis: keluarkan agar tidak memblokir antrean berikutnya
        remaining.shift();
        writeJsonStorage(OFFLINE_QUEUE_KEY, remaining);
      } catch (err) {
        if (isNetworkError(err)) {
          break;
        }
        break;
      }
    }

    const totalFlushed = flushedCount;
    const finalPending = getPendingSyncCount();
    const allDone = totalFlushed > 0 && finalPending === 0;

    if (justSyncedTimer) {
      clearTimeout(justSyncedTimer);
      justSyncedTimer = null;
    }

    syncState = {
      isOnline: typeof navigator !== "undefined" ? navigator.onLine : true,
      pendingCount: finalPending,
      isSyncing: false,
      justSynced: allDone,
      lastError: errorMsg,
    };
    notifyListeners();

    if (totalFlushed > 0) {
      broadcastAllSync();
      window.dispatchEvent(new CustomEvent(OFFLINE_SYNC_FLUSHED_EVENT));
    }

    if (allDone) {
      justSyncedTimer = setTimeout(() => {
        syncState = { ...syncState, justSynced: false };
        notifyListeners();
      }, 4500);
    }

    return totalFlushed;
  })().finally(() => {
    inFlightFlush = null;
  });

  return inFlightFlush;
}
