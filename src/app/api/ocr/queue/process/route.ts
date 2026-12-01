import { requireSession } from "@/server/auth/session";
import { noStoreJson, unauthorizedJson } from "@/server/http";
import { processOcrQueueDb } from "@/server/repositories/ocr";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const session = await requireSession();
  if (!session) return unauthorizedJson();

  let body: { recordId?: unknown } = {};
  try {
    body = (await request.json()) as { recordId?: unknown };
  } catch {
    body = {};
  }

  const recordId =
    typeof body.recordId === "string" ? body.recordId : undefined;
  const remaining = await processOcrQueueDb(recordId);
  return noStoreJson({ remaining }, { status: 200 });
}
