import crypto from "node:crypto";
import { hashPassword } from "@/server/auth/password";
import { getDb } from "@/server/db/client";
import { noStoreJson } from "@/server/http";
import type { UserAccount } from "@/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  let body: { email?: unknown; password?: unknown; name?: unknown };
  try {
    body = (await request.json()) as {
      email?: unknown;
      password?: unknown;
      name?: unknown;
    };
  } catch {
    return noStoreJson(
      { ok: false, error: "Format permintaan pendaftaran tidak valid." },
      { status: 400 }
    );
  }

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password.trim() : "";
  const displayName =
    typeof body.name === "string" && body.name.trim()
      ? body.name.trim()
      : "Pengelola Kantin";

  if (!email || !EMAIL_REGEX.test(email)) {
    return noStoreJson(
      { ok: false, error: "Masukkan alamat email yang valid." },
      { status: 400 }
    );
  }

  if (password.length < 8) {
    return noStoreJson(
      { ok: false, error: "Kata sandi minimal 8 karakter." },
      { status: 400 }
    );
  }

  const db = await getDb();
  const existing = await db.execute({
    sql: "SELECT id FROM users WHERE email = ? LIMIT 1",
    args: [email],
  });
  if (existing.rows.length > 0) {
    return noStoreJson(
      { ok: false, error: "Email sudah terdaftar pada sistem." },
      { status: 409 }
    );
  }

  const id = `acc-${crypto.randomUUID()}`;
  const passwordHash = await hashPassword(password);
  const now = new Date().toISOString();

  await db.execute({
    sql: `INSERT INTO users (id, email, password_hash, role, name, created_at, updated_at)
          VALUES (?, ?, ?, 'pengelola', ?, ?, ?)`,
    args: [id, email, passwordHash, displayName, now, now],
  });

  const account: UserAccount = {
    id,
    email,
    role: "pengelola",
    name: displayName,
    label: `Pengelola • ${email}`,
    redirectPath: "/ketua",
  };

  return noStoreJson({ ok: true, account }, { status: 201 });
}
