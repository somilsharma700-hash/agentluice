# 156 — Reference arrangement round (2026-12-21)

User correction: previous redesign was NOT arranged like his reference
photos. Colors stay AgentLuice own blue/white; reference images define
arrangement/placement/density only. Quality gates + Devil's Advocate.

## What changed (7 files, arrangement only — no backend/API/permission change)
- Marketing home `src/app/page.tsx`: hero → one divided 5-service band
  card → Complete solutions + checklist card → Plans & Pricing (5 cards,
  exact catalogue prices, yearly 10x) → templates → deep-blue builder
  band → How it works one-row card → rules/FAQ/CTA. Stretched chip/icon
  pill bug fixed (hug-text pill, fixed icon box).
- Admin `src/app/admin/page.tsx`, `layout.tsx`, `components/admin-nav.tsx`:
  deep navy-blue sidebar (own blue family; fixes white-on-white invisible
  brand/name), Overview order = KPI cards first → Today's Work → chart +
  Delivery Queue → leads by stage → recent orders/leads → activity.
  Counts real/demo/test separation and RBAC gates preserved.
- Client `src/app/dashboard/page.tsx`, `layout.tsx`, `dashboard-nav.tsx`:
  navy sidebar + Need Help card; order = welcome → next step → business
  profile card → 5 service cards one row (phone list rows) → Setup
  Progress | Website Overview | Quick Actions → Deliveries | Approvals →
  Orders | Support | Grow. All existing links/data preserved, no admin
  data in client. Phone profile/service-row squeeze fixed after Devil
  screenshot check.

## Evidence (local, 2026-12-21 ~07:30 IST)
- `npx tsc --noEmit` exit 0. `npx next build --webpack` exit 0.
  (`npm run build` prepare-db step fails locally: prisma generate
  network fetch ECONNRESET; Vercel build is the real gate.)
- Local smoke 93/93 on fresh server (CSS chunk 200 verified first).
- Screenshots 1440 + 390, overflow 0: workspace/your_files/
  agentluice-shots-ref-2026-12-21/ (local render, demo data — not
  live-browser proof).

## Devil / NOT TESTED
- Other admin screens (CRM/Orders/Delivery/…) and other marketing/client
  pages inherit the shell only; their internals were not re-arranged to
  the reference panels in this round.
- Authenticated live visual, real iPhone/Safari, dark-mode admin visual,
  Lighthouse current version: NOT TESTED.
- Score not raised by builder: 6.0/10 diagnostic, 8 gate FAIL stands.
