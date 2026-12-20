# 144 — Test order wording + phone enquiry (2026-12-21 night)

Re-audit P0-1/P0-4. Base live f342e71. Entitlement unchanged by
founder order (test payment click-to-done, service Active for review);
what changed is every word that claimed money moved.

## Test order wording
- Notification + email (orders.ts): testMode now says "Test order
  complete - no payment taken", "Active for testing", test invoice.
  Real payment copy unchanged.
- Redirect notices (plan new/pending/renewal, template, resume,
  checkout/pay already-paid): same honest test wording; already-paid
  resume checks order.testMode.
- Team emails: "New test order (no payment taken)", not "paid/bought".
- Already honest, verified not re-done: Orders page "test payment -
  no money taken" + "Test invoice", paid totals exclude test,
  checkout page "no payment taken on this page today", zero-amount
  order refused in activateOrder and closed on resume.
- Remaining "Payment received" in code: Razorpay verify path and
  non-test branch only (grep evidence).

## Phone enquiry
- One helper src/lib/phone.ts indianMobile (10 digit, 6-9, +91/91/0
  allowed); contact/builder already used it, now shared.
- Published-site enquiry: was regex allowing 7-digit / 1-start
  numbers; now strict, stores normalised +91 number, specific error.
- Demo enquiry: was unconditional "Enquiry sent"; now name, consent,
  phone, email validated server-side, error shown on the form.
- Form pattern/title updated to the same Indian-mobile rule
  (aiforui verify prompt: real label, pattern, visible error).

## Tests
- Phone cases 8/8: 12345, abcdefghij, 1234567890, 123 rejected;
  98765 43210, +91..., 0... accepted normalised.
- TypeScript clean. Smoke guards added for demo pattern/wording;
  live smoke after deploy is the proof.
- NOT TESTED: authenticated test checkout click-through and
  notification read-back (parent browser), real-device form.
- Score unchanged by builder: overall 7/10, 8 gate FAIL.
