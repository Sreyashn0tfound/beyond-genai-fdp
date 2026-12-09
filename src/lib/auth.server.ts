import crypto from "crypto";
import { cookies } from "next/headers";
import type { UserRole } from "@/lib/accounts.server";

export const SESSION_COOKIE_NAME = "fdp_session";

export interface SessionPayload {
  email: string;
  role: UserRole;
  name?: string;
  assignedDay?: number;
}

function getSecret(): string {
  return (
    process.env.AUTH_SECRET ||
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY ||
    "beyond-genai-ncet-2026-secret"
  );
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  if (!stored || !stored.includes(":")) return false;
  const [salt, key] = stored.split(":");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  if (key.length !== derived.length) return false;
  return crypto.timingSafeEqual(Buffer.from(key), Buffer.from(derived));
}

export function generateOtpCode(): string {
  return String(crypto.randomInt(100000, 1000000));
}

export function hashOtp(email: string, code: string): string {
  return crypto
    .createHmac("sha256", getSecret())
    .update(`${email.trim().toLowerCase()}:${code.trim()}`)
    .digest("hex");
}

export function signSessionToken(
  email: string,
  role: UserRole = "participant",
  extra?: { name?: string; assignedDay?: number }
): string {
  const payload = Buffer.from(
    JSON.stringify({
      email: email.trim().toLowerCase(),
      role,
      name: extra?.name,
      assignedDay: extra?.assignedDay,
      exp: Date.now() + 1000 * 60 * 60 * 24 * 14, // 14 days
    })
  ).toString("base64url");
  const sig = crypto.createHmac("sha256", getSecret()).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string | undefined): SessionPayload | null {
  if (!token || !token.includes(".")) return null;
  const [payload, sig] = token.split(".");
  const expected = crypto.createHmac("sha256", getSecret()).update(payload).digest("base64url");
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      email: string;
      role?: UserRole;
      name?: string;
      assignedDay?: number;
      exp: number;
    };
    if (!parsed.email || Date.now() > parsed.exp) return null;
    return {
      email: parsed.email,
      role: parsed.role || "participant",
      name: parsed.name,
      assignedDay: parsed.assignedDay,
    };
  } catch {
    return null;
  }
}

export async function getSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export async function getSessionEmail(): Promise<string | null> {
  const session = await getSession();
  return session ? session.email : null;
}

export async function setSessionCookie(
  email: string,
  role: UserRole = "participant",
  extra?: { name?: string; assignedDay?: number }
) {
  const store = await cookies();
  store.set(SESSION_COOKIE_NAME, signSessionToken(email, role, extra), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 14,
  });
}

export async function clearSessionCookie() {
  const store = await cookies();
  store.delete(SESSION_COOKIE_NAME);
}
