import fs from "node:fs";
import path from "node:path";
import { createClient, type Client } from "@libsql/client";
import { ensureSchema } from "./schema";
import { ensureSeedData } from "./seed";

const globalForDb = globalThis as unknown as {
  __ceashyrDbClient?: Client;
  __ceashyrDbInitPromise?: Promise<Client>;
};

function resolveDatabaseUrl(): string {
  if (process.env.DATABASE_URL?.trim()) {
    return process.env.DATABASE_URL.trim();
  }
  return process.env.VERCEL ? "file:/tmp/ceashyr.db" : "file:./data/ceashyr.db";
}

function ensureLocalSqliteDir(url: string): void {
  if (!url.startsWith("file:") || url === "file::memory:") {
    return;
  }
  const filePath = url.slice("file:".length);
  const resolved = path.isAbsolute(filePath)
    ? filePath
    : path.resolve(process.cwd(), filePath);
  const dir = path.dirname(resolved);
  fs.mkdirSync(dir, { recursive: true });
}

async function initDatabase(): Promise<Client> {
  const url = resolveDatabaseUrl();
  const authToken = process.env.DATABASE_AUTH_TOKEN?.trim() || undefined;
  ensureLocalSqliteDir(url);

  const client =
    globalForDb.__ceashyrDbClient ??
    createClient({
      url,
      authToken,
      timeout: 5000,
    });
  globalForDb.__ceashyrDbClient = client;

  await client.execute("PRAGMA foreign_keys = ON");
  if (url.startsWith("file:") && url !== "file::memory:") {
    await client.execute("PRAGMA journal_mode = WAL");
    await client.execute("PRAGMA busy_timeout = 5000");
  }

  await ensureSchema(client);
  await ensureSeedData(client);
  return client;
}

/**
 * Mengembalikan instance koneksi database singleton yang sudah terinisialisasi skema & seed-nya.
 */
export function getDb(): Promise<Client> {
  if (!globalForDb.__ceashyrDbInitPromise) {
    globalForDb.__ceashyrDbInitPromise = initDatabase().catch((err) => {
      globalForDb.__ceashyrDbInitPromise = undefined;
      throw err;
    });
  }
  return globalForDb.__ceashyrDbInitPromise;
}
