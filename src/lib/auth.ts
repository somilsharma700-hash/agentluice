import { cookies } from "next/headers";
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

export async function createSession(userId: string, role: string) {
  const token = randomBytes(32).toString("hex");
  const hours = role === "ADMIN" ? 12 : 24 * 7; // admin sessions short-lived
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
  if (!user) redirect("/login");
  return user;
}

export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "ADMIN") redirect("/dashboard");
  return user;
}

/** Rate limit: too many failed attempts for this email+kind in window. */
export async function rateLimited(email: string, kind: string, max: number, windowMin: number) {
  const since = new Date(Date.now() - windowMin * 60000);
  const count = await db.authAttempt.count({
    where: { email: email.toLowerCase(), kind, success: false, createdAt: { gte: since } },
  });
  return count >= max;
}

export async function recordAttempt(email: string, kind: string, success: boolean) {
  await db.authAttempt.create({ data: { email: email.toLowerCase(), kind, success } }).catch(() => {});
}

// Purpose-bound admin content-access grant (see adminViewWorkspaceAction).
export const ADMIN_GRANT_COOKIE = "la_admin_grant";
export const ADMIN_GRANT_MINUTES = 15;
