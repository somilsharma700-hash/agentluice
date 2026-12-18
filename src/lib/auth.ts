import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { createHash, randomBytes } from "crypto";
import bcrypt from "bcryptjs";
import { db } from "./db";

const COOKIE = "al_session";
export const hashToken = (t: string) => createHash("sha256").update(t).digest("hex");
export const hashPassword = (p: string) => bcrypt.hash(p, 10);
export const verifyPassword = (p: string, h: string) => bcrypt.compare(p, h);

// Compared against when the email does not exist, so login timing does not
// reveal whether an account exists. Not a real credential.
export const DUMMY_PASSWORD_HASH = "$2b$10$1NTb/jlCuoZ/3ILj8/F8POrOJLx4Lg95mX1KDjmoxHtAJo7cQMu7q";

export const cookieSecure = () => process.env.NODE_ENV === "production";

/**
 * Return-to allowlist: only same-site paths, never auth pages (loop) and
 * never protocol-relative or backslash tricks. Preserves the plan/template
 * a guest chose before login/signup.
 */
export function safeNext(raw: string | null | undefined): string {
  const v = String(raw ?? "").trim();
  if (!v.startsWith("/") || v.startsWith("//") || v.includes("\\") || v.length > 300) return "";
  if (/^\/(login|signup|forgot|reset)(\/|$|\?)/.test(v)) return "";
  return v;
}

export async function clientIp(): Promise<string> {
  try {
    const h = await headers();
    return (h.get("x-forwarded-for") ?? "").split(",")[0].trim().slice(0, 64);
  } catch { return ""; }
}

export async function createSession(userId: string, role: string) {
  const token = randomBytes(32).toString("hex");
  const hours = role === "ADMIN" ? 12 : 24 * 7; // admin sessions short-lived
  // Clean expired sessions for this user on each login.
  await db.session.deleteMany({ where: { userId, expiresAt: { lt: new Date() } } }).catch(() => {});
  await db.session.create({
    data: { userId, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + hours * 3600000) },
  });
  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true, sameSite: "lax", path: "/",
    maxAge: hours * 3600, secure: cookieSecure(),
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await db.session.deleteMany({ where: { tokenHash: hashToken(token) } });
  jar.delete(COOKIE);
}

/** Current user, with passwordHash never loaded. */
export async function currentUser() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  const session = await db.session.findUnique({
    where: { tokenHash: hashToken(token) },
    select: {
      expiresAt: true,
      user: {
        select: {
          id: true, name: true, email: true, phone: true, role: true,
          disabled: true, createdAt: true,
        },
      },
    },
  });
  if (!session || session.expiresAt < new Date() || session.user.disabled) return null;
  return session.user;
}

export async function requireUser() {
  const user = await currentUser();
  if (!user) {
    // Preserve intent: middleware stamps the requested path so login/signup
    // can return the user to the plan/template they chose.
    let next = "";
    try { next = safeNext((await headers()).get("x-pathname")); } catch { /* no header */ }
    redirect(next ? `/login?next=${encodeURIComponent(next)}` : "/login");
  }
  return user;
}

export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "ADMIN") redirect("/dashboard");
  return user;
}

/** Rate limit by email AND by IP (rotating emails does not defeat it). */
export async function rateLimited(email: string, kind: string, max: number, windowMin: number) {
  const since = new Date(Date.now() - windowMin * 60000);
  const ip = await clientIp();
  const [byEmail, byIp] = await Promise.all([
    db.authAttempt.count({
      where: { email: email.toLowerCase(), kind, success: false, createdAt: { gte: since } },
    }),
    ip
      ? db.authAttempt.count({ where: { ip, kind, success: false, createdAt: { gte: since } } })
      : Promise.resolve(0),
  ]);
  return byEmail >= max || byIp >= max * 4;
}

export async function recordAttempt(email: string, kind: string, success: boolean) {
  const ip = await clientIp();
  await db.authAttempt
    .create({ data: { email: email.toLowerCase(), kind, success, ip } })
    .catch(() => {});
  // Prune old attempts so the table cannot grow without bound.
  await db.authAttempt
    .deleteMany({ where: { createdAt: { lt: new Date(Date.now() - 7 * 86400000) } } })
    .catch(() => {});
}

// Purpose-bound admin content-access grant (see adminViewWorkspaceAction).
export const ADMIN_GRANT_COOKIE = "la_admin_grant";
export const ADMIN_GRANT_MINUTES = 15;
