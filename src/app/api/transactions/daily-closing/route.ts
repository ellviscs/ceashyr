import { requireSession } from "@/server/auth/session";
import { noStoreJson, unauthorizedJson } from "@/server/http";
import { recordDailyClosingDb } from "@/server/repositories/transactions";
import type { DailyClosingInput } from "@/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const session = await requireSession();
  if (!session) return unauthorizedJson();

  let body: Partial<DailyClosingInput>;
  try {
    body = (await request.json()) as Partial<DailyClosingInput>;
  } catch {
    return noStoreJson(
      { ok: false, error: "Payload tutup toko tidak valid." },
      { status: 400 }
    );
  }

  if (
    typeof body.dateKey !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(body.dateKey) ||
    !Array.isArray(body.items)
  ) {
    return noStoreJson(
      { ok: false, error: "Format tanggal atau rincian stok tutup toko tidak valid." },
      { status: 400 }
    );
  }

  const result = await recordDailyClosingDb(
    {
      dateKey: body.dateKey,
      items: body.items,
      cashierEmail: session.email,
    },
    session.email
  );

  if (!result.ok) {
    const isDuplicate = result.error.includes("sudah dicatat sebelum tutup toko");
    return noStoreJson(result, { status: isDuplicate ? 409 : 400 });
  }
  return noStoreJson(result, { status: 201 });
}
