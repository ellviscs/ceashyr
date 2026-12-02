import { requireSession } from "@/server/auth/session";
import { noStoreJson, unauthorizedJson } from "@/server/http";
import {
  getAppSettingsDb,
  updateAppSettingsDb,
} from "@/server/repositories/settings";
import type { UpdateSettingsInput } from "@/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const session = await requireSession();
  if (!session) return unauthorizedJson();

  try {
    const settings = await getAppSettingsDb();
    return noStoreJson({ settings }, { status: 200 });
  } catch (err) {
    console.error("[GET /api/settings]", err);
    return noStoreJson(
      { ok: false, error: "Gagal memuat pengaturan global." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const session = await requireSession();
  if (!session) return unauthorizedJson();

  let body: Partial<UpdateSettingsInput>;
  try {
    body = (await request.json()) as Partial<UpdateSettingsInput>;
  } catch {
    return noStoreJson(
      { ok: false, error: "Payload pengaturan tidak valid." },
      { status: 400 }
    );
  }

  try {
    const result = await updateAppSettingsDb(
      {
        cashierMode: body.cashierMode as UpdateSettingsInput["cashierMode"],
      },
      session.email
    );

    if (!result.ok) {
      return noStoreJson(result, { status: 400 });
    }

    return noStoreJson(result, { status: 200 });
  } catch (err) {
    console.error("[PATCH /api/settings]", err);
    return noStoreJson(
      { ok: false, error: "Gagal menyimpan pengaturan global." },
      { status: 500 }
    );
  }
}
