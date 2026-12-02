import { requireSession } from "@/server/auth/session";
import { CACHE_TAGS, cacheExpireTags } from "@/server/cache";
import { getDb } from "@/server/db/client";
import { resetOperationalDataToSeed } from "@/server/db/seed";
import { noStoreJson, unauthorizedJson } from "@/server/http";
import { publishSyncEvent } from "@/server/sync-bus";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  const session = await requireSession();
  if (!session) return unauthorizedJson();

  const db = await getDb();
  const syncPayload = await resetOperationalDataToSeed(db);
  publishSyncEvent(syncPayload);
  await cacheExpireTags([
    CACHE_TAGS.PRODUCTS,
    CACHE_TAGS.TRANSACTIONS,
    CACHE_TAGS.INCOMING_GOODS,
    CACHE_TAGS.DEBTS,
    CACHE_TAGS.SETTINGS,
    CACHE_TAGS.SYNC,
  ]);

  return noStoreJson({ ok: true, sync: syncPayload }, { status: 200 });
}
