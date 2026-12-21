# 153 — Checklist fix round

Context: live `f5f236e`, independent score 6/10 (FAIL against the 8/10
gate). Goal: usable and launch-ready once connections are made, truthful
copy with no fake claims, old working behaviour not broken. Colours stay
AgentLuice's own blue/white. Frontend layout/components/CSS are owned by a
separate team in this round — slices below must not touch them unless
their own section says so.

Each slice fills in only its own section: what changed (exact files),
evidence (command + result), and a NOT TESTED list. No proof = no claim
(docs/78).

## Section A — Truth files: llms.txt, README, LICENSE (this slice)

Disjoint files only: `public/llms.txt` (new), `README.md`, `LICENSE` (new),
this doc. No page layout, components, or CSS touched.

- [x] `public/llms.txt` created — factual summary for AI assistants.
  Five services with monthly/yearly prices (yearly = 10× monthly):
  Website ₹999/₹9,990, WhatsApp ₹1,499/₹14,990, Social Media
  ₹4,999/₹49,990, Ads ₹5,999/₹59,990, GEO / AI ₹1,499/₹14,990.
  Deliverables and exclusions taken from `src/lib/catalog.ts`
  (`PLAN_SEED`, monthlyPaise 99900/149900/499900/599900/149900; yearly =
  monthly × 10 per `prisma/seed.ts`). No customer counts, reviews,
  ratings, discounts, or ranking/result guarantees; explicit note that
  sample/demo content is illustrative and prices should be confirmed on
  the plans page (admin catalogue can change them).
- [x] `README.md` truth update:
  - Stack line added: Next.js 16, React 19, Prisma, Tailwind CSS 4
    (versions from `package.json`: next 16.5.3, react 19.3.1).
  - Database section corrected: production is Neon Postgres
    (`scripts/prepare-db.mjs` swaps the Prisma provider to `postgresql`,
    applies `prisma-postgres/` migrations, fail-closed against silent
    SQLite preview on Vercel); SQLite is local development only. The old
    "SQLite today / move to PostgreSQL before real customers" text is
    removed because it is no longer true.
  - Checkout wording corrected: real payments deferred by owner
    decision, test payments only with `ALLOW_TEST_PAYMENTS="1"`, no real
    money moves yet.
  - "Connections pending (launch checklist)" added: Razorpay, Resend
    email, AI provider, domain registrar, WhatsApp BSP, jobs/backup
    scheduling + backup storage, Sentry, and owner-deferred own
    domain/real contact/real proof. Each item states the honest
    until-connected behaviour.
  - Seed wording corrected: default seed is catalogue + admin; demo
    user/site only when `DEMO_SEED_*` env vars are explicitly set.
  - Docs pointer updated to this file; `public/llms.txt` sync note added.
- [x] `LICENSE` created — proprietary, all rights reserved, no licence
  granted by repository access; third-party components stay under their
  own licences. `package.json` already has `"private": true` (verified,
  unchanged). Copyright holder written as "AgentLuice" — owner to confirm
  if a personal/legal name should replace it before any public exposure.
- [x] robots/sitemap existence checked (report only, not modified):
  both exist as Next.js metadata routes — `src/app/robots.ts` (allows
  `/`, disallows `/dashboard`, `/admin`, `/checkout`, `/login`,
  `/signup`, `/forgot`, `/reset`, `/verify`, `/api`; points to
  `/sitemap.xml`) and `src/app/sitemap.ts` (16 static pages + active
  template pages from DB, `revalidate = 3600`, DB failure degrades to
  static pages only). No `public/robots.txt` or `public/sitemap.xml`
  file exists, which is correct for the metadata-route approach.
  Observation for the owning slice (not changed here): sitemap lists
  `/builder` while robots does not disallow it — confirm that is
  intended.

Evidence (this slice, local tree `~/workspace/.al-fix`, no push):
files written and re-read; price/yearly claims grepped from
`src/lib/catalog.ts` and `prisma/seed.ts`; `private: true`, Next 16.5.3
from `package.json`; Neon/Postgres behaviour from
`scripts/prepare-db.mjs` and `prisma-postgres/README.md`;
`src/lib/site-config.ts` and `src/app/api/jobs/run/route.ts` confirmed
present before being named in README.

NOT TESTED (Section A): llms.txt not fetched from the live site (not
deployed in this slice); no build run (docs/static-text only, no code
changed); live robots.txt/sitemap.xml responses not fetched.

## Section B — (owning slice to fill)

- [ ] TBD by owning slice: exact files, evidence, NOT TESTED.

## Section C — (owning slice to fill)

- [ ] TBD by owning slice: exact files, evidence, NOT TESTED.

## Round close-out (lead fills after all slices)

- [ ] All sections filled with evidence; NOT TESTED lists merged.
- [ ] Independent re-audit score recorded (builder does not self-pass).
- [ ] Guardian verdict recorded.
