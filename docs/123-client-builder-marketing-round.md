# 123 — Client dashboard, builder, marketing round (2026-12-20)

Master Autonomous Directive, priorities 2–4 slice. Base: live `45cdac4`.
Each edited file was first verified byte-identical to remote `main`
via GitHub `get_file_contents` before editing, so nothing newer was
reverted. The clean-clone route was not used: it raised a security
notice, so no cloned code was run, built or copied.

## Implemented

Client dashboard (`src/app/dashboard/page.tsx`)
- "Your next step" moved above quick actions and month stats —
  the pending action is now the first thing after the header.
- Pending-payment service card button said "Upgrade"; now
  "Complete payment" (correct action for that state).
- Unpurchased service badge said "Inactive"; now "Not purchased",
  matching the Active / Upgrade language of the PDF flow.

Website builder (`src/app/builder/page.tsx`)
- Hero CTA "Try it with your business name" scrolls to the
  try-before-pay preview (`#try-preview`, scroll-margin set);
  "Browse templates" remains as a text link.
- Step 4 copy no longer claims a dashboard "sidebar".

Marketing (`src/app/page.tsx`, `src/app/templates/page.tsx`)
- Home "What you can buy" rows all linked to `/plans`; each row now
  opens its own service page (/builder, /whatsapp, /social-media,
  /ads, /geo) with an aria-label.
- Templates category chip row: chips no longer wrap or shrink,
  end padding added so the last chip is fully reachable on phone.

## Evidence (local fresh build, 2026-12-20 IST)
- `npx tsc --noEmit` clean.
- `npm run build` PASS.
- Smoke 63/63, security-regression 46/46 (local server :3100).
- Local HTML markers: home service hrefs present for all five
  services; builder "Try it with your business name" + `try-preview`
  id present.

## NOT TESTED
- Live authenticated dashboard visual (saved login stale).
- Live Lighthouse after this change (previous live run: 100s).
- Real device.

Score unchanged by builder: overall 7/10, 8 gate FAIL, NOT COMPLETE.
