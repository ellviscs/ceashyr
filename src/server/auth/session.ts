import crypto from "node:crypto";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import { cacheDelete, cacheExpireTags, cacheGet, cacheSet } from "@/server/cache";
import { getDb } from "@/server/db/client";
import type { SessionState, UserRole } from "@/types";

export const SESSION_COOKIE_NAME = "ceashyr_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 hari

const SESSION_TOKEN_REGEX = /^[a-f0-9]{64}$/i;

export function hashSessionToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken, "utf8").digest("hex");
}

function buildRoleLabel(role: UserRole, email: string): string {
  return role === "ketua_kwu"
    ? `Admin • ${email}`
    : `Pengelola • ${email}`;
}

export async function createSession(
  userId: string
): Promise<{ rawToken: string; expiresAt: string }> {
  const db = await getDb();
  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashSessionToken(rawToken);
  const now = new Date();
  const expires = new Date(now.getTime() + SESSION_TTL_SECONDS * 1000);
  const nowIso = now.toISOString();
  const expiresIso = expires.toISOString();

  await db.execute({
    sql: "DELETE FROM sessions WHERE expires_at <= ?",
    args: [nowIso],
  });

  await db.execute({
    sql: `INSERT INTO sessions (token_hash, user_id, expires_at, created_at)
          VALUES (?, ?, ?, ?)`,
    args: [tokenHash, userId, expiresIso, nowIso],
  });

  return { rawToken, expiresAt: expiresIso };
}

export async function getSessionFromCookieValue(
  rawToken?: string | null
): Promise<SessionState | null> {
  if (!rawToken || !SESSION_TOKEN_REGEX.test(rawToken)) {
    return null;
  }

  const tokenHash = hashSessionToken(rawToken);
  const cacheKey = `session:${tokenHash}`;
  const cached = await cacheGet<SessionState>(cacheKey);
  if (cached) {
    return cached;
  }

  const db = await getDb();
  const nowIso = new Date().toISOString();

  const res = await db.execute({
    sql: `SELECT s.created_at AS session_created_at,
                 u.id AS user_id,
                 u.email AS email,
                 u.name AS name,
                 u.role AS role
          FROM sessions s
          INNER JOIN users u ON u.id = s.user_id
          WHERE s.token_hash = ? AND s.expires_at > ?
          LIMIT 1`,
    args: [tokenHash, nowIso],
  });

  const row = res.rows[0];
  if (!row) {
    return null;
  }

  const role = String(row.role) as UserRole;
  const email = String(row.email);
  const session: SessionState = {
    accountId: String(row.user_id),
    email,
    name: String(row.name),
    role,
    label: buildRoleLabel(role, email),
    loggedInAt: String(row.session_created_at),
  };

  await cacheSet(cacheKey, session, {
    ttl: 300,
    tags: [cacheKey],
    name: "auth-session",
  });
  return session;
}

export async function getCurrentSession(): Promise<SessionState | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return getSessionFromCookieValue(token);
}

export async function requireSession(): Promise<SessionState | null> {
  return getCurrentSession();
}

export async function revokeSession(rawToken?: string | null): Promise<void> {
  if (!rawToken || !SESSION_TOKEN_REGEX.test(rawToken)) {
    return;
  }
  const db = await getDb();
  const tokenHash = hashSessionToken(rawToken);
  await db.execute({
    sql: "DELETE FROM sessions WHERE token_hash = ?",
    args: [tokenHash],
  });
  await Promise.all([
    cacheDelete(`session:${tokenHash}`),
    cacheExpireTags(`session:${tokenHash}`),
  ]);
}

export function attachSessionCookie(
  response: NextResponse,
  rawToken: string
): void {
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: rawToken,
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
    secure: process.env.NODE_ENV === "production",
  });
}

export function clearSessionCookie(response: NextResponse): void {
  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
    secure: process.env.NODE_ENV === "production",
  });
}
