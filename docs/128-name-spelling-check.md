# 128 — Name spelling check (2026-12-20)

Source of truth: the strategy PDF (`AgentLuice_Strategy__1_.pdf.pdf`).
PDF text extraction: **AgentLuice ×13**, lowercase `agentluice` ×1,
old variants ×0. Correct spelling: **A-g-e-n-t-L-u-i-c-e**, one word.

## Checked live (version 787be39 at check time)

- Public pages `/`, `/plans`, `/templates`, `/builder`, `/login`,
  `/signup`, `/contact`, `/faq`, `/whatsapp`, `/social-media`, `/ads`,
  `/geo`, `/privacy`, `/terms`, `/site/demo`: every title and body uses
  AgentLuice; old variants 0 on all 15 pages.
- Authenticated Owner session: `/admin`, `/admin/analytics`,
  `/admin/crm`, `/admin/delivery`, `/admin/support`, `/admin/settings`,
  `/admin/audit`, `/dashboard`, `/dashboard/orders`,
  `/dashboard/support`, `/dashboard/domain`, `/dashboard/builder`:
  all 200, AgentLuice present, old variants 0.
- Code (`src`, `prisma`, `public`): AgentLuice 195, `agentluice` 68,
  casing variants (Agentluice / Agent Luice / agent-luice) 0.
  Emails use `@agentluice.in`. OpenGraph/Twitter/siteName: AgentLuice.
- Link: `agentluice-six.vercel.app` — the name part is spelled exactly
  `agentluice`; `-six` is a suffix because `agentluice.vercel.app` is
  held by an old paused project (returns 503). Robots/sitemap URLs use
  the same live host.

## Fixed in this round

- Historical docs in this public repo still carried the old name in
  71 markdown files (398 occurrences). All swept to AgentLuice /
  agentluice. After sweep: old variants in `*.md` = 0.

## Intentional exceptions (not brand display)

- `src/lib/pdf-actions.ts` reserved-subdomain guard blocks slugs
  containing the old name so nobody can register them.
- `scripts/ops-guard.mjs` name-guard regex lists the old variants to
  fail the build if they ever reappear in `src`.
- A few local test scripts use `/tmp/louis-*.db` temp filenames;
  internal only, never shown to users.

## NOT TESTED

- Real-device visual check of the name on phone/laptop screens
  (HTTP-level live check above, not an eye screenshot).
- Claiming the exact `agentluice.vercel.app` host — needs the old
  paused project released; owner decision, not done here.
