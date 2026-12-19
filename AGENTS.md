<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Strict checker gates (binding, user order 2026-12-19)

Full doc: `docs/78-strict-checker-gates.md`. Har builder team aur har
checker agent par lagu, bina exception. Ek line ka kanoon: **no proof =
no claim; proof purana = no claim; proof builder ka khud ka = no claim.**

- Builder apna kaam khud pass nahi karega. Devil's Advocate + Guardian
  har team ke peeche; Guardian BLOCK = claim banned, kaam continue.
- Har claim ke saath evidence packet: commit SHA + tree state,
  environment (local/live + deployment ID), timestamp IST, command +
  pass/fail count, screenshot path + viewport, tester role, NOT TESTED
  list. Packet nahi to status sirf NOT TESTED.
- Fixed ≠ Verified. Stale/identical-hash screenshot invalid.
  Authenticated screens (dashboard/admin/builder/published) fresh proof
  bina overall claim banned.
- Code score aur user-eye score alag; final user-eye score sirf user
  dega. 8/10 se neeche FAIL; 10/10 claim real customers + do clean
  independent audits se pehle banned.
- Report format doc 78 §9. Bina evidence banned shabd: done, perfect,
  live, smooth, fast, premium, top-notch, "sab check ho gaya".
