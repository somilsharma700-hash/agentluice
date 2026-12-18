# Louis Agent — Phase 1

Dukaan-daar ke liye ek hi khata: **Website + WhatsApp + Social Media + Ads**,
alag plan ya bundle me. Saaf keemat GST ke saath, domain/account client ke
naam par, kaam ki progress dashboard me.

Phase 1 scope: `docs/09-master-plan.md` (locked decisions) + bundle update
(Shuruaat ₹1,999, Badhat ₹6,999, Poora ₹11,999/mahina).

## Chalana kaise hai

```bash
npm install
cp .env.example .env
npm run db:setup     # database banao + seed data dalo
npm run dev          # http://localhost:3000
```

Production build:

```bash
npm run build
npm run start
```

Tests (server chalu hona chahiye):

```bash
BASE_URL=http://localhost:3000 npm run test:smoke
BASE_URL=http://localhost:3000 node scripts/flow-test.mjs
```

> Note: is VM me Prisma ka schema-engine download proxy par atak raha tha,
> isliye `db:push`/`build` scripts me `PRISMA_SCHEMA_ENGINE_BINARY` local
> engine ki taraf ishara karta hai. Normal machine/CI par ye env var
> zaroori nahi — wahan `npx prisma generate` seedha chalega. Agar engine
> file na ho to scripts se wo hissa hata do.

## Demo accounts (sirf demo, live se pehle badlo)

| Role | Email | Password |
|---|---|---|
| Admin | admin@louisagent.in | Admin@12345 |
| Demo client | demo@louisagent.in | Demo@12345 |

Demo client ke paas Website chalu hai aur `/site/demo-salon` live hai.

## Keemat (assumption — admin panel se badal sakte ho)

- Bundle: Shuruaat (Website+WhatsApp) ₹1,999 · Badhat (+Social 8 post)
  ₹6,999 · Poora (+Ads) ₹11,999 per mahina
- Alag plan: Website ₹999 · WhatsApp ₹1,499 · Social ₹4,999 (8 post) ·
  Ads ₹5,999 per mahina
- Saal wala: Website 10x, baaki sab 11x. Setup fee ₹1,999 sirf mahina
  wale par pehli baar, saal wale par maaf.
- Saari keemat GST ke saath total hai. WhatsApp message kharcha (wallet)
  aur ad ka paisa hamesha alag.

## Test mode vs live

Abhi ye sab **test mode** me hai aur UI me saaf label hai:

- Payment: test checkout (safal/fail dono try kar sakte ho). Asli ke liye
  Razorpay KYC + keys `.env` me dalo, webhook fulfilment isi path par lagega.
- Domain khareedna: request queue me jati hai, team haath se register
  karegi. Registrar account judne par API lagegi.
- Apna domain jodna: **asli** DNS TXT checking hoti hai.
- Website generator: template-based deterministic generator. AI provider
  key judne par `src/lib/generator.ts` me adapter lagega.
- WhatsApp/Social/Ads: delivery task queue — team kaam karke status
  badalti hai, client ko progress dikhti hai.

## Go-live checklist

1. Razorpay account + KYC, keys `.env` me, webhook secret set karo
2. Domain registrar (ResellerClub) account + balance
3. Meta/WhatsApp Business verification
4. GSTIN + legal naam, terms/privacy/refund CA/vakeel se final
5. Louis Agent ka apna domain + wildcard subdomain/SSL (Vercel + Cloudflare)
6. Database Neon/Postgres par le jao (schema Postgres-compatible hai;
   `@prisma/adapter-pg` lagao, `DATABASE_URL` badlo)
7. Demo accounts ke password badlo / hatao
8. Email (Resend) key, Sentry, backup schedule

## Technology

Next.js 16 (App Router) + TypeScript · Tailwind v4 · Prisma 7.10.1
(exact pin) · SQLite local dev (Postgres-ready schema) · apna session
auth (bcrypt + hashed token) · Zod · Lucide icons. Money integer paise me,
invoice sirf payment ke baad, har client sirf apna data dekhta hai.

## Structure

- `src/app/` — marketing pages, checkout, client dashboard, admin, public sites
- `src/lib/` — auth, actions (saara backend logic), generator, core helpers
- `prisma/` — schema, seed, template-seed.json
- `docs/` — 01–10: research, audit, master plan, QA checklist
- `scripts/` — smoke test + full flow test
