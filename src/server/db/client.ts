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
  if (process.env.TURSO_DATABASE_URL?.trim()) {
    return process.env.TURSO_DATABASE_URL.trim();
  }
  return process.env.VERCEL ? "file:/tmp/ceashyr.db" : "file:./data/ceashyr.db";
}

function resolveAuthToken(): string | undefined {
  return (
    process.env.DATABASE_AUTH_TOKEN?.trim() ||
    process.env.TURSO_AUTH_TOKEN?.trim() ||
    undefined
  );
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

async function isDatabaseReady(client: Client): Promise<boolean> {
  try {
    const res = await client.execute(`
      SELECT
        (SELECT version FROM sync_state WHERE id = 1) AS sync_version,
        (SELECT COUNT(*) FROM users) AS user_count,
        (SELECT COUNT(*) FROM products WHERE (consignor_name IS NULL OR consignor_name IS NOT NULL) AND (consignor_price IS NULL OR consignor_price IS NOT NULL) AND (deleted_at IS NULL OR deleted_at IS NOT NULL)) AS product_count,
        (SELECT COUNT(*) FROM incoming_goods) AS incoming_count,
        (SELECT COUNT(*) FROM customer_debts) AS debt_count,
        (SELECT COUNT(*) FROM app_settings) AS settings_count
    `);
    const row = res.rows[0];
    if (!row) return false;
    return (
      row.sync_version !== null &&
      row.sync_version !== undefined &&
      Number(row.user_count ?? 0) >= 2
    );
  } catch {
    return false;
  }
}

async function initDatabase(): Promise<Client> {
  const url = resolveDatabaseUrl();
  const authToken = resolveAuthToken();
  ensureLocalSqliteDir(url);

  const client =
    globalForDb.__ceashyrDbClient ??
    createClient({
      url,
      authToken,
      timeout: 5000,
    });
  globalForDb.__ceashyrDbClient = client;

  if (url === "file::memory:") {
    await client.execute("PRAGMA foreign_keys = ON");
  } else if (url.startsWith("file:")) {
    await client.execute("PRAGMA foreign_keys = ON");
    await client.execute("PRAGMA journal_mode = WAL");
    await client.execute("PRAGMA busy_timeout = 5000");
  }

  const ready = await isDatabaseReady(client);
  if (!ready) {
    await ensureSchema(client);
    await ensureSeedData(client);
  }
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
