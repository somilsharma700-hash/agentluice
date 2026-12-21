# Lighthouse + Knip audit — AgentLuice (2026-12-20, read-only, no code edit)

Live version checked: d4d74e1 (health ok, db postgres, latency 68ms).

## Lighthouse — NOT TESTED (honest)
- `npx lighthouse` live URL par CHROME_INTERSTITIAL_ERROR: is machine ka egress proxy Chrome ko tunnel nahi deta (ERR_TUNNEL_CONNECTION_FAILED). Site ki galti nahi — curl se sab 200.
- Local `.next` build parallel teams ke kaaran adhoora (home 404 local), isliye local Lighthouse bhi nahi chala.
- **Performance/SEO score claim nahi.** Score chahiye to browser team / PageSpeed Insights se chalana hoga.

## Speed evidence (curl, live)
- / 200, TTFB 0.68s, total 0.79s, HTML 147KB
- /plans 200, TTFB 0.71s, HTML 80KB
- /templates 200, TTFB 0.66s, HTML 162KB (sabse bhaari)
- /login 200, TTFB 0.68s, HTML 27KB
- /contact 200, TTFB 0.77s · /site/demo 200, TTFB 0.67s
- Errors: HTML size bada (147–162KB) — inline data/RSC payload ghatao; TTFB ~0.7s har page (DB/settings har request) — cache/static badhao.
- Local chunks: sabse bada 420KB, phir 224KB, 164KB, 148KB, CSS 92KB; static total 1.9MB. JS bundle halka karna bacha hai (recharts/admin code public pages par na aaye — verify).
- public/samples 612KB images, public/brand 204KB.

## SEO evidence (live)
- robots.txt sahi: dashboard/admin/checkout/login/api disallow, sitemap link hai.
- sitemap.xml: 23 URLs, sahi domain.
- Home title/description/canonical/OG image (1200×630) sab present, naam AgentLuice.
- Bacha risk: domain agentluice-six.vercel.app hai (apna domain nahi) — SEO/trust launch blocker, pehle se known.

## Knip — dead code (npx knip, exit 0)
- Unused files 26: 25 scripts/* test/shot scripts (jaanbujhkar rakhe test tools — delete se pehle confirm) + `src/components/theme-toggle.tsx` (dark mode hatane ke baad ka stub — asli dead).
- Unused dependency: `pg` + `@types/pg` (Prisma adapter use hota hai, pg direct nahi).
- Unused exports 25 groups, sabse bada `src/lib/consultant.ts` ke 15 exports (poora module lagbhag dead), phir admin-metrics (rupees/userRows/overviewMetrics), client-bits (DesktopNav/MobileNav/DashboardNav/Header), ui-primitives (EvidenceBadge/Card/Skeleton), actions (submitFeedbackAction/resendVerificationAction), admin-actions prompt actions.
- Unused exported types 3: DashNavItem, UserRow, Module/Action.
- Note: server actions/framework exports par Knip false-positive ho sakta hai — delete se pehle har ek verify.

## Fix order (suggestion)
1. theme-toggle stub + pg/@types/pg hatao (safe).
2. consultant.ts dead exports verify karke ghatao.
3. HTML payload + TTFB cache, templates page halka.
4. Lighthouse asli score browser/PageSpeed se, phir budget gate.
