# Frontend Audit Fix Register — 2026-12-19

Scope (user-locked): frontend only, English, smooth/beautiful/no AI slop,
no GST/legal/security/payment/Hindi now, no fake buttons, no demo/test
wording, live-project presentation. Journey = PDF only:
visitor → signup → plan/template → builder → publish → dashboard → admin.
Brand: Louis Agent (locked). Consultation/brief/roadmap platform: REJECTED
scope creep, not Phase 1.

Benchmarks: Shopify checkout (guest-visible summary, total before account),
Baymard (login wall = abandonment), Webflow/Framer (autosave never loses
last edits, honest progress), Linear/Stripe admin (nav wraps/groups, one
consistent attention total).

## Claims cross-checked in code (61f3d87 + working tree)

| Claim | Verdict | Status |
|---|---|---|
| Guest checkout redirects to login, no price summary | TRUE (middleware) | Fixed: /checkout guest-visible; page already had summary + Create account/Log in. Verified 200 + Order summary/Due today locally. |
| Builder StepRail first two steps always done | TRUE | Fixed: basics step done only when name+category+(city or phone); publish step todo until then. |
| MediaMakeMain busy stuck | TRUE (also MediaDelete) | Fixed: shared MediaAction resets busy, success + error + Retry, 44px target. |
| Autosave loses final edits on leave | TRUE | Fixed: dirty tracking, keepalive flush on pagehide/visibilitychange/unmount. |
| Admin Needs attention mismatch | TRUE (metric excluded pending payments, queue included) | Fixed: one total incl. pending payments. |
| Mobile image controls no failure feedback | TRUE | Fixed with MediaAction above. |
| Admin nav horizontal scroll tabs | TRUE | Improved: wraps to multiple rows, no hidden items. Grouped sidebar = later if modules grow. |
| robots.ts no sitemap | Was true; other team fixed in working tree | Verified: sitemap line present, live robots output checked locally. |
| how-it-works/faq/contact no metadata | Was true; other team fixed | Verified pageMetadata present; template detail generateMetadata. |
| Positioning copy service-plan oriented | Partly | Other team editing copy in working tree; not duplicated here. |
| Custom domain host routing missing | Note only | Backend later per user scope. DNS verify ≠ serving; do not claim serving. |
| Revenue paidAt missing | Note only | Backend/billing later per user scope. |
| Business creation/consultation/brief gap | REJECTED | Outside PDF Phase 1. |

## Hidden-bug sweep (frontend)
- Double-click: media buttons disable while busy; checkout SubmitButton
  pending state exists; idempotency keys on forms (existing).
- Empty/long text: builder basics gate handles empty; long names truncate
  in sticky bar (existing). Full long-text visual pass = screenshot QA.
- Back/refresh: autosave flush covers refresh/leave; guest checkout
  billing toggle is link-based, refresh-safe.
- Session expiry mid-builder: autosave error state tells user to Save;
  re-login return-to preserved by middleware (existing).
- Later notes (do not implement now): two-tab data consistency, offline
  recovery, domain publish failure clear UI, billing/security/AI
  cost/backup.

## Verification
- TypeScript clean, production build pass.
- Smoke 38/38 (copy-clean gate incl. no test-mode wording).
- Guest checkout 200 with summary, no GST text (after parallel GST removal).
- Responsive 320–1440: 117/120 pass. 320 templates button overflow fixed after run (full-width wrap). 768 home/plans decorative SVG paths extend past edge but page scrollW = viewport (overflow-x clip), no horizontal scroll; visual screenshot check still pending.
- Deploy/push: coordinated with running fix team (shared dirty tree);
  not deployed solo to avoid shipping half-edited parallel files.
