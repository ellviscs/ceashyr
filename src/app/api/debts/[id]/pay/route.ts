import { requireSession } from "@/server/auth/session";
import { noStoreJson, unauthorizedJson } from "@/server/http";
import { markDebtPaidDb } from "@/server/repositories/debts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await requireSession();
  if (!session) return unauthorizedJson();

  const { id } = await context.params;
  const result = await markDebtPaidDb(id);
  if (!result.ok) {
    const isNotFound = result.error.includes("tidak ditemukan");
    return noStoreJson(result, { status: isNotFound ? 404 : 400 });
  }

  return noStoreJson(result, { status: 200 });
}
