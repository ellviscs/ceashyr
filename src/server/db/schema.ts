import type { Client } from "@libsql/client";

/**
 * Membangun skema tabel SQLite / libSQL secara idempoten saat server mulai.
 */
export async function ensureSchema(db: Client): Promise<void> {
  await db.executeMultiple(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE COLLATE NOCASE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('ketua_kwu', 'pengelola')),
      name TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
    CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at);

    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      price INTEGER NOT NULL CHECK(price > 0),
      stock INTEGER NOT NULL CHECK(stock >= 0),
      min_stock INTEGER NOT NULL DEFAULT 5 CHECK(min_stock >= 0),
      category TEXT NOT NULL DEFAULT 'Produk Kantin',
      image_url TEXT,
      consignor_name TEXT,
      consignor_price INTEGER,
      is_new INTEGER NOT NULL DEFAULT 0,
      deleted_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY,
      code TEXT NOT NULL UNIQUE,
      total_items INTEGER NOT NULL CHECK(total_items >= 0),
      total_amount INTEGER NOT NULL CHECK(total_amount >= 0),
      cashier_email TEXT NOT NULL,
      recording_mode TEXT NOT NULL DEFAULT 'per_sale' CHECK(recording_mode IN ('per_sale', 'closing_stock')),
      closing_date_key TEXT,
      created_at TEXT NOT NULL
    );

    CREATE UNIQUE INDEX IF NOT EXISTS idx_transactions_unique_daily_closing
      ON transactions(closing_date_key)
      WHERE recording_mode = 'closing_stock' AND closing_date_key IS NOT NULL;

    CREATE INDEX IF NOT EXISTS idx_transactions_created_at
      ON transactions(created_at DESC);

    CREATE TABLE IF NOT EXISTS transaction_items (
      id TEXT PRIMARY KEY,
      transaction_id TEXT NOT NULL REFERENCES transactions(id) ON DELETE CASCADE,
      product_id TEXT NOT NULL,
      product_name TEXT NOT NULL,
      unit_price INTEGER NOT NULL,
      qty INTEGER NOT NULL,
      subtotal INTEGER NOT NULL,
      opening_stock INTEGER,
      remaining_stock INTEGER
    );

    CREATE INDEX IF NOT EXISTS idx_transaction_items_trx_id
      ON transaction_items(transaction_id);

    CREATE TABLE IF NOT EXISTS incoming_goods (
      id TEXT PRIMARY KEY,
      code TEXT NOT NULL UNIQUE,
      supplier_name TEXT NOT NULL,
      invoice_number TEXT NOT NULL,
      received_date TEXT NOT NULL,
      product_id TEXT NOT NULL REFERENCES products(id),
      product_name TEXT NOT NULL,
      note_qty INTEGER NOT NULL CHECK(note_qty > 0),
      received_qty INTEGER NOT NULL CHECK(received_qty >= 0),
      discrepancy INTEGER NOT NULL,
      discrepancy_status TEXT NOT NULL CHECK(discrepancy_status IN ('matched', 'less', 'more')),
      stock_before INTEGER NOT NULL CHECK(stock_before >= 0),
      stock_after INTEGER NOT NULL CHECK(stock_after >= 0),
      note TEXT NOT NULL DEFAULT '',
      recorded_by TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_incoming_goods_received_date
      ON incoming_goods(received_date DESC);

    CREATE TABLE IF NOT EXISTS customer_debts (
      id TEXT PRIMARY KEY,
      code TEXT NOT NULL UNIQUE,
      customer_name TEXT NOT NULL,
      product_id TEXT NOT NULL,
      product_name TEXT NOT NULL,
      unit_price INTEGER NOT NULL CHECK(unit_price > 0),
      qty INTEGER NOT NULL CHECK(qty > 0),
      total_amount INTEGER NOT NULL CHECK(total_amount > 0),
      status TEXT NOT NULL DEFAULT 'unpaid' CHECK(status IN ('unpaid', 'paid')),
      note TEXT NOT NULL DEFAULT '',
      recorded_by TEXT NOT NULL,
      created_at TEXT NOT NULL,
      paid_at TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_customer_debts_status_created
      ON customer_debts(status, created_at DESC);

    CREATE INDEX IF NOT EXISTS idx_customer_debts_customer_name
      ON customer_debts(customer_name COLLATE NOCASE);

    CREATE TABLE IF NOT EXISTS ocr_reports (
      id TEXT PRIMARY KEY,
      code TEXT NOT NULL UNIQUE,
      file_name TEXT NOT NULL,
      image_preview_url TEXT,
      status TEXT NOT NULL CHECK(status IN ('queued_offline', 'processed', 'saved')),
      total_items INTEGER NOT NULL DEFAULT 0,
      total_amount INTEGER NOT NULL DEFAULT 0,
      notes TEXT,
      created_at TEXT NOT NULL,
      synced_at TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_ocr_reports_status_created
      ON ocr_reports(status, created_at DESC);

    CREATE TABLE IF NOT EXISTS ocr_report_items (
      id TEXT PRIMARY KEY,
      report_id TEXT NOT NULL REFERENCES ocr_reports(id) ON DELETE CASCADE,
      product_name TEXT NOT NULL,
      matched_product_id TEXT,
      qty_sold INTEGER NOT NULL,
      unit_price INTEGER NOT NULL,
      subtotal INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_ocr_report_items_report_id
      ON ocr_report_items(report_id);

    CREATE TABLE IF NOT EXISTS sync_state (
      id INTEGER PRIMARY KEY CHECK(id = 1),
      version INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL,
      last_event TEXT NOT NULL DEFAULT 'init'
    );

    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      updated_by TEXT
    );
  `);

  const productCols = await db.execute("PRAGMA table_info(products)");
  const hasConsignorName = productCols.rows.some(
    (row) => String(row.name) === "consignor_name"
  );
  if (!hasConsignorName) {
    await db.execute("ALTER TABLE products ADD COLUMN consignor_name TEXT");
  }
  const hasConsignorPrice = productCols.rows.some(
    (row) => String(row.name) === "consignor_price"
  );
  if (!hasConsignorPrice) {
    await db.execute("ALTER TABLE products ADD COLUMN consignor_price INTEGER");
  }
  const hasDeletedAt = productCols.rows.some(
    (row) => String(row.name) === "deleted_at"
  );
  if (!hasDeletedAt) {
    await db.execute("ALTER TABLE products ADD COLUMN deleted_at TEXT");
  }

  await db.execute(
    "UPDATE products SET price = 100000000 WHERE price > 100000000"
  );
  await db.execute(
    "UPDATE products SET consignor_price = 100000000 WHERE consignor_price > 100000000"
  );
  await db.execute(
    "UPDATE products SET stock = 100000 WHERE stock > 100000"
  );
  await db.execute(
    "UPDATE products SET min_stock = 100000 WHERE min_stock > 100000"
  );
}
