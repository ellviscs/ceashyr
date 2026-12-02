import { SAMPLE_OCR_PRESETS } from "@/constants/seed-data";
import type { DataProvider } from "@/services/contracts";
import type {
  AddProductResult,
  CartItem,
  CreateTransactionResult,
  DailyClosingInput,
  DailyClosingResult,
  IncomingGoodsFormInput,
  IncomingGoodsRecord,
  CreateIncomingGoodsResult,
  LoginResult,
  OcrExtractedItem,
  OcrReportRecord,
  Product,
  ProductFormInput,
  ProductUpdateInput,
  RegisterResult,
  SessionState,
  UpdateProductResult,
  UserAccount,
  UserRole,
} from "@/types";

const OUTBOX_STORAGE_KEY = "ceashyr_pending_ocr_outbox";
const BROADCAST_CHANNEL_NAME = "ceashyr-sync";

interface PendingOfflineOcrItem {
  id: string;
  fileName: string;
  presetKey?: string;
  imagePreviewUrl?: string;
  createdAt: string;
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
  } catch {
    // Abaikan kuota storage penuh
  }
}

function toPendingReportRecord(
  pending: PendingOfflineOcrItem,
  idx: number
): OcrReportRecord {
  const preset =
    SAMPLE_OCR_PRESETS.find((p) => p.key === pending.presetKey) ??
    SAMPLE_OCR_PRESETS[0];
  const items = preset.items.map((item) => ({ ...item }));
  return {
    id: pending.id,
    code: `OUT-${String(idx + 1).padStart(4, "0")}`,
    fileName: pending.fileName || preset.fileName,
    imagePreviewUrl: pending.imagePreviewUrl,
    status: "queued_offline",
    items,
    totalItems: items.reduce((sum, item) => sum + item.qtySold, 0),
    totalAmount: items.reduce((sum, item) => sum + item.subtotal, 0),
    createdAt: pending.createdAt,
    notes: "Menunggu koneksi untuk sinkron ke database",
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

async function apiJson<T>(url: string, init?: RequestInit): Promise<{
  status: number;
  ok: boolean;
  data: T;
}> {
  const response = await fetch(url, {
    credentials: "same-origin",
    cache: "no-store",
    ...init,
    headers: {
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...(init?.headers ?? {}),
    },
  });
  const data = (await response.json()) as T;
  return { status: response.status, ok: response.ok, data };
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
        return res.data.session ?? null;
      } catch {
        return null;
      }
    },
    async login(email: string, password: string): Promise<LoginResult> {
      try {
        const res = await apiJson<LoginResult>("/api/auth/login", {
          method: "POST",
          body: JSON.stringify({ email, password }),
        });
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
      } finally {
        broadcastClientSync("all");
      }
    },
  },

  products: {
    async list(): Promise<Product[]> {
      const res = await apiJson<{ products: Product[] }>("/api/products");
      return res.data.products ?? [];
    },
    async getById(id: string): Promise<Product | undefined> {
      const res = await apiJson<{ product?: Product }>(
        `/api/products/${encodeURIComponent(id)}`
      );
      return res.data.product;
    },
    async create(input: ProductFormInput): Promise<AddProductResult> {
      try {
        const res = await apiJson<AddProductResult>("/api/products", {
          method: "POST",
          body: JSON.stringify(input),
        });
        if (res.data.ok) {
          broadcastClientSync("products");
        }
        return res.data;
      } catch {
        return {
          ok: false,
          errors: { banner: "Gagal menyimpan produk ke database server." },
        };
      }
    },
    async update(
      id: string,
      input: ProductUpdateInput
    ): Promise<UpdateProductResult> {
      try {
        const res = await apiJson<UpdateProductResult>(
          `/api/products/${encodeURIComponent(id)}`,
          {
            method: "PATCH",
            body: JSON.stringify(input),
          }
        );
        if (res.data.ok) {
          broadcastClientSync("products");
        }
        return res.data;
      } catch {
        return {
          ok: false,
          errors: { banner: "Gagal memperbarui produk di database server." },
        };
      }
    },
  },

  transactions: {
    async list() {
      const res = await apiJson<{
        transactions: Awaited<ReturnType<DataProvider["transactions"]["list"]>>;
      }>("/api/transactions");
      return res.data.transactions ?? [];
    },
    async create(
      items: CartItem[],
      cashierEmail?: string
    ): Promise<CreateTransactionResult> {
      try {
        const res = await apiJson<CreateTransactionResult>("/api/transactions", {
          method: "POST",
          body: JSON.stringify({ items, cashierEmail }),
        });
        if (res.data.ok) {
          broadcastClientSync("transactions");
        }
        return res.data;
      } catch {
        return {
          ok: false,
          error: "Gagal menyimpan transaksi ke database server.",
        };
      }
    },
    async getDailyClosing(dateKey: string) {
      const res = await apiJson<{
        closing: Awaited<
          ReturnType<DataProvider["transactions"]["getDailyClosing"]>
        >;
      }>(`/api/transactions?closingDateKey=${encodeURIComponent(dateKey)}`);
      return res.data.closing ?? null;
    },
    async recordDailyClosing(
      input: DailyClosingInput
    ): Promise<DailyClosingResult> {
      try {
        const res = await apiJson<DailyClosingResult>(
          "/api/transactions/daily-closing",
          {
            method: "POST",
            body: JSON.stringify(input),
          }
        );
        if (res.data.ok) {
          broadcastClientSync("transactions");
        }
        return res.data;
      } catch {
        return {
          ok: false,
          error: "Gagal menyimpan rekap tutup toko ke database server.",
        };
      }
    },
  },

  incomingGoods: {
    async list(): Promise<IncomingGoodsRecord[]> {
      try {
        const res = await apiJson<{ records: IncomingGoodsRecord[] }>(
          "/api/incoming-goods"
        );
        return res.data.records ?? [];
      } catch {
        return [];
      }
    },
    async create(
      input: IncomingGoodsFormInput
    ): Promise<CreateIncomingGoodsResult> {
      try {
        const res = await apiJson<CreateIncomingGoodsResult>(
          "/api/incoming-goods",
          {
            method: "POST",
            body: JSON.stringify(input),
          }
        );
        if (res.data.ok) {
          broadcastClientSync("all");
        }
        return res.data;
      } catch {
        return {
          ok: false,
          errors: { banner: "Gagal menyimpan barang masuk ke database server." },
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
      const res = await apiJson<{ reports: OcrReportRecord[] }>(
        "/api/ocr/reports"
      );
      return res.data.reports ?? [];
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
    async saveReport(
      items: OcrExtractedItem[],
      fileName: string,
      imagePreviewUrl?: string
    ): Promise<OcrReportRecord> {
      const res = await apiJson<{ report: OcrReportRecord }>(
        "/api/ocr/reports",
        {
          method: "POST",
          body: JSON.stringify({ items, fileName, imagePreviewUrl }),
        }
      );
      broadcastClientSync("ocr");
      return res.data.report;
    },
  },

  async resetToSeed(): Promise<void> {
    writeOutbox([]);
    await apiJson<{ ok: boolean }>("/api/reset", { method: "POST" });
    broadcastClientSync("all");
  },
};
