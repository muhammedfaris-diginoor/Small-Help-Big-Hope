import crypto from "node:crypto";
import { cookies } from "next/headers";
import { getEnvConfig } from "./env";

export const ADMIN_COOKIE_NAME = "shbh_admin_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24; // 24 hours

function signTokenPayload(payloadB64: string, secret: string): string {
  return crypto
    .createHmac("sha256", secret)
    .update(payloadB64)
    .digest("base64url");
}

export function createAdminSessionToken(): string {
  const { adminSessionSecret } = getEnvConfig();
  const payload = JSON.stringify({
    role: "organizer",
    exp: Date.now() + SESSION_TTL_MS,
  });
  const payloadB64 = Buffer.from(payload, "utf8").toString("base64url");
  const sig = signTokenPayload(payloadB64, adminSessionSecret);
  return `${payloadB64}.${sig}`;
}

export function verifyAdminSessionToken(token: string | undefined): boolean {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payloadB64, sig] = parts;
  const { adminSessionSecret } = getEnvConfig();
  const expected = signTokenPayload(payloadB64, adminSessionSecret);
  if (sig.length !== expected.length) return false;
  const valid = crypto.timingSafeEqual(
    Buffer.from(sig, "utf8"),
    Buffer.from(expected, "utf8")
  );
  if (!valid) return false;
  try {
    const parsed = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf8")
    ) as { role?: string; exp?: number };
    return (
      parsed.role === "organizer" &&
      typeof parsed.exp === "number" &&
      parsed.exp > Date.now()
    );
  } catch {
    return false;
  }
}

export function verifyAdminPassword(inputPassword: string): boolean {
  const { adminPassword } = getEnvConfig();
  if (!adminPassword || !inputPassword) return false;
  const a = Buffer.from(adminPassword, "utf8");
  const b = Buffer.from(inputPassword, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  return verifyAdminSessionToken(token);
}
