# 131 — Placement remaining 4 fixes (doc 130 next slice, done)

Date: 2026-12-20 night IST. Single file-owner slice on clean clone
of remote main `f460e0e` (live at start `81a3ad9`). The four exact
items doc 130 left as "remaining, single file-owner, after sync":

1. **Admin drawer closed-state keyboard/AT** (`admin-nav.tsx`):
   closed drawer now `max-lg:invisible` (visibility:hidden removes
   links from tab order + assistive tech; before, off-canvas links
   were still tabbable). `transition-[transform,visibility]` keeps
   the slide-out animation. Focus return: Escape / overlay / X
   close returns focus to the Menu trigger; nav-link and route-change
   closes do not steal focus from the new page.
2. **Admin bottom padding** (`admin/layout.tsx`): `pb-28` (112px,
   for a bottom bar admin does not have) → `pb-10` phone, `lg:pb-6`
   unchanged.
3. **Anchor scroll offset** (`globals.css`): phone
   `scroll-padding-top` 152→112px. Sticky chrome measured in code:
   marketing header ~68px, admin bar ~64px incl. top offset, so
   112px clears it with breathing room instead of a 40px dead gap.
   Tablet 104px / desktop 96px unchanged.
4. **Audit Requeue tap target** (`admin/audit/page.tsx`): text-only
   ~20px button → `inline-flex min-h-11 items-center px-1` (44px).

## Evidence (local fresh build, clone of remote main)

- `npx tsc --noEmit` PASS (after copying generated Prisma client,
  which a fresh clone lacks — environment gap, not a code defect).
- `npm run build` PASS (local SQLite dev.db copied in; first build
  failed on empty DB table-missing, root-caused, not a code defect).
- smoke 63/63, security-regression 55/55 (local server :3100).
- Built CSS contains `scroll-padding-top:112px` and
  `max-lg:invisible{visibility:hidden}`; unauth `/admin` 307 →
  login with return path.
- One batched push, 5 files; remote HEAD re-checked before push,
  diff vs remote is exactly these 4 code files + this doc.

## NOT TESTED / score truth

- Authenticated live-browser visual phone+laptop: NOT TESTED
  (saved login stale; snapshot ≠ live proof). Drawer keyboard
  walk on a real device: NOT TESTED.
- Builder does not raise the score: overall 7/10, 8 gate FAIL,
  NOT COMPLETE. Devil: placement correctness ≠ premium feel or
  customer proof. Guardian: demo/review with caveats only;
  real customer/money NO-GO unchanged.
