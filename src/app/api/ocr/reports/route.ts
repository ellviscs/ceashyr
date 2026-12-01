import { requireSession } from "@/server/auth/session";
import { noStoreJson, unauthorizedJson } from "@/server/http";
import {
  listOcrReportsDb,
  saveDigitalOcrReportDb,
} from "@/server/repositories/ocr";
import type { OcrExtractedItem } from "@/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const session = await requireSession();
  if (!session) return unauthorizedJson();

  const reports = await listOcrReportsDb();
  return noStoreJson({ reports }, { status: 200 });
}

export async function POST(request: Request) {
  const session = await requireSession();
  if (!session) return unauthorizedJson();

  let body: {
    items?: unknown;
    fileName?: unknown;
    imagePreviewUrl?: unknown;
  };
  try {
    body = (await request.json()) as {
      items?: unknown;
      fileName?: unknown;
      imagePreviewUrl?: unknown;
    };
  } catch {
    return noStoreJson(
      { error: "Payload laporan OCR tidak valid." },
      { status: 400 }
    );
  }

  const items = Array.isArray(body.items) ? (body.items as OcrExtractedItem[]) : [];
  const fileName =
    typeof body.fileName === "string" && body.fileName.trim()
      ? body.fileName.trim()
      : "rekap-kertas.jpg";
  const imagePreviewUrl =
    typeof body.imagePreviewUrl === "string" ? body.imagePreviewUrl : undefined;

  const report = await saveDigitalOcrReportDb(
    items,
    fileName,
    imagePreviewUrl
  );
  return noStoreJson({ report }, { status: 201 });
}
