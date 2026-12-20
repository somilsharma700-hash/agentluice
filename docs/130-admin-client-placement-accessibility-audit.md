# 130 — Admin + Client placement / accessibility audit (founder-eye)

Date: 2026-12-20 evening IST. Live at audit start: `1385707`
(doc 129 density round). Method: code placement audit of admin +
client shells/nav against Linear / Stripe Dashboard / Shopify admin
patterns, phone (390) + laptop (1440) rules. Only files verified
byte-identical to remote main were edited, so no parallel team's
live work is reverted. Authenticated live-browser visual: NOT TESTED
(stale saved login; snapshot renders are not live proof).

## Benchmark comparison

| Rule (Linear/Stripe/Shopify) | AgentLuice before | Verdict |
|---|---|---|
| Sidebar 232–248px, work area gets the rest | Admin 232px; client 280px + 32px gap | Client BEHIND — fixed to 248px + 24px gap |
| Skip-to-content on every app screen | Missing on /admin + /dashboard (topbar suppressed, skip link went with it) | BEHIND — fixed in Shell |
| Closed drawer unreachable by keyboard/AT | Admin mobile drawer off-canvas but links still tabbable (`admin-nav.tsx`, remote line 200: only `pointer-events-none -translate-x-full`) | BEHIND — NOT fixed this slice (file differs from local; editing would revert doc 129). Exact fix: add `max-lg:invisible` when closed, `max-lg:visible` when open |
| Phone sticky chrome ≤ ~100px, work first | Client: 56px header + 44px tabs; admin floating bar + layout padding | Client compacted (48px header row, truncating status, hidden tab scrollbar); admin bar unchanged this slice |
| 44px tap targets | Nav/buttons 44px via primitives; "Finish your setup" text link ~16px; Audit "Requeue" text button small | Setup link fixed (`tap-inline`); Requeue NOT fixed (file differs from local) |
| One active nav item, aria-current | Admin + client both correct, hash-aware | EQUAL |
| Counts/badges explain themselves | Admin badge aria-labels with count meaning; client Active/Renew/price badges | EQUAL |
| Bottom padding only for real bottom bars | Admin content `pb-28` (112px) with no bottom bar | BEHIND — NOT fixed this slice (file differs from local) |
| Anchor offset matches sticky chrome | `scroll-padding-top:152px` phone vs ~100px chrome | BEHIND — NOT fixed this slice (globals.css differs from local) |

## Fixed this slice (3 files, all remote-byte-matched before edit)

1. `src/components/client-bits.tsx` — skip-to-content link rendered
   on /admin and /dashboard (keyboard users no longer tab through
   the whole sidebar on every page).
2. `src/app/dashboard/layout.tsx` — client sidebar 280→248px,
   gap 32→24px, top/bottom padding tightened (work area +40px on
   laptop, matching admin density); setup link 44px hit area.
3. `src/app/dashboard/mobile-bottom-bar.tsx` — phone header row
   56→48px, status line truncates instead of wrapping, tab row
   scrollbar hidden, dead code removed (unused imports/helpers).

## Remaining, exact next slice (single file-owner, after sync)

- Admin drawer closed-state `invisible` (keyboard/AT) + focus
  return to Menu trigger on close.
- Admin `pb-28` → `pb-10` on phone.
- `scroll-padding-top` phone 152→112px.
- Audit "Requeue" → `min-h-11 inline-flex items-center`.
- Authenticated live-browser visual phone+laptop (needs saved-login
  update via secure card) and real-device check: NOT TESTED.

## Scorecard (builder does not raise the score)

- User-eye: 7.5/10 carried (independent, doc 115) — this slice is
  placement/accessibility correctness, not proof of premium feel.
- Code: 7.5/10 carried. Overall 7/10 — 8 gate FAIL, NOT COMPLETE.
- Devil: three BEHIND rows above are documented, not fixed; calling
  this "placement perfect" would be false. Guardian: demo/review
  with caveats only; real customer/money NO-GO unchanged.
