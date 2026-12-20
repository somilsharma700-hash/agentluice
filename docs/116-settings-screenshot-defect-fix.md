# 116 — Settings screenshot defect fix (2026-12-20)

User screenshot: admin Settings phone par beech se khulta tha, sticky Menu bar
Two-factor heading kaat raha tha, Team me do "AgentLuice Admin" (ADMIN+OWNER)
confusion, "Confirm it's you" baar-baar, Disable bottom par kata.

Root causes + fixes:
- Nav me "Team & Roles" door /admin/settings#team par le jata tha (page beech
  se) aur Settings alag door tha — duplicate door hataya, Settings upar se
  khulta hai, Team usi page me hai. Direct #team link ke liye HashScroll +
  scroll-mt-40 sections par, html scroll-padding-top 152px (phone) / 96px.
- Duplicate naam: OWNER pehle sort, khud ka "(you)" + "Your account",
  dusra ADMIN "System admin" + "System account — fixed" (pehle galat
  "Owner — fixed" likha tha). Users screen par bhi wahi label.
- StepUpField label "Confirm it's you" -> "Confirm" (44px tap), team row ke
  role/disable forms ek "Manage" toggle ke peeche, phone par stacked.
- Admin content pb-28 phone par, taaki aakhri button browser toolbar ke
  peeche na kate.
- 2FA hataya nahi — sirf placement/layout saaf (user uske khilaf nahi).

Mistake-type checklist har admin screen: screenshots 10 screens x 390/1440
= 20/20 PASS, overflow 0 (scripts/admin-sendable-shots.mjs, local fresh build).
Settings 390 screenshot aankh se dekha: upar se khula, heading kata nahi.

Tests: tsc clean, build PASS, smoke 63/63, security 46/46.
Edge 29 pass / 10 fail local par — wajah local test-payments OFF + signup
rate-limit (checkout Active nahi hota local env me), is UI change se sambandh
nahi; live par test payments ON hain. Chhupaya nahi.

NOT TESTED: live-browser authenticated visual (Chromium tunnel), real device.
Score builder nahi badhata: overall 7/10, 8 gate FAIL (independent audit baki).
