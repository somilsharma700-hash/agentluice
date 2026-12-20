# 119 — Doc 112 remaining items round (2026-12-20)

Baseline live 4437144. Demo data theek (owner order), customer proof aur
2FA baad me (owner order) — in dono ko is round me chhua nahi.

## Doc 112 status update (doc 113-118 ke baad)
- R05 Full-page preview: PARTIAL -> is round me InstantPreview me
  "See the full page" toggle, pura SitePreview scrollable frame me.
- R07/R08/R10 visual: INV hi hai — live-browser visual NOT TESTED.
- R09 Builder timed: live script 7/7 PASS, system time kul 2,446ms
  (templates 355, builder 419, generate 212, review 320, suggestion
  181, publish 220, public 169). Human 9-minute run ab bhi NOT TESTED,
  claim nahi.
- R13 CRM pagination/search/bulk: VC (doc 113/118 live).
- R14 Lead timeline/saved views: MISSING -> is round me dono bane:
  saved views (New / Follow-up overdue / Unassigned, URL state) aur
  har lead card me Timeline (created + audit events + follow-up due).
- R15 Preview-before-approve: VC (doc 114 E2E 17/17).
- R17 Support priority/assignee, R18 Renewal-value: VC (doc 114 live).
- R22 Proof/pilot: MISSING, customer baad me — fake nahi banega.
- R23 Pilot terms: PARTIAL, proposal doc 110, approval baki.
- R24 Account export/deletion: VC local E2E + live markers (doc 117/118);
  live deletion unproven (owner par test nahi hoga).
- R25 Owner MFA: PARTIAL, 2FA baad me (grace 2026-12-27).
- R26 Lighthouse/visual: BLOCKED, neeche exact blocker.

## Live visual + Lighthouse — routes tried this round
1. PageSpeed Insights API mobile: HTTP 429, quota exceeded for the day
   (project_number:583797351490). Hard stop, dobara try nahi.
2. Playwright Chromium proxy-env, direct, bypass — teeno
   ERR_TUNNEL_CONNECTION_FAILED live site par (2026-12-20 is round).
3. /opt/meta-chromium/chrome headless: launch hi band
   (Target page/context/browser closed, policy).
4. Snapshot-render ko live visual nahi bola gaya.
Unblock: parent live-browser task updated vault login ke saath, ya
PageSpeed quota reset (kal), ya VM proxy Chromium tunnel fix.

## Tests (local fresh build)
- tsc clean, build PASS, smoke 63/63, security-regression 46/46.
- Builder timing live 7/7 (upar).
Score: overall 7/10, 8 gate FAIL. Verdict: NOT COMPLETE —
visual/Lighthouse + pilot/renewal proof baki (customer baad me).
