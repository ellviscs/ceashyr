import { requireSession } from "@/server/auth/session";
import { CACHE_TAGS, cacheGet, cacheSet } from "@/server/cache";
import { getDb } from "@/server/db/client";
import { noStoreJson, unauthorizedJson } from "@/server/http";
import { getCurrentSyncState, type SyncEventPayload } from "@/server/sync-bus";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const session = await requireSession();
  if (!session) return unauthorizedJson();

  const cached = await cacheGet<SyncEventPayload>("sync:state");
  if (cached) {
    return noStoreJson(cached, { status: 200 });
  }

  const db = await getDb();
  const state = await getCurrentSyncState(db);
  await cacheSet("sync:state", state, {
    ttl: 60,
    tags: [CACHE_TAGS.SYNC],
    name: "sync-state",
  });
  return noStoreJson(state, { status: 200 });
}
