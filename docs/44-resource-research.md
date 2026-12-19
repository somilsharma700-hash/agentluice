# Louis Agent — Deep Resource Research (19 Dec 2026)

Research only, no code changed. 4 parallel teams: UI/design, builder/media, backend/infra, quality/ops.
User rule: **benchmark pass line 8/10 minimum** — only ≥8/10 picks (verified, maintained, licence-clean)
are recommended; below 8 = reject/defer with reason. Stars/activity verified live 19 Dec 2026
(snapshot dates in team reports). Reddit/X sentiment: searched, almost none found — marked UNVERIFIED,
never invented. Prior docs 17/32 corrected where live evidence differs.

## Corrections to docs 17/32
- shadcn/ui default primitive flipped to **Base UI** (2 Jul 2026); React Aria third base (17 Jul 2026).
  Radix not deprecated, slower velocity.
- satnaing/shadcn-admin last commit 11 Jun 2026 (not Dec); Vite, not Next.
- cmdk now dip/cmdk, last push 29 Oct 2025 — stale.
- Tremor npm peers React ^18 only — fails React 19.3. Reject install.
- Craft.js abandoned (last commit 14 Feb 2025), Novel stale (Jan 2025), pdf-lib abandoned (Nov 2021),
  Lost Pixel archived (Apr 2026), Lucia deprecated (Mar 2025), Auth.js feature-frozen (team joined Better Auth).
- ⚠️ Prisma npm latest = 8.0 RC (breaks schema.prisma workflow). Pin prisma@7.10.1 exactly.

## Install now (≥8/10 only)

### Design team
| Package | Score | Why |
|---|---|---|
| `@base-ui/react` + selective shadcn copy-in (restyled to own tokens) | 8 | shadcn default, fastest velocity, Combobox/Autocomplete/NumberField |
| `sonner` | 8 | Toasts; check Base UI native toast in spike first |
| `@tanstack/react-table` v9 (new API: useTable/tableFeatures) | 8 | Headless admin tables + server pagination |
| `react-hook-form` + `@hookform/resolvers` (pin v7) | 8 | Reuses Zod schemas; keep no-JS fallback on auth/checkout |
| `axe-core` + `@axe-core/playwright` (dev only, MPL-2.0) | 8 | Accessibility CI gate |
| Keep: motion, lucide-react, clsx/tailwind-merge/cva, Fraunces+Inter, zod | 8-9 | Already installed/wired |

### Builder team
| Package / approach | Score | Why |
|---|---|---|
| Own structured section editor + CSS-variable theme tokens (no lib) | 9 | Block editor does NOT fit template-first fixed suggestions; schema must stay typed/priced/gated |
| `next/image` built-in; `sharp` direct only if imported | 9.5/9 | Image benchmark |
| `react-dropzone` | 9 | Headless upload, own bucket; gate: storage decision |
| `@react-pdf/renderer` server-only | 8.5 | Invoice PDF without Chromium; spike ₹/Devanagari font |
| `fuse.js` | 8.5 | Template/admin small-list fuzzy search; CRM search stays in DB |
| `react-markdown` when AI copy renders markdown | 8 | Safe, no rehype-raw |

### Backend team
| Package / approach | Score | Why |
|---|---|---|
| Keep custom DB-session auth (Lucia pattern done right) | 8 | Migrate to Better Auth only on OAuth/2FA/passkey trigger |
| Prisma 7.10.1 pinned + `@prisma/adapter-pg` + Neon Postgres, `migrate deploy`, PITR + pg_dump + tested restore | 8 | Permanent DB; backup never restored = unverified |
| `razorpay` server-only (test mode now, live gated KYC) | 8 | Own HMAC timingSafeEqual, dedupe event id, idempotent orders |
| `resend` + `@react-email/components` | 8 | Reset/invoice/order email; USD/no-GST gap known, Brevo fallback |
| `tldts` + `node:dns/promises` | 8 | Domain parsing + real DNS checks |
| WhatsApp: Meta Cloud API direct for own notifications (no lib) | 8 | Cost floor; multi-client model UNVERIFIED — confirm Tech Provider vs BSP (AiSensy first pilot) before selling |

### Quality/ops team
| Package | Score | Why |
|---|---|---|
| `vitest` + `jsdom` + `@testing-library/react/user-event/jest-dom/dom` (dev) | 8 | Unit/component, money-flow logic |
| `@playwright/test` (dev, Chromium CI) incl. visual screenshots | 8 | E2E + visual regression baselines in Git |
| `@lhci/cli` (dev/CI, non-blocking first) + built-in `next analyze` | 8 | Performance budgets |
| GitHub Actions: checkout@v7, setup-node@v7, upload-artifact@v7, least-privilege, SHA-pinned | 8 | CI quality gate |
| `@sentry/nextjs` cloud free (PII scrubbing, replay off) + `pino` server-only | 8 | Errors + structured logs; reject self-host |
| Umami script (cloud free first) | 8 | Cookie-free analytics; DPDP consent review before client sites |
| SEO: Next Metadata API + sitemap/robots only, no package | 8 | Per-client-site metadata from builder data |

## Later, gated (≥8/10, named trigger)
- `@puckeditor/core` 8 — only if drag-and-drop section editing enters scope; pin exact, constrain to template sections.
- `@tiptap/*` tiny MIT set 8.5 (or Lexical 8) — only if a rich-text field is specified; never Pro/Platform.
- `@atlaskit/pragmatic-drag-and-drop` 8 — drag reorder beyond buttons; keep button path.
- `@uppy/*` 8.5 — measured resumable/large-upload problem. `@orama/orama` 8 — facets/vector need.
- `@cantoo/pdf-lib` 8 — merge/stamp PDFs only.
- `ai` + `@ai-sdk/<provider>` 8 — gated API key + ₹ cost caps; explicit provider, no gateway string IDs.
- `promptfoo` devDep 8 — with AI launch, ~20 fixed builder eval cases.
- `@upstash/ratelimit` + `@upstash/redis` 8 — cross-instance limits when AI/public abuse arrives.
- `better-auth` 8 — OAuth/2FA/passkey/org trigger. Vercel Domains fetch — real custom domains.
- `recharts` 8 — real admin trend data, lazy-load admin only. `@tanstack/react-query` 8 — client polling/optimistic CRM.
- `msw` 8 — first real external API. Storybook/Chromatic-free/Argos — component library stabilises.
- PostHog cloud 8 — product-analytics question + real users; never self-host, keep off marketing.
- `next-intl` 8 — second-language decision. `flags` + `@flags-sdk/vercel` 8 — first gradual rollout.

## Rejected below 8/10 (reason)
- UI: Tremor install (React 18 peer, stale), AG Grid (split licence $999/dev), GSAP (proprietary licence,
  builder-product prohibition risk), React Spring/Formik/TanStack Form now/Headless UI/Ark UI/ECharts/Geist/
  Pa11y/dashboard-starter forks/second icon-motion-primitive layer.
- Builder: GrapesJS 6 (wrong architecture), Craft.js 3 (abandoned), BlockNote 6 (MPL/GPL-XL trap),
  Plate 7 (split licence), Novel 3 (stale), dnd-kit 7 (frozen legacy + pre-1.0 rewrite), next-themes 6,
  UploadThing 7 (storage lock-in, no BYOS), FilePond 7 (paid editor), plaiceholder 3 (archived),
  Puppeteer/Playwright for invoices (fit 5 on Vercel), pdf-lib upstream 3, jsPDF 7, FlexSearch/MiniSearch 7,
  hosted builders Builder.io/Plasmic/Makeswift.
- Backend: next-auth (feature-frozen), lucia install (deprecated), Drizzle migration (rewrite, no gain),
  DeepEval/Ragas (Python toolchain, no RAG), Arcjet ($25/mo before revenue), domain-sdk, unofficial
  WhatsApp libs (ban risk), Stripe (India UPI product), Brevo/SES now (fallback/later), WATI (priciest BSP).
- Quality: Lost Pixel (archived), Percy (cost), Winston (slow), @next/bundle-analyzer (Turbopack),
  Jest/Cypress duplicates, self-hosted Sentry/PostHog/Plausible/Flagsmith/Unleash/GrowthBook at Phase 1,
  next-seo for meta tags (redundant in App Router).

## Scorecard (plan fitness vs benchmark)
- UI/design plan 8/10 · Builder plan 8.8/10 · Backend plan 5.9/10 (right choices, integrations unbuilt:
  DB switch, payments, email, WhatsApp model) · Quality/ops plan 7.3/10 (CI/accounts not yet real).
- Overall resource plan: picks themselves ≥8/10; execution gaps are backend integrations + CI, already
  owned by backend/design teams.

## Unverified / confirm before spending
Reddit/X sentiment (none retrieved); Neon India region + GST invoicing; Razorpay pricing at KYC;
Meta Tech Provider eligibility for multi-client WhatsApp; BSP number portability; React 19.3/Next 16.5
peer compatibility per install (spike each: branch, install one, build, peer check); ₹/Devanagari in
react-pdf; storage provider for uploads; DPDP consent for analytics on client sites.
