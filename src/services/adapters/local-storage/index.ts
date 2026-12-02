import {
  SEED_PRODUCTS,
  SEED_TRANSACTIONS,
} from "@/constants/seed-data";
import { STORAGE_KEYS } from "@/lib/storage/storage-keys";
import type { DataProvider } from "@/services/contracts";
import { localAuthRepository } from "./auth.repo";
import { localProductRepository } from "./product.repo";
import { isBrowser, removeStorageKey, writeJson } from "./storage-client";
import { localTransactionRepository } from "./transaction.repo";

export function resetAllDataToSeedSync(): void {
  if (!isBrowser()) return;
  writeJson(STORAGE_KEYS.PRODUCTS, SEED_PRODUCTS);
  writeJson(STORAGE_KEYS.TRANSACTIONS, SEED_TRANSACTIONS);
  removeStorageKey(STORAGE_KEYS.SESSION);
  removeStorageKey(STORAGE_KEYS.EXTRA_ACCOUNTS);
}

/**
 * Adapter DataProvider untuk mode offline-first berbasis localStorage.
 */
export const localStorageDataProvider: DataProvider = {
  auth: localAuthRepository,
  products: localProductRepository,
  transactions: localTransactionRepository,
  incomingGoods: {
    async list() {
      return [];
    },
    async create() {
      return {
        ok: false,
        errors: { banner: "Gunakan adapter API untuk menyimpan barang masuk." },
      };
    },
  },
  debts: {
    async list() {
      return [];
    },
    async create() {
      return {
        ok: false,
        errors: { banner: "Gunakan adapter API untuk menyimpan catatan utang." },
      };
    },
    async markPaid() {
      return {
        ok: false,
        error: "Gunakan adapter API untuk menandai utang lunas.",
      };
    },
  },
  settings: {
    async get() {
      return { cashierMode: "closing_stock" };
    },
    async update(input) {
      return {
        ok: true,
        settings: {
          cashierMode: input.cashierMode,
          updatedAt: new Date().toISOString(),
        },
      };
    },
  },
  async resetToSeed() {
    resetAllDataToSeedSync();
  },
};
