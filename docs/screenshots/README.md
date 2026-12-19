# Screenshot QA — status 2026-12-19

No screenshots captured yet. `scripts/screenshot-qa.mjs` is ready and
`@playwright/test` 1.66.1 (Apache-2.0) is installed as a devDependency,
but no launchable browser exists in this environment:

- `npx playwright install chromium` — download from cdn.playwright.dev
  timed out twice (30s request timeout, Chrome for Testing 161.0.8219.4,
  playwright chromium v1260); the approval for that download also timed
  out, so it was not retried.
- System Chromium `/opt/meta-chromium/chrome` (Muse Browser
  158.0.8127.123) refuses direct launch:
  `Hatch WebGL domain policy is required for browser startup` (exit 13).

To capture (desktop 1440×900 + mobile 390×844; home/plans/templates/
builder/login + dashboard/admin login redirects; overflow, console
errors, page errors, failed requests; PNGs + report.json land here):

```bash
npx playwright install chromium   # once, needs network + approval
npm run build && npm run test:screenshots
# or against a running server:
BASE_URL=http://127.0.0.1:3102 npm run test:screenshots
```

Fallback evidence gathered 2026-12-19 against the running server on
:3102 (HTTP level only, not visual): smoke 38/38 pass; axe/jsdom
serious/critical violations 0 on /, /plans, /templates, /faq, /contact,
/login; /dashboard and /admin 307 → /login?next=… as expected.
Visual scores remain ±0.5 until real screenshots exist (docs/51).
