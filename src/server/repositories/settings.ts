import { CACHE_TAGS, cacheExpireTags, cacheGet, cacheSet } from "@/server/cache";
import { getDb } from "@/server/db/client";
import { bumpSyncVersion, publishSyncEvent } from "@/server/sync-bus";
import type {
  AppSettings,
  SaleRecordingMode,
  UpdateSettingsInput,
  UpdateSettingsResult,
} from "@/types";

const CASHIER_MODE_KEY = "cashier_mode";
const DEFAULT_CASHIER_MODE: SaleRecordingMode = "closing_stock";
const SETTINGS_CACHE_KEY = "settings:global";

export function parseCashierMode(value: unknown): SaleRecordingMode {
  return value === "per_sale" ? "per_sale" : DEFAULT_CASHIER_MODE;
}

export async function getAppSettingsDb(): Promise<AppSettings> {
  const cached = await cacheGet<AppSettings>(SETTINGS_CACHE_KEY);
  if (cached) {
    return cached;
  }

  const db = await getDb();
  const res = await db.execute({
    sql: `SELECT value, updated_at, updated_by
          FROM app_settings
          WHERE key = ?
          LIMIT 1`,
    args: [CASHIER_MODE_KEY],
  });

  const row = res.rows[0];
  const settings: AppSettings = row
    ? {
        cashierMode: parseCashierMode(row.value),
        updatedAt: row.updated_at ? String(row.updated_at) : undefined,
        updatedBy: row.updated_by ? String(row.updated_by) : undefined,
      }
    : {
        cashierMode: DEFAULT_CASHIER_MODE,
      };

  await cacheSet(SETTINGS_CACHE_KEY, settings, {
    ttl: 120,
    tags: [CACHE_TAGS.SETTINGS],
    name: "settings-global",
  });

  return settings;
}

export async function updateAppSettingsDb(
  input: UpdateSettingsInput,
  updatedBy: string
): Promise<UpdateSettingsResult> {
  if (
    input.cashierMode !== "closing_stock" &&
    input.cashierMode !== "per_sale"
  ) {
    return { ok: false, error: "Mode kasir tidak valid." };
  }

  const now = new Date().toISOString();
  const db = await getDb();
  const tx = await db.transaction("write");

  try {
    await tx.execute({
      sql: `INSERT INTO app_settings (key, value, updated_at, updated_by)
            VALUES (?, ?, ?, ?)
            ON CONFLICT(key) DO UPDATE SET
              value = excluded.value,
              updated_at = excluded.updated_at,
              updated_by = excluded.updated_by`,
      args: [CASHIER_MODE_KEY, input.cashierMode, now, updatedBy],
    });

    const syncPayload = await bumpSyncVersion(tx, "all", "settings_updated");
    await tx.commit();
    publishSyncEvent(syncPayload);
  } catch (err) {
    await tx.rollback().catch(() => undefined);
    throw err;
  }

  await cacheExpireTags([CACHE_TAGS.SETTINGS, CACHE_TAGS.SYNC]);

  return {
    ok: true,
    settings: {
      cashierMode: input.cashierMode,
      updatedAt: now,
      updatedBy,
    },
  };
}
