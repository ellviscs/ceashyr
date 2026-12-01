import { apiDataProvider } from "./adapters/api";
import type { DataProvider } from "./contracts";

/**
 * Titik masuk tunggal akses data aplikasi Ceashyr.
 * Terhubung ke database SQLite/libSQL melalui Next.js API routes.
 */
export const dataProvider: DataProvider = apiDataProvider;

export * from "./contracts";
