import { NextResponse } from "next/server";

export function noStoreJson<T>(
  body: T,
  init?: ResponseInit
): NextResponse<T> {
  const response = NextResponse.json(body, init);
  response.headers.set("Cache-Control", "no-store, max-age=0");
  return response;
}

export function unauthorizedJson() {
  return noStoreJson(
    { ok: false, error: "Sesi tidak ditemukan atau sudah berakhir. Silakan masuk kembali." },
    { status: 401 }
  );
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim() || "local";
  }
  const realIp = request.headers.get("x-real-ip");
  return realIp?.trim() || "local";
}
