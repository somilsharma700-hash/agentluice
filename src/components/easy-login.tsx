"use client";
import { useState } from "react";
import { startAuthentication, startRegistration, browserSupportsWebAuthn } from "@simplewebauthn/browser";

const btn = "flex min-h-11 w-full items-center justify-center gap-2.5 rounded-xl border border-line-strong bg-surface px-4 py-2.5 text-sm font-semibold text-ink transition hover:border-accent disabled:opacity-60";

export function EasyLogin({ google, next }: { google: boolean; next: string }) {
  const [busy, setBusy] = useState(""); const [error, setError] = useState("");
  async function passkey() {
    setError(""); setBusy("passkey");
    try {
      if (!browserSupportsWebAuthn()) throw new Error("This browser does not support passkeys. Use email and password.");
      const options = await (await fetch("/api/auth/passkey/login/options", { method: "POST" })).json();
      const response = await startAuthentication({ optionsJSON: options });
      const res = await fetch("/api/auth/passkey/login/verify", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ response, next, remember: (document.getElementById("remember-me") as HTMLInputElement | null)?.checked ?? true }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Passkey login failed.");
      window.location.href = data.redirect || "/dashboard";
    } catch (e: any) {
      if (e?.name !== "NotAllowedError") setError(e?.message || "Passkey login failed.");
      setBusy("");
    }
  }
  if (!google) return (
    <div className="space-y-2">
      <button type="button" className={btn} disabled={!!busy} onClick={passkey}>
        {busy ? "Waiting for Face ID / fingerprint…" : "Log in with Face ID / passkey"}
      </button>
      {error && <p className="text-sm text-brick" role="alert">{error}</p>}
    </div>
  );
  return (
    <div className="space-y-2">
      <a className={btn} href={`/api/auth/google/start${next ? `?next=${encodeURIComponent(next)}` : ""}`}
        onClick={(e) => { const r = (document.getElementById("remember-me") as HTMLInputElement | null)?.checked ?? true;
          e.currentTarget.href = `/api/auth/google/start?remember=${r ? "1" : "0"}${next ? `&next=${encodeURIComponent(next)}` : ""}`; }}>
        <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden><path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.7-.4-3.9z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.7-.4-3.9z"/></svg>
        Continue with Google
      </a>
      <button type="button" className={btn} disabled={!!busy} onClick={passkey}>
        {busy ? "Waiting for Face ID / fingerprint…" : "Log in with Face ID / passkey"}
      </button>
      {error && <p className="text-sm text-brick" role="alert">{error}</p>}
    </div>
  );
}

export function AddPasskey() {
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState(""); const [credential, setCredential] = useState("");
  async function add() {
    setBusy(true); setMsg("");
    try {
      if (!browserSupportsWebAuthn()) throw new Error("This browser does not support passkeys.");
      const options = await (await fetch("/api/auth/passkey/register/options", { method: "POST" })).json();
      if (options.error) throw new Error(options.error);
      const response = await startRegistration({ optionsJSON: options });
      const res = await fetch("/api/auth/passkey/register/verify", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ response, credential, label: navigator.platform || "Passkey" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not add passkey.");
      setMsg("Passkey added. Next time, log in with Face ID / fingerprint — no password typing.");
    } catch (e: any) {
      if (e?.name !== "NotAllowedError") setMsg(e?.message || "Could not add passkey.");
    } finally { setBusy(false); }
  }
  return (
    <div>
      <input type="password" value={credential} onChange={(e) => setCredential(e.target.value)}
        placeholder="Password or authenticator code (only if asked)" autoComplete="current-password"
        className="mb-2 min-h-11 w-full rounded-xl border border-line-strong bg-surface px-4 py-2.5 text-base text-ink" />
      <button type="button" className={btn} disabled={busy} onClick={add}>
        {busy ? "Waiting for Face ID / fingerprint…" : "Add Face ID / passkey to this device"}
      </button>
      {msg && <p className="mt-2 text-sm text-ink-soft" role="status">{msg}</p>}
    </div>
  );
}

export function RevokePasskey({ id }: { id: string }) {
  const [msg, setMsg] = useState("");
  async function revoke() {
    const credential = window.prompt("Enter your password or authenticator code to remove this passkey") ?? "";
    const res = await fetch("/api/auth/passkey/revoke", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, credential }) });
    const data = await res.json();
    if (res.ok && data.ok) window.location.reload(); else setMsg(data.error || "Could not remove.");
  }
  return <span><button type="button" onClick={revoke} className="font-semibold text-brick tap-inline underline-offset-2 hover:underline">Remove</button>{msg && <span className="ml-2 text-brick">{msg}</span>}</span>;
}
export function UnlinkGoogle() {
  const [msg, setMsg] = useState("");
  async function unlink() {
    const credential = window.prompt("Enter your password or authenticator code to unlink Google") ?? "";
    const res = await fetch("/api/auth/google/unlink", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ credential }) });
    const data = await res.json();
    if (res.ok) window.location.reload(); else setMsg(data.error || "Could not unlink.");
  }
  return <span><button type="button" onClick={unlink} className="font-semibold text-brick tap-inline underline-offset-2 hover:underline">Unlink Google</button>{msg && <span className="ml-2 text-brick">{msg}</span>}</span>;
}
