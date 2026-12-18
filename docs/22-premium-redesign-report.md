# Louis Agent — Premium Redesign + Admin + Deep Audit Report
Date: 18 Dec 2026 (night). Live: https://agentluice.vercel.app (deployment dpl_BF7eecbQYTdKMfpQZ2nR1k1UdF9i, READY, production alias verified; live smoke 7/7).
GitHub: one batched snapshot push to somilsharma700-hash/agentluice main, commit 7c86ea3b1b39f86b0490c4ffb1810ee8664ae376 (binary preview-seed.db excluded; build generates it). Local commit 6c06577.
Approval cards: 1 batch (GitHub push approved once; Vercel deploy one call). No per-file cards.

## Team roster (who did what)
- Lead/coordinator: gates, sequencing, final verification, deploy, report.
- Team A Research: domain deconstruction+mapping (docs/15), competitor design benchmark (docs/16), GitHub references (docs/17), current-UI audit.
- Team B Frontend/design: premium English redesign, design system, libraries.
- Team C Backend+Admin: admin control centre, metrics, feedback, print export, onboarding, trust.
- Fix-batch builder: security criticals, rebrand Louis Agent, devil fix-now items.
- Independent QA checker (docs/18): PASS 8/10 pre-fix, smoke 6/6 flow 48/48 + own journey.
- Independent Security checker (docs/19): 3 criticals found, all fixed in fix batch.
- Devil's Advocate + Product checker (docs/20): 14 objections, each answered with strongest honest answer + product change + residual risk.
- Guardian (docs/21): BLOCK narrowly on unverified post-fix tests + live verify; both then done by Lead (tsc clean, build pass, smoke 7/7, flow 60/60 local; deploy READY; live smoke 7/7). Guardian conditions for preview met; real customer data still BLOCKED.

## Intent + domain deconstruction (summary, full docs/15)
- Long-term: AI voice agents + complete business/e-commerce OS for local businesses, owner-owned, trustworthy monthly. Phase 1 wedge: idea -> consultant conversation -> decision-ready brief; brief becomes seed record + trust proof. Drift traps named: builder relapse, score machine, generic chat, vertical lock-in, test-mode-as-live, premium emptiness.
- Domain: four buyer jobs (gut-check, document, structured thinking, launch assets); real consultant = discovery before advice; decision-grade brief = 12 parts; AI hallucinates most on market size/competition/unit economics — honest Unknown is a feature.
- Mapping: 18 rows domain->feature->data->AI behaviour->benchmark->audit->gap/risk + 50-mistakes numbers. Unoccupied position: persistent evidence-labelled conversation + sufficiency gate + versioned editable brief. Nobody fetched does this.
- Locked decisions built in: name Louis Agent; pure professional English; broad segment, one sharp promise "Turn a business idea or growth plan into a clear, decision-ready brief."; category examples (new business, existing shop growth, e-commerce, service).

## Competitors + what we learned (docs/16, sourced, unverified marked)
Verified real: IdeaBuddy, ValidatorAI, DimeADozen, FounderPal (adjacent), LivePlan, Upmetrics, IdeaProof. Learn: IdeaProof deliverable-led hero + published formula honesty; DimeADozen "what it isn't" + receipts; form-as-hero, account after value. Avoid: purple gradients/glass/orbs/emoji/avatar proof, discount theatre, score/accuracy theatre, credit-math, generic "AI-powered all-in-one". Premium grammar: Linear/Stripe/Mercury (one accent, hairlines, light display type, one message per section) without copying their violet/gradients.
GitHub references (docs/17): shadcn copy-in+restyle pattern (never default theme), Radix/Base spike later, TanStack Table candidate, BlockNote/Plate licence cautions, promptfoo first for eval later.

## Design direction + libraries
"The consultant's desk": warm paper #FAF8F2, ink #1A221E, one deep teal-green accent #0E5F52, Fraunces serif headlines/brief + Inter UI + mono meta, hairlines, numbered editorial sections. No gradients/glass/orbs/emoji/fake proof/prices.
Libraries added (verified versions): clsx 2.1.1, tailwind-merge 3.7.3, class-variance-authority 0.7.1, motion 15.0.3; lucide-react (already present) now used. Proper cva components (Button/Badge/Input/Card/Table/Notice). Radix/sonner/recharts deliberately not added (unmount/bundle risks documented).

## What changed, screen by screen
- Home: promise H1, labelled sample brief (illustrative, richer than generated — stated), category examples with prefill, method 01-04, evidence labels (Stated by you/Inferred/Unknown), sufficiency gate, What this is not, honest FAQ (no payment, pricing undecided, no live AI yet), test-mode preview notice.
- Auth: English, labelled fields, demo user box labelled (admin credentials removed), forgot/reset English, dev reset link impossible on Vercel.
- Dashboard: onboarding checklist (first 5 minutes), teaching empty state, workspace cards (information %, biggest unknown, open next test), category prefill examples.
- Workspace: numbered sections Consultant/Memory/Brief/Recommendations/Support/Feedback; evidence labels honest ("Stated by you" = not externally verified); junk facts don't pass gate; brief structured with unknowns+tests, version/edit/restore, markdown + print/share-safe export; recommendations derived from actual facts/unknowns, no invented confidence, accepted = tracked next test with Done; feedback helpful/not+note; test-mode labels throughout incl per-message.
- Admin control centre: overview activity counts (signups, activation, reached-a-brief, briefs, avg information %, tickets, feedback, returning defined honestly), AI usage/tokens/cost estimate with rate assumption, cost per brief, per-user + per-workspace tables, failed/blocked AI requests, system health, users/workspaces/audit/feedback search+pagination, prompt/model/caps config versioned+rollback, support reply/resolve, audit log. Private content only via purpose-bound 15-min grant, audit written in same transaction (fail-closed), purpose never in URL.
- Privacy/trust: 9 plain-English sections, admin access truth, delete honesty (support ticket route, no fake self-serve), AI limitations, draft status.
- Security: admin password rotated to strong random (credentials file outside repo: ~/workspace/your_files/louis-agent-admin-credentials.txt), seed from env/generated, preview seed fresh demo-only, AI caps on all paths, hourly spam limits, idempotency scoped, CSP/HSTS/nosniff, no powered-by, passwordHash excluded, generic auth errors English.

## Test evidence
- Lead re-run post-fix: tsc clean, production build pass (19 routes, no /pricing), smoke 7/7, flow 60/60 (journey, isolation 404s, injection refusal, gate incl junk facts, brief v1->v2->restore v3, export/print share-safe, feedback, next-test loop, admin metrics/search/feedback, purpose-grant + direct-URL bypass blocked, cap blocks, config rollback, audit).
- Live: deployment READY, aliases agentluice.vercel.app + agentluice-somil6.vercel.app, home fetched live (Louis Agent promise, sample brief, test-mode notice), live smoke 7/7.
- Screenshots: BLOCKER honestly — no headless browser available in this environment (no chromium/playwright/puppeteer; meta-chromium refuses). Visual/responsive screenshot QA still pending via user's browser.

## Benchmark scorecard
Benchmarks: DimeADozen (honesty/deliverable), IdeaProof (formula transparency), Stripe/Mercury (premium grammar).
- Design/copy honesty: 8/10 (ahead of category on labels/gate/no fake pricing).
- Admin/operator transparency: 7/10.
- Shipped product depth today: 3.5-4/10 vs DimeADozen ~8/10 (devil, docs/20) — behind: no live AI (templates), no cited research/financials, brief quality generated 36/100 vs sample 49/100 (rubric pass 75), validation 2/10, pricing/segment evidence missing. Ahead in design only: evidence register, sufficiency gate, versioned brief, cost transparency.
- Gap-closing next step: validation interviews + concierge pilots with kill criteria, AI provider+budget decision, eval rubric adoption (promptfoo), then live AI behind caps.

## Honest remaining limits
No live AI key (labelled fallback/templates), SQLite preview data may reset, no PostgreSQL/RLS/backups, no email provider, no payments, pricing undecided, legal drafts, delete-my-data via support only, visual screenshot QA pending, customer validation/willingness-to-pay unproven. Real customer data: No-Go until Postgres+RLS, backups, email reset, proven caps on live AI, legal review, eval gate.
Approval cards used: 1 batch. Skills used: competitor teardown approach, place/domain research via web, documents/report writing; GitHub + Vercel connectors.
