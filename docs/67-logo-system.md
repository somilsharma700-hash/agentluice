# Louis Agent — Logo System

User caught a basic gap (2026-12-19): a worldwide product had no logo, only a plain "L" in a box. This fixes it as a system, not a picture.

## Benchmark principles (Shopify / Stripe / Linear)
- Separate mark + wordmark; mark alone must work as favicon/app icon at 16px.
- One-colour version must survive (invoice, dark tab, partner wall); no gradients/shadows.
- Light + dark variants, clear space = height of the brass point, minimum lockup width 96px, mark minimum 16px.
- Owned colour + own type (Fraunces wordmark) carry recognition, not decoration.

## Three directions (screenshot: docs/screenshots/logo-directions.png)
| Direction | Idea | 16px | Distinct | Fits identity | Score |
|---|---|---|---|---|---|
| **A. Counter Mark (chosen)** | L foot = shop counter, brass point = order stamp | Clear | Yes | Shop-counter editorial, ink/teal/brass | **8.5/10** |
| B. Open Doorway | Dukaan arch | Clear | No — generic arch SaaS | Warm but no L | 6/10 |
| C. LA Monogram | Initials | Crowded | Medium | Law-firm formal | 6.5/10 |

## Chosen system — files in `public/brand/`
- `logo-primary.svg` / `logo-primary-dark.svg` — mark + wordmark lockup
- `logo-primary-mono.svg` / `logo-primary-mono-white.svg` — one-colour
- `logo-mark.svg` / `logo-mark-dark.svg` / mono variants — icon only
- `favicon.svg`, `app-icon.svg`, `app-icon-teal.svg`
- Colours: ink `#16211c`, paper `#f6f3ec`, teal `#0c5a4c`, brass point `#b98a1e`
- Geometry (64 grid): stem `M15 9h13v31h27v15H15z`, brass point cx 48.5 cy 16.5 r 7

## Usage in product
- `src/components/logo.tsx` — `LogoMark` + `LogoWordmark`, single source
- Marketing header, app topbar (dashboard/admin/checkout/auth), footer (dark)
- Favicon via layout metadata + `src/app/icon.tsx`; OG image draws same mark
- Customer published sites (`/site/*`) keep NO Louis logo — their shop, their brand

## Rules
- Never stretch, recolour outside palette, add gradient/shadow, or put mark on busy photo.
- Wordmark always "Louis Agent" (Louis ink/paper, Agent teal/mint).
- Honest limit: wordmark SVG uses Fraunces with Georgia fallback; outline conversion is a print-stage step. Trademark search not done — required before legal filing.
