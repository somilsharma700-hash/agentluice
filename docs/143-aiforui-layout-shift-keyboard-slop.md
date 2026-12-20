# 143 — aiforui prompts: layout shift, keyboard, slop cut (2026-12-21 night)

Source prompts: aiforui.dev/prompts (Emil Kowalski) — #2 layout
shift, #3 skeleton sizing, #4 keyboard-only, slop-cut #1/#2.
Base live ed9ac03. Files byte-compared with remote main before edit
(globals.css, client-bits.tsx, error.tsx were behind remote in this
tree — remote version taken as base, nothing reverted).

## Layout shift (prompt 2 + 3)
- `html { scrollbar-gutter: stable }` — modal/menu scroll-lock no
  longer widens the page and shifts every line.
- Plans selection total bar reserves `min-h-24` — picking the first
  service no longer pushes the compare section down.
- New skeletons sized to the real UI: `/dashboard/loading.tsx`
  (header + 4-stat strip + panel) and `/dashboard/reports/loading.tsx`
  (title + period toggle + summary strip + section). Dashboard root
  and reports previously had no loading state at all.
- Already present, verified in code, not re-done: auth buttons
  reserve fixed width while session loads; tabular numbers on
  prices/counts; template sticky CTA; preview scrollbar-gutter.

## Keyboard (prompt 4)
- Command palette (⌘K): focus trap (Tab cannot escape to the page
  behind the aria-modal dialog), Escape/backdrop close returns focus
  to the element that opened it (was lost to body), combobox/listbox
  semantics with aria-activedescendant, arrow-key active item
  scrolls into view (was hidden below the fold of the list).
- Mobile menu: Escape returns focus to the menu button (focus was
  on an unmounting link, landing on body).
- Already present, verified: global :focus-visible ring + dark-band
  variant, skip links, Services dropdown Escape+refocus, admin
  drawer focus return, scrollable regions tabIndex=0 with labels,
  gallery native dialog.

## Slop cut (prompts: cut taglines/helper labels, remove agent slop)
- Error + 404 pages: decorative dotted gradient-mask layer removed;
  redundant eyebrow labels ("AgentLuice", "Page not found" above a
  404 + heading that already say it) removed.
- Not cut, deliberately: prices, proof, helper text that carries
  money/trust meaning. No layout rebuild, no token change — the
  design system already has one spacing/type scale.

## Tests
- TypeScript clean, security regression 55/55.
- Smoke guards added: 404 has no texture layer, plans bar reserves
  height. Live smoke after deploy is the proof.
- Local next build NOT RUN (symlinked node_modules, doc 139) —
  deploy build + health version change is the build evidence.

## NOT TESTED / honest remaining
- No before/after video or CLS measurement: Playwright live tunnel
  still blocked in this environment, real-device Safari NOT TESTED.
  Fixes are cause-level (reserved space, trap, focus return), not
  measured CLS numbers — do not claim a CLS score.
- Full keyboard walk of every admin/dashboard screen NOT TESTED;
  palette + mobile menu + dropdowns + drawer verified in code only.
- Score unchanged by builder: overall 7/10, 8 gate FAIL.
