import { validateLoginInput } from "@/lib/validators";
import { verifyAgainstDummy, verifyPassword } from "@/server/auth/password";
import {
  checkLoginRateLimit,
  clearLoginFailures,
  getRateLimitKey,
  recordLoginFailure,
} from "@/server/auth/rate-limit";
import {
  attachSessionCookie,
  createSession,
} from "@/server/auth/session";
import { getDb } from "@/server/db/client";
import { getClientIp, noStoreJson } from "@/server/http";
import type { SessionState, UserRole } from "@/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let body: { email?: unknown; password?: unknown };
  try {
    body = (await request.json()) as { email?: unknown; password?: unknown };
  } catch {
    return noStoreJson(
      { ok: false, error: "Format permintaan login tidak valid." },
      { status: 400 }
    );
  }

  const email = typeof body.email === "string" ? body.email : "";
  const password = typeof body.password === "string" ? body.password : "";

  const fieldErrors = validateLoginInput(email, password);
  if (fieldErrors.email || fieldErrors.password) {
    return noStoreJson(
      {
        ok: false,
        fieldErrors,
        error: "Mohon isi email dan kata sandi terlebih dahulu.",
      },
      { status: 400 }
    );
  }

  const normalizedEmail = email.trim().toLowerCase();
  const rateKey = getRateLimitKey(getClientIp(request), normalizedEmail);
  const rateCheck = checkLoginRateLimit(rateKey);
  if (!rateCheck.allowed) {
    return noStoreJson(
      {
        ok: false,
        error: `Terlalu banyak percobaan login gagal. Coba lagi dalam ${Math.ceil(rateCheck.retryAfterSeconds / 60)} menit.`,
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(rateCheck.retryAfterSeconds),
        },
      }
    );
  }

  const db = await getDb();
  const res = await db.execute({
    sql: `SELECT id, email, password_hash, role, name
          FROM users
          WHERE email = ?
          LIMIT 1`,
    args: [normalizedEmail],
  });

  const row = res.rows[0];
  if (!row) {
    await verifyAgainstDummy(password.trim());
    recordLoginFailure(rateKey);
    return noStoreJson(
      {
        ok: false,
        error: "Email atau kata sandi tidak sesuai. Periksa kembali akun Anda.",
      },
      { status: 401 }
    );
  }

  const passwordValid = await verifyPassword(
    password.trim(),
    String(row.password_hash)
  );
  if (!passwordValid) {
    recordLoginFailure(rateKey);
    return noStoreJson(
      {
        ok: false,
        error: "Email atau kata sandi tidak sesuai. Periksa kembali akun Anda.",
      },
      { status: 401 }
    );
  }

  clearLoginFailures(rateKey);
  const userId = String(row.id);
  const role = String(row.role) as UserRole;
  const userEmail = String(row.email);
  const name = String(row.name);

  const { rawToken } = await createSession(userId);
  const session: SessionState = {
    accountId: userId,
    email: userEmail,
    name,
    role,
    label:
      role === "ketua_kwu"
        ? `Admin • ${userEmail}`
        : `Pengelola • ${userEmail}`,
    loggedInAt: new Date().toISOString(),
  };

  const response = noStoreJson(
    {
      ok: true,
      session,
      redirectPath: "/ketua",
    },
    { status: 200 }
  );
  attachSessionCookie(response, rawToken);
  return response;
}
