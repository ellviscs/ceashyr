import { getCurrentSession } from "@/server/auth/session";
import { noStoreJson } from "@/server/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getCurrentSession();
  return noStoreJson({ session }, { status: 200 });
}
