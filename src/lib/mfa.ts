// Louis Agent MFA — TOTP (RFC 6238 / RFC 4226) implemented with node:crypto.
// No new dependency: the algorithm is small, standard, and testable against
// the RFC test vectors (scripts/mfa-test.ts). Secrets are encrypted at rest
// with AES-256-GCM; the key comes from MFA_ENCRYPTION_KEY (32 bytes, hex or
// base64) in hosting settings — never from the database, never committed.
// Recovery codes are stored only as SHA-256 hashes and are single-use.
import {
  createCipheriv, createDecipheriv, createHash, createHmac,
  randomBytes, timingSafeEqual,
} from "crypto";

/** Roles that must use MFA. ADMIN is the legacy Owner-equivalent (docs/48),
 *  so it is included — otherwise the seeded admin would bypass the rule. */
export const MFA_REQUIRED_ROLES = ["OWNER", "ADMIN", "FINANCE", "MANAGER"] as const;
export const mfaRequiredForRole = (role: string | null | undefined): boolean =>
  (MFA_REQUIRED_ROLES as readonly string[]).includes(role ?? "");

/** Days a required-role account may sign in before enrollment becomes
 *  mandatory. After the grace window sign-in still works, but the session
 *  is restricted to the enrollment screen until MFA is set up — the owner
 *  can never be locked out by this feature alone. */
export const MFA_GRACE_DAYS = 7;
/** Step-up re-authentication stays valid this long for sensitive actions. */
export const STEP_UP_MINUTES = 5;
export const stepUpValid = (until: Date | null | undefined, now = new Date()): boolean =>
  !!until && until.getTime() > now.getTime();

// ---------- Base32 (RFC 4648, no padding — authenticator-app convention) ----------
const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
export function base32Encode(buf: Buffer): string {
  let bits = 0, value = 0, out = "";
  for (const byte of buf) {
    value = (value << 8) | byte; bits += 8;
    while (bits >= 5) { out += B32[(value >>> (bits - 5)) & 31]; bits -= 5; }
  }
  if (bits > 0) out += B32[(value << (5 - bits)) & 31];
  return out;
}
export function base32Decode(s: string): Buffer {
  const clean = s.toUpperCase().replace(/[\s=-]/g, "");
  let bits = 0, value = 0; const out: number[] = [];
  for (const ch of clean) {
    const idx = B32.indexOf(ch);
    if (idx === -1) throw new Error("invalid base32");
    value = (value << 5) | idx; bits += 5;
    if (bits >= 8) { out.push((value >>> (bits - 8)) & 255); bits -= 8; }
  }
  return Buffer.from(out);
}

// ---------- TOTP ----------
export const TOTP_PERIOD_SECONDS = 30;
export const generateTotpSecret = (): string => base32Encode(randomBytes(20)); // 160-bit

export function totpCode(secretBase32: string, atMs = Date.now(), digits = 6): string {
  const counter = Math.floor(atMs / 1000 / TOTP_PERIOD_SECONDS);
  return hotpCode(secretBase32, counter, digits);
}
export function hotpCode(secretBase32: string, counter: number, digits = 6): string {
  const msg = Buffer.alloc(8);
  msg.writeBigUInt64BE(BigInt(counter));
  const mac = createHmac("sha1", base32Decode(secretBase32)).update(msg).digest();
  const offset = mac[mac.length - 1] & 0x0f;
  const binary = ((mac[offset] & 0x7f) << 24) | (mac[offset + 1] << 16) |
    (mac[offset + 2] << 8) | mac[offset + 3];
  return String(binary % 10 ** digits).padStart(digits, "0");
}

/**
 * Verify a 6-digit code with a ±1 step window for clock drift.
 * Returns the matched counter (store it; a code at or below the last
 * accepted counter must be rejected so a captured code cannot be replayed
 * inside its window), or null when the code does not match.
 */
export function verifyTotp(
  secretBase32: string, code: string, atMs = Date.now(), lastAcceptedCounter = -1,
): number | null {
  const clean = String(code ?? "").replace(/\s/g, "");
  if (!/^\d{6}$/.test(clean)) return null;
  const counter = Math.floor(atMs / 1000 / TOTP_PERIOD_SECONDS);
  for (const c of [counter, counter - 1, counter + 1]) {
    if (c <= lastAcceptedCounter) continue;
    const expected = Buffer.from(hotpCode(secretBase32, c));
    const given = Buffer.from(clean);
    if (expected.length === given.length && timingSafeEqual(expected, given)) return c;
  }
  return null;
}

export const otpauthUri = (email: string, secretBase32: string): string =>
  `otpauth://totp/${encodeURIComponent(`Louis Agent:${email}`)}` +
  `?secret=${secretBase32}&issuer=${encodeURIComponent("Louis Agent")}&digits=6&period=30`;

// ---------- Secret encryption at rest (AES-256-GCM) ----------
export function mfaEncryptionKey(env: NodeJS.ProcessEnv = process.env): Buffer | null {
  const raw = (env.MFA_ENCRYPTION_KEY ?? "").trim();
  if (!raw) return null;
  const buf = /^[0-9a-fA-F]{64}$/.test(raw) ? Buffer.from(raw, "hex") : Buffer.from(raw, "base64");
  return buf.length === 32 ? buf : null;
}
export const mfaConfigured = (): boolean => mfaEncryptionKey() !== null;

/** Format: v1.<iv>.<authTag>.<ciphertext> (base64url parts). */
export function encryptSecret(plain: string, key = mfaEncryptionKey()): string {
  if (!key) throw new Error("MFA_ENCRYPTION_KEY is not set (32 bytes, hex or base64)");
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const ct = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return ["v1", iv, cipher.getAuthTag(), ct].map((p) =>
    typeof p === "string" ? p : p.toString("base64url")).join(".");
}
export function decryptSecret(stored: string, key = mfaEncryptionKey()): string {
  if (!key) throw new Error("MFA_ENCRYPTION_KEY is not set (32 bytes, hex or base64)");
  const [v, iv, tag, ct] = String(stored ?? "").split(".");
  if (v !== "v1" || !iv || !tag || !ct) throw new Error("unrecognised MFA secret format");
  const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(iv, "base64url"));
  decipher.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(ct, "base64url")), decipher.final()]).toString("utf8");
}

// ---------- Recovery codes (hashed, single-use) ----------
const hashRecovery = (code: string) =>
  createHash("sha256").update(code.toUpperCase().replace(/[^A-Z0-9]/g, "")).digest("hex");

export function generateRecoveryCodes(count = 8): { plain: string[]; hashes: string[] } {
  const plain: string[] = [];
  for (let i = 0; i < count; i++) {
    const raw = base32Encode(randomBytes(8)).slice(0, 12); // 12 chars, grouped for reading
    plain.push(`${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}`);
  }
  return { plain, hashes: plain.map(hashRecovery) };
}

/** Consume one recovery code. Returns the remaining hashes, or null. */
export function consumeRecoveryCode(hashes: string[], code: string): string[] | null {
  const target = Buffer.from(hashRecovery(String(code ?? "")));
  const idx = hashes.findIndex((h) => {
    const b = Buffer.from(h);
    return b.length === target.length && timingSafeEqual(b, target);
  });
  return idx === -1 ? null : hashes.filter((_, i) => i !== idx);
}
export const parseRecoveryHashes = (raw: string | null | undefined): string[] => {
  try { const v = JSON.parse(raw ?? "[]"); return Array.isArray(v) ? v.filter((x) => typeof x === "string") : []; }
  catch { return []; }
};
