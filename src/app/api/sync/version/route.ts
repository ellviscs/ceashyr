import { requireSession } from "@/server/auth/session";
import { getDb } from "@/server/db/client";
import { noStoreJson, unauthorizedJson } from "@/server/http";
import { getCurrentSyncState } from "@/server/sync-bus";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const session = await requireSession();
  if (!session) return unauthorizedJson();

  const db = await getDb();
  const state = await getCurrentSyncState(db);
  return noStoreJson(state, { status: 200 });
}
