import { requireSession } from "@/server/auth/session";
import { noStoreJson, unauthorizedJson } from "@/server/http";
import {
  createIncomingGoodsDb,
  listIncomingGoodsDb,
} from "@/server/repositories/incoming-goods";
import type { IncomingGoodsFormInput } from "@/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const session = await requireSession();
  if (!session) return unauthorizedJson();

  const records = await listIncomingGoodsDb();
  return noStoreJson({ records }, { status: 200 });
}

export async function POST(request: Request) {
  const session = await requireSession();
  if (!session) return unauthorizedJson();

  let body: Partial<IncomingGoodsFormInput>;
  try {
    body = (await request.json()) as Partial<IncomingGoodsFormInput>;
  } catch {
    return noStoreJson(
      { ok: false, errors: { banner: "Payload barang masuk tidak valid." } },
      { status: 400 }
    );
  }

  const input: IncomingGoodsFormInput = {
    supplierName: typeof body.supplierName === "string" ? body.supplierName : "",
    invoiceNumber: typeof body.invoiceNumber === "string" ? body.invoiceNumber : "",
    receivedDate: typeof body.receivedDate === "string" ? body.receivedDate : "",
    productId: typeof body.productId === "string" ? body.productId : "",
    noteQty: typeof body.noteQty === "string" ? body.noteQty : String(body.noteQty ?? ""),
    receivedQty: typeof body.receivedQty === "string" ? body.receivedQty : String(body.receivedQty ?? ""),
    note: typeof body.note === "string" ? body.note : "",
  };

  const result = await createIncomingGoodsDb(input, session.email);
  if (!result.ok) {
    return noStoreJson(result, { status: 400 });
  }
  return noStoreJson(result, { status: 201 });
}
