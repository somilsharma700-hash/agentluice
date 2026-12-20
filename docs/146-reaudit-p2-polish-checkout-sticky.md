# 146 — Re-audit P2 polish + checkout sticky (2026-12-21 night)

Base live 2af75ec (doc 145). Independent rubric+caps score at that
base: **6.5/10 diagnostic, 8 gate FAIL** (weakest critical 5.5 +
1.0; caps 7.5/7.0 not binding). Report:
workspace/your_files/agentluice-rubric-caps-score-2026-12-21.md

## Fixed
- Checkout phone sticky bar: plan, total, "no payment today" when
  applicable, Review & confirm/pay tap to the order summary
  (safe-area aware, spacer so content is never covered).
- Templates sticky filter slimmer on phone (top offset + padding).
- Customer language: "Register shape" -> "Example listing check",
  "Report shape" -> "Example report", "prompt suggestions" ->
  "suggestions", privacy "background job records" -> "automated
  task records".
- About contradiction: "on one monthly plan" -> "on simple monthly
  plans" (five services, each its own plan).
- Admin audit log times now explicitly Asia/Kolkata, column
  labelled "Time (IST)" (server timezone no longer leaks in).

## Still open from the big re-audit (honest)
- Placeholder demo contact live (user-ordered demo values; real
  swap + Owner 2FA at production-ready) — biggest score lever.
- Authenticated phone/laptop click recheck, real iPhone/Safari,
  Lighthouse/CLS: NOT TESTED (parent browser / real device).
- Phase-2 OS modules (bookings/customers/follow-ups/WhatsApp
  digest), monthly PDF report: not built, bucket C.
- Production Gate unchanged: real payment, legal identity, email,
  backup scheduler, custom domain, 2FA.
- Refund timeline in days: not invented; needs owner policy call.

## Tests
- TypeScript clean. Live smoke after deploy is the proof.
- Score not raised by builder: 6.5 diagnostic / 8 FAIL stands
  until independent recheck.
