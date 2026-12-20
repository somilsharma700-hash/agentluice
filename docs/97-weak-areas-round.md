# Weak-areas round — templates, builder, plans, support, analytics, backup

Intent (owner, 2026-12-20): plans/builder/templates are not good enough yet;
work on the weak areas properly before trust/payment/domain talk.
Benchmarks: Shopify/Durable template depth and try-before-pay; Stripe/Shopify
admin clarity (one screen, one question; counts clickable; honest labels).

## What changed in this round

- **Templates 8 → 12** (10 included + 2 premium): Café & Bakery,
  Physio & Wellness, Men's Grooming, Home Cleaning Pro. Each has its own
  demo business, services/prices, offers, FAQs, section text and fixed
  suggestion cards — never the same sample twice. They reuse the photographed
  category art, so no new stock photos and no fake claims. Seed upserts them
  on deploy (sortOrder by seed order).
- **Builder**: business-type filter chips with counts on the template picker
  (12 templates need filtering); selection keeps the filter. Empty state
  covers a filter with no matches.
- **Plans**: goal picker ("Get a website", "Website + WhatsApp bookings",
  "Regular social posts", "More local enquiries", "Be found correctly by
  search & AI") selects the matching services; visitor can still add/remove
  anything. Prices unchanged (owner-final).
- **Support queue**: oldest unanswered first (was newest-first within
  status), internal targets shown per ticket (first reply 24h, resolved
  72h), past-target count in the header. Derived from existing rows — no
  schema change. Still missing: assignee/priority fields (schema round).
- **Analytics**: 7/30/90-day range, average order value, refund rate,
  subscriptions strip (active / renewing in 30 days / ending without
  renewal). Test payments still excluded everywhere.
- **Backup**: `scripts/backup-verify.mjs` checks a backup directory against
  its manifest (missing/corrupt/count-mismatch = exit 1) so a scheduled job
  can alert. Schedule itself is an owner/ops decision, below.

## Backup schedule (owner/ops — not code)

1. Neon console: enable automated backups / PITR on the production branch
   (provider-level; cannot be done from code). This is the primary backup.
2. Weekly logical backup as a second copy, from a trusted machine:
   `DATABASE_URL=<production> npm run db:backup -- backups/$(date +%F)` then
   `node scripts/backup-verify.mjs backups/<stamp>` — alert if verify fails.
   Treat the directory as secret (password hashes inside; files are 0600).
3. Monthly restore drill: `npm run test:backup-restore` and record the date
   here. Last drill PASS: 2026-12-20 (docs/91).
4. Keep 4 weekly copies, delete older. Never commit backups to git.

## Still weak (honest, next rounds)

- Templates: 12 vs Shopify 24 free + thousands paid; no free draft preview
  with own details before signup (Durable has it); 9-minute publish claim
  still unmeasured with a human.
- Support: no assignee/priority/SLA fields, no lead activity timeline.
- Analytics: no date picker beyond presets, no churn/MRR trend/plan mix.
- Backup: schedule above is not yet running; DB-down alerting (Sentry/uptime)
  not connected.
