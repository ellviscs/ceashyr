import { requireSession } from "@/server/auth/session";
import { noStoreJson, unauthorizedJson } from "@/server/http";
import {
  deleteOcrQueueItemDb,
  enqueueOfflineOcrDb,
  listOcrQueueDb,
} from "@/server/repositories/ocr";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const session = await requireSession();
  if (!session) return unauthorizedJson();

  const queue = await listOcrQueueDb();
  return noStoreJson({ queue }, { status: 200 });
}

export async function POST(request: Request) {
  const session = await requireSession();
  if (!session) return unauthorizedJson();

  let body: {
    fileName?: unknown;
    presetKey?: unknown;
    imagePreviewUrl?: unknown;
  };
  try {
    body = (await request.json()) as {
      fileName?: unknown;
      presetKey?: unknown;
      imagePreviewUrl?: unknown;
    };
  } catch {
    return noStoreJson(
      { error: "Payload antrean OCR tidak valid." },
      { status: 400 }
    );
  }

  const record = await enqueueOfflineOcrDb(
    typeof body.fileName === "string" ? body.fileName : "",
    typeof body.presetKey === "string" ? body.presetKey : undefined,
    typeof body.imagePreviewUrl === "string" ? body.imagePreviewUrl : undefined
  );

  return noStoreJson({ record }, { status: 201 });
}

export async function DELETE(request: Request) {
  const session = await requireSession();
  if (!session) return unauthorizedJson();

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id")?.trim();
  if (!id) {
    return noStoreJson({ error: "ID antrean wajib diisi." }, { status: 400 });
  }

  await deleteOcrQueueItemDb(id);
  return noStoreJson({ ok: true }, { status: 200 });
}
