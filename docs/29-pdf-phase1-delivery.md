# 29 — Louis Agent Phase 1 (PDF scope only) — Delivery

User lock (18 Dec 23:12 IST): build only as much as the PDF says. Simple working
model first; improvements in the next phase.

## PDF requirements checklist
- [x] Overview journey: visit → select plan monthly/yearly → inquiry/order reaches
  admin dashboard → client sets up domain → purchased service Active, others
  upgradeable. (Home "How it works", /plans, /checkout, /admin/crm, /dashboard)
- [x] 4 plans monthly/yearly: Website ₹999, WhatsApp ₹1,499, Social Media ₹4,999,
  Ads ₹5,999 per month; yearly = 10× monthly. Seed assumptions, admin-editable in
  /admin/catalog (PDF gives no prices). GEO/AI also listed (PDF sidebar example).
- [x] Builder 4 steps: choose template → fixed prompt suggestions → generate and
  review/refine → connect domain and go live. (/dashboard/builder, /dashboard/domain)
- [x] Template library basic/paid: 8 listings (6 basic included, 2 paid premium:
  Salon Signature ₹3,999, Boutique Rail ₹4,999 one-time, editable). Try-before-buy:
  build/preview free, publish gated on purchase. (/templates)
- [x] Builder needs: template library free+paid tiers + purchase/checkout;
  AI prompt builder tied to selected template; fixed suggestion set per template
  (6 cards each, each says what it changes); fast generation (measured draft
  generation time shown in builder; 9-minute claim NOT made until measured with
  real users/AI).
- [x] Marketing site 7–12 pages, common header/footer: Home, Website Builder,
  Templates, Plans, WhatsApp, Social Media, Ads, How it works, FAQ, Contact,
  Login, Signup (+ Privacy/Terms).
- [x] Two platforms: (A) Admin+team CRM — leads/inquiries, orders, invoices,
  clients, service delivery queue, plans/templates editing, support (/admin/crm,
  /admin/catalog). (B) Client+team dashboard — services, domain, builder, orders,
  support (/dashboard).
- [x] Client dashboard domain steps 1–3: (1) subdomain / buy domain / own domain,
  (2) connect via manual DNS / Namecheap / Cloudflare guidance + check button,
  (3) service status sidebar Active/Inactive + Upgrade.
- [x] Active/Upgrade sidebar example: Website Builder, WhatsApp, GEO/AI, Ads,
  Social Media — purchased = Active (opens service), others visible, not
  highlighted, Upgrade button.

## Honest limits (test mode)
- Payment: simulated checkout, labelled; no real money (Razorpay KYC pending).
- Domain purchase: simulated; own-domain DNS check does not really verify yet.
  Subdomain publish works inside this preview at /site/<name>.
- AI generation: labelled template-based draft copy; no live AI key connected.
  No fake reviews/prices are generated.
- Database: SQLite preview, data may reset; PostgreSQL + RLS pending before
  real customer data.
- Idea/brief consultant code remains in the repo but is removed from marketing
  and main navigation; it is not the product front door.

## Evidence
- TypeScript clean, production build pass.
- Smoke 17/17, PDF journey flow 34/34 (inquiry → signup → checkout → Active →
  invoice → domain → paid-template gate → buy → publish → public site →
  cross-user isolation → admin CRM/catalog).
- Benchmark scorecard in final report to user.
