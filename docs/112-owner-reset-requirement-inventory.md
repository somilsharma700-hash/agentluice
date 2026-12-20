# 112 — Owner reset + Requirement Inventory (Master Scope)

Tareekh: 2026-12-20 ~16:05 IST. Scope lock: PDF Phase 1, prices locked.
Score sach: user-eye 7.5/10, code 7.5/10, overall 7/10 — 8 gate FAIL.

## Owner login blocker — SOLVED
- Vercel CLI login somilsharma700-1334, team somil-ab2d, project agentluice.
- `vercel env pull` production: DATABASE_URL sensitive placeholder, pull
  nahi hota. Isliye DB-direct route band, seed-rotation route use hua.
- Seed fix push (ab7c4af): rotation par OWNER role preserve,
  disabled=false, mustChangePassword=false, sessions revoke.
- SEED_OWNER=1 guard push (428e41f, 4c54622): owner account ka role
  OWNER set. Env vars set karke redeploy, phir saare temporary env
  (ADMIN_SEED_PASSWORD, SEED_ROTATE_ADMIN, SEED_OWNER,
  ALLOW_ADMIN_PROMOTION) hata diye, final redeploy Ready.
- Live verify (HTTP, access-file password, print nahi): login 303,
  session cookie, /admin 200, role "OWNER" shell me confirm.
  MFA setup notice, grace 2026-12-27 tak.
- Access file PENDING ACTIVATION hata diya, mode 600.
  /tmp/al-prod.env delete. Password chat/report me kahin nahi.
- Live version 4c54622, Postgres, jobs parked 14/due 0/dead 0.
- NOT TESTED: live-browser visual screenshots (parent browser chahiye;
  saved vault login purana hai, access file wala password vault me
  update karna hoga ya parent secure route use kare), Lighthouse.

## Requirement inventory (PDF Phase 1, status evidence-based)
Status: VC=VERIFIED COMPLETE, INV=IMPLEMENTED-NOT VERIFIED,
PARTIAL, MISSING, DEFERRED (owner), BLOCKED.

| ID | Requirement | Role/Screen | Status | Evidence |
|---|---|---|---|---|
| R01 | Marketing site, plans monthly/yearly | Visitor | VC | doc 104/107, live 200, prices sahi |
| R02 | Website ₹999, WhatsApp/GEO ₹1,499, Social ₹4,999, Ads ₹5,999, yearly 10x | Visitor | VC | live check doc 109 |
| R03 | Templates 12, 10 included 2 premium | Visitor/Builder | VC | live "Showing 6 of 12" |
| R04 | Try-before-pay preview bina account | Visitor /builder | VC | doc 104 live |
| R05 | Full-page generated preview | Builder | PARTIAL | thumb hai, full nahi (doc 108) |
| R06 | Signup → checkout → Active + invoice | Client | VC (test payment) | doc 107; real payment DEFERRED |
| R07 | Client dashboard Active/Upgrade | Client | INV | HTTP/snapshot, live-browser NOT TESTED |
| R08 | Domain setup client dashboard | Client | INV | doc 104; own domain DEFERRED |
| R09 | Builder generate/review/publish | Client | PARTIAL | timed 9-min run NOT TESTED |
| R10 | Admin Today/Analytics/CRM/Delivery/Support | Owner/staff | INV | login+role HTTP verify 2026-12-20; visual NOT TESTED |
| R11 | Analytics cards clickable, demo ₹39,480 alag labelled | Admin | VC | doc 105/106 live |
| R12 | Lead cards WhatsApp/Call, status, overdue | Admin CRM | VC | doc 100/106 |
| R13 | CRM pagination/search/bulk | Admin | INV | code me hai, live verify NOT TESTED |
| R14 | Lead timeline / saved views | Admin | MISSING | pilot me defer salah (doc 111) |
| R15 | Preview-before-approve field | Admin→Client | INV | field live doc 106, E2E NOT TESTED |
| R16 | Support queue oldest-first, 24h/72h target | Admin | VC | doc 97 |
| R17 | Support priority/assignee UI | Admin | MISSING | schema me priority hai |
| R18 | Renewal-value screen | Client | MISSING | doc 108 gap |
| R19 | Jobs parked wajah health/audit me | System | VC | live parked 14, due 0 |
| R20 | Email/AI provider | System | DEFERRED | owner-deferred, jobs parked |
| R21 | Real payment Razorpay | System | DEFERRED | test payments ON owner order |
| R22 | Proof/reviews/pilot client | Business | MISSING | zero, fake nahi banega |
| R23 | Pilot terms Website+WhatsApp | Business | PARTIAL | doc 110 proposal, approval baki |
| R24 | Account deletion/data export | Client | MISSING | doc 107 P2 |
| R25 | Owner MFA setup | Owner | PARTIAL | notice live, grace 2026-12-27 |
| R26 | Lighthouse live / real-device | Quality | BLOCKED | tunnel/429, parent browser route |
| R27 | Logo/tagline/Hindi/dark/motion | Product | DEFERRED | owner order |

## Agla sequence
1. Parent live-browser authenticated screenshots admin+client
   390+1440 (vault login update zaroori) + Lighthouse.
2. Preview E2E + CRM pagination live verify ek run me.
3. Renewal-value + support priority/assignee slice (owner haan).
4. Builder timed run desktop+mobile.
5. Fresh independent audit Devil/Guardian/Evidence Auditor.
Verdict abhi: NOT COMPLETE. 10/10 se peeche: live visual proof,
pilot proof, renewal proof.
