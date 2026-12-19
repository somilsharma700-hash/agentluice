# Easy login — Google, passkey (Face ID), remember-me

User order 2026-12-19: "sab karo" (Google + Face ID/passkey + long session).
Admin password NOT removed: a public no-password admin would hand every
client's data to anyone with the link. Easy ≠ open.

## What shipped (code)
- **Google login** (`/api/auth/google/start|callback`): OIDC code flow,
  PKCE S256, state + nonce in httpOnly cookie, ID token verified against
  Google JWKS (issuer + audience), `email_verified` required. Linking:
  by `googleSub`, else verified-email match links ONLY if local email was already verified (pre-hijacking guard; unverified accounts log in with password first),
  else creates **CLIENT only** (Google can never mint staff). A second
  Google account cannot hijack an already-linked email.
- **Passkey / Face ID** (`@simplewebauthn/server`+`browser`, verified
  library): register from Dashboard → Security & passkey (also admin via
  same account), discoverable login from /login, user-verification
  required (Face ID/fingerprint/PIN), challenges hashed + single-use +
  5-min expiry, counter stored. Passkey UV satisfies staff MFA
  (phishing-resistant); step-up still gates refund/team.
- **Remember-me** (checkbox, default on): client 30 days, Owner/Admin
  trusted device 7 days, other staff 12h (unchanged), MFA-pending 15m.
  Session records `remember` + `authMethod`.
- Staff Google login still goes through TOTP MFA exactly like password.

## Env slots (no fake success without keys)
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` — until set, Google button
  is hidden and `/api/auth/google/start` returns an honest error.
- Redirect URI to register in Google Cloud Console:
  `https://agentluice.vercel.app/api/auth/google/callback`
  (APP_URL based; add localhost URI for local testing if needed.)
- Passkeys need no keys. RP ID = APP_URL hostname — passkeys are bound
  to the domain; when the real domain is bought, users re-add passkeys.

## Schema
`User.googleSub` unique, `Passkey`, `AuthChallenge`,
`Session.remember/authMethod`. Migrations sqlite + postgres
`20261219040000_easy_login`.

## Evidence
- `scripts/easy-auth-test.ts` 15/15 (session lengths, CLIENT-only
  creation, hijack block, challenge replay/kind blocks).
- TypeScript clean, production build pass.
- Independent security check: first FAIL 6.5/10 (2 High: pre-hijacking
  auto-link, passkey add without re-auth + no revoke). Fixed same round:
  verified-only linking, passkey add/revoke + Google unlink with re-auth
  (fresh session <10m or password/TOTP), mustChangePassword block,
  remember checkbox wired, IP rate limits, generic passkey errors,
  challenge cookie binding, grace-expired passkey -> MFA enrollment.

## Remaining (parent/browser)
- Create Google Cloud OAuth client (browser, user Google account),
  set env in Vercel securely, redeploy bundle with mobile/persona teams.
- Real-device Face ID test by user after deploy (add passkey once from
  Dashboard → Security & passkey, then log out/in).
