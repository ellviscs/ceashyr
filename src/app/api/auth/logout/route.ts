import { cookies } from "next/headers";
import {
  clearSessionCookie,
  revokeSession,
  SESSION_COOKIE_NAME,
} from "@/server/auth/session";
import { noStoreJson } from "@/server/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  await revokeSession(token);

  const response = noStoreJson({ ok: true }, { status: 200 });
  clearSessionCookie(response);
  return response;
}
