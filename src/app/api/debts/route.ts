import { requireSession } from "@/server/auth/session";
import { noStoreJson, unauthorizedJson } from "@/server/http";
import { createDebtDb, listDebtsDb } from "@/server/repositories/debts";
import type { DebtFormInput } from "@/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const session = await requireSession();
  if (!session) return unauthorizedJson();

  const debts = await listDebtsDb();
  return noStoreJson({ debts }, { status: 200 });
}

export async function POST(request: Request) {
  const session = await requireSession();
  if (!session) return unauthorizedJson();

  let body: Partial<DebtFormInput>;
  try {
    body = (await request.json()) as Partial<DebtFormInput>;
  } catch {
    return noStoreJson(
      { ok: false, errors: { banner: "Payload catatan utang tidak valid." } },
      { status: 400 }
    );
  }

  const result = await createDebtDb(
    {
      customerName: typeof body.customerName === "string" ? body.customerName : "",
      productId: typeof body.productId === "string" ? body.productId : "",
      qty: typeof body.qty === "string" ? body.qty : String(body.qty ?? ""),
      note: typeof body.note === "string" ? body.note : "",
    },
    session.email
  );

  if (!result.ok) {
    return noStoreJson(result, { status: 400 });
  }
  return noStoreJson(result, { status: 201 });
}
