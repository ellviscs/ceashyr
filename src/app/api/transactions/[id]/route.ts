import { requireSession } from "@/server/auth/session";
import { noStoreJson, unauthorizedJson } from "@/server/http";
import { updateTransactionDb } from "@/server/repositories/transactions";
import type { UpdateTransactionInput } from "@/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await requireSession();
  if (!session) return unauthorizedJson();

  const { id } = await context.params;

  let body: Partial<UpdateTransactionInput>;
  try {
    body = (await request.json()) as Partial<UpdateTransactionInput>;
  } catch {
    return noStoreJson(
      { ok: false, error: "Payload pembaruan transaksi tidak valid." },
      { status: 400 }
    );
  }

  if (
    (body.recordingMode !== "closing_stock" &&
      body.recordingMode !== "per_sale") ||
    !Array.isArray(body.items)
  ) {
    return noStoreJson(
      { ok: false, error: "Format pembaruan transaksi tidak valid." },
      { status: 400 }
    );
  }

  const result = await updateTransactionDb(id, body as UpdateTransactionInput);
  if (!result.ok) {
    const isNotFound = result.error.includes("tidak ditemukan");
    return noStoreJson(result, { status: isNotFound ? 404 : 400 });
  }

  return noStoreJson(result, { status: 200 });
}
