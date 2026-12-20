# Launch ops notes (2026-12-20)
- P0 by user order, still ON for demo: ALLOW_TEST_PAYMENTS=1 (free Active) and demo seed data (labelled Demo). Before real money: ALLOW_TEST_PAYMENTS off, DEMO_DATA_SEED=0, Razorpay live + Rs1 test.
- Live health warnings (2026-12-20): CRON_SECRET missing (renewal cron disabled until set in Vercel), MFA_ENCRYPTION_KEY missing, email not connected, Razorpay webhook secret missing. Set env in Vercel Production, redeploy latest main, re-check /api/health warnings = [].
- Cron is DAILY 03:00 UTC / 08:30 IST (Hobby limit), not hourly.
- Admin price edits: seed restores catalogue prices on deploy (guard against unauthorized price change). Change final prices in src/lib/catalog.ts, not only in admin, or they revert on next deploy.
- Backup: Neon automated backups are a console toggle (owner); app drill: npm run test:backup-restore (PASS 2026-12-20). No in-app scheduled backup exists.
- Deploy guard: node scripts/ops-guard.mjs <commit> fails if live version differs.
