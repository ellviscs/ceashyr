import { requireSession } from "@/server/auth/session";
import { noStoreJson, unauthorizedJson } from "@/server/http";
import {
  createTransactionDb,
  getDailyClosingDb,
  listTransactionsDb,
} from "@/server/repositories/transactions";
import type { CartItem } from "@/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const session = await requireSession();
  if (!session) return unauthorizedJson();

  const { searchParams } = new URL(request.url);
  const closingDateKey = searchParams.get("closingDateKey");
  if (closingDateKey) {
    const closing = await getDailyClosingDb(closingDateKey);
    return noStoreJson({ closing }, { status: 200 });
  }

  const transactions = await listTransactionsDb();
  return noStoreJson({ transactions }, { status: 200 });
}

export async function POST(request: Request) {
  const session = await requireSession();
  if (!session) return unauthorizedJson();

  let body: { items?: unknown };
  try {
    body = (await request.json()) as { items?: unknown };
  } catch {
    return noStoreJson(
      { ok: false, error: "Payload transaksi tidak valid." },
      { status: 400 }
    );
  }

  const items = Array.isArray(body.items) ? (body.items as CartItem[]) : [];
  const result = await createTransactionDb(items, session.email);
  if (!result.ok) {
    return noStoreJson(result, { status: 400 });
  }
  return noStoreJson(result, { status: 201 });
}
