# Backend persona fixes (doc59 slice) — 2026-12-19

Backend only; marketing frontend untouched. No deploy in this slice.

## Settings registry (`src/lib/settings.ts`, table `AppSetting`)
Admin → Settings → "Business, tax & contact" (settings:edit + step-up).
Empty = not set; surfaces hide/qualify blanks, never placeholders.

Frontend team: use `getPublicSettings()` from `@/lib/settings`:
`phone, whatsapp, email, supportHours, legalName, legalAddress, gstin,
grievanceName, grievanceEmail, grievancePhone, taxEnabled,
taxRatePercent, taxInclusive, taxLabel`. Raw keys: `contact.phone`,
`contact.whatsapp`, `contact.email`, `contact.supportHours`,
`legal.*`, `tax.*`, `renewal.graceDays`.

## GST / invoices
- Tax snapshot on Order + Invoice at creation (subtotal/tax/rate/label,
  seller name/address/GSTIN/place-of-supply/SAC, buyer snapshot). Later
  settings changes never rewrite issued invoices.
- `tax.inclusive=1`: catalogue price split into subtotal+GST.
  `=0`: GST added on top; gateway total includes GST.
- GST cannot be enabled without legal name + address + valid-format
  GSTIN. No GSTIN → invoice PDF says it is NOT a GST tax invoice.
  No fake GSTIN anywhere; owner must enter the real one.
- Full refund → invoice `CREDITED` + credit note `CN-YYYY-NNNN`
  (history kept). Cancel unpaid → invoice `VOID`.
- Admin invoice edit state machine: PAID needs paid order; paid invoice
  cannot be voided/unpaid; VOID/CREDITED terminal.

## Orders / refund integrity
- Pending order: Pay now (resume) + Cancel order on Orders & invoices.
  Resume honours gateway/test/offline modes honestly; >48h expires via
  shared cancel path (invoice void + pending sub cancelled).
- Refund core `refundOrder()` claims `refundState=PROCESSING` before the
  gateway call: double-click/second admin/webhook cannot double-refund.
  Definite gateway failure → claim released, retry allowed. Ambiguous
  (network) → stays PROCESSING, admin told in-progress, webhook settles.
  Already refunded → no second refund. Test/offline refunds labelled
  manual bookkeeping, not gateway success.
- Zero-amount orders refused at creation, activation and mark-paid.

## Domain buy
- Request only: no ₹0 order, no invoice, no fake purchase. Team confirms
  availability/price, then raises a real order before registering.
  Migration cancels legacy ₹0 pending domain orders + voids invoices.

## Renewal / grace
- `Subscription.graceUntil` set at activation (settings grace days,
  default 7). Service + published site stay live through grace unless
  cancel-at-period-end. Renewal in grace starts a full period from
  payment day; early renewal extends from period end.
- Cron `/api/jobs/run` runs `runRenewalSweep()`: reminders 7d/3d/1d,
  grace start, grace last day, expired → status EXPIRED. Claim-deduped
  per period+stage; in-app notification + email job (same idem key).
  Also expires stale pending orders >48h.

## Owner MFA recovery
- In-app drill: Admin → Settings → security → enter a recovery code;
  verified without consuming, `mfaRecoveryDrillAt` stamped, low-code
  warning at ≤2.
- Break-glass: `scripts/mfa-owner-recovery.ts` (shell + DATABASE_URL
  access is the proof; `CONFIRM_MFA_RESET=<email>` must match). Resets
  Owner/Admin MFA, revokes all sessions, audits. No web backdoor.

## Still owner-supplied (cannot be coded)
Real GSTIN/legal address/grievance contact, phone/WhatsApp/email/support
hours, GST rate + inclusive/exclusive choice, SAC code. Until entered,
invoices are honestly non-GST and contact elements must stay hidden.
