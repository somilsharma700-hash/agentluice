# Brand Lane — Agent Louis logo directions (exploration only, NOT integrated)

Reference kept in all three: **Agent Louis**, gold **A + orbit + sparkle** on
dark green, tagline *Your AI Business Co-Founder*. No ® anywhere (not registered).
Nothing here is in `src/`/`public/`; user judges, builder does not self-approve.

## ⚠️ Conflict flagged, not resolved
Site currently runs **B Minimal SaaS (white/blue)** (docs/72 §1, §5: logo
monochrome, one token set, consistency FAIL). These directions are dark-green/
gold per the user's brand reference. Integrating any of them without migrating
the whole token system repeats the exact inconsistency docs/72/78 already
failed. Decision needed from user: green/gold brand system everywhere, or
B Minimal SaaS everywhere — this lane does not pick by integrating.

## Research note (gap-only, from docs 29–34, 44, 46, 65, 72, 78)
- Docs establish: one-system discipline is the gap (72 §5 FAIL), inflated
  scores are banned (78 §1), Fraunces+Inter already kept/wired (44), generic
  output = gate fail (78 §4.6). No doc contains a trademark search or a
  tested logo system — that gap is real, not filled here.
- Benchmark (Linear/Stripe identity discipline + premium service brands):
  **Behind** — they ship one mark, mono/small-size rules, favicon/OG parity,
  legal clearance; we have exploration sheets only. **Equal** — intent only:
  each sheet shows light/dark/mono/16–48px like a real system would require.
  **Ahead** — none claimed; no evidence.
- Intake (Adopt/Adapt/Reject, proof = used in these SVGs):
  - **Adapt: Fraunces (serif) + Inter (sans)** — named in `font-family` stacks
    in all 3 SVGs (fallbacks Georgia/system sans; fonts NOT embedded).
    Licence: both SIL OFL 1.1 (free, commercial use) — re-verify licence text
    before embedding/outlining in production. Cost ₹0, actively maintained,
    no permissions/hidden instructions (font files not fetched at all here).
  - **Reject: icon libraries / stock marks** (generic, docs/78 §4.6) and
    **AI-generated logo images** (not ownable geometry, not scalable, banned
    in this lane). **Reject: proprietary display fonts** (licence cost/risk,
    no need). No library/tool was installed; hand-coded SVG paths only.

## The three directions (genuinely different languages, not colour swaps)

### A · Orbit Atelier — `direction-a-orbit-atelier.svg`
Faithful evolution of the reference. Rounded-square deep-green (`#0C2E25`)
container, cream geometric A, tilted gold (`#C9A227`) ellipse orbit, 4-point
sparkle, gold crossbar. Serif wordmark (Fraunces/Georgia), tracked uppercase
tagline. Material: brass foil on matte green (print: foil/spot, screen: flat
gold — never gradient). Geometry: 100-unit grid, orbit −18°, sparkle at apex
quadrant. Scalability: strong ≥32px; at 16px orbit+sparkle clutter — needs a
simplified favicon cut (A + crossbar only). Not yet drawn: NOT TESTED.

### B · Architectural A — `direction-b-architectural-a.svg`
Swiss/grid language. Sharp-cornered green block, A as solid letterform with
gold bar, orbit deleted, sparkle reduced to a gold square (grid pixel).
Uppercase tracked grotesque wordmark (Inter). Material: flat ink, signage/
stamp friendly, cheapest to reproduce. Geometry: strict verticals, one accent
square. Scalability: best of the three — legible at 16px, true 1-colour mono.
Risk: closest to generic SaaS "A in a box"; distinctiveness rests on the
square spark + gold bar.

### C · Open Signal — `direction-c-open-signal.svg`
No container. A drawn as two converging arcs (services converging on the
owner), orbit swoosh becomes the crossbar, sparkle sits as a node at the apex.
Lowercase wordmark, sentence-case tagline, cream (`#FBF7EE`) ground. Material:
open, editorial, works as a drawn signature/motion path (arc can animate).
Geometry: 10-unit round-cap strokes. Scalability: weakest at 16px (thin arcs),
needs a bold small-size cut; no app-icon container yet. Most ownable silhouette
of the three, least "premium service", most "friendly product".

Each sheet contains: primary light lockup, primary dark lockup, mono
black-on-white lockup, and small-size row (symbol 16/24/32/48px + small lockup).

## Evaluation (builder's analysis only — NOT approval, no user-eye score)
| Criterion | A Atelier | B Architectural | C Open Signal |
|---|---|---|---|
| Relevance (A/orbit/sparkle/co-founder) | High — all cues literal | Medium — orbit dropped | High — cues abstracted |
| Originality | Medium — orbit-A is a known trope | Low–Medium — A-in-box common | Medium–High — arc-A silhouette |
| Memorability | High — sparkle+orbit hook | Medium — square spark | Medium–High — open arc |
| Professional / premium service | High — serif + foil | High — corporate discipline | Medium — friendly, less formal |
| Scalability (16px→signage, mono) | Medium — favicon cut needed | High — works as-is | Low–Medium — bold cut needed |

## Recommendation (for user to judge, not self-approved)
If the green/gold identity wins over B Minimal SaaS: **A for brand-facing
surfaces** (site hero, proposals, signage — closest to the reference the user
supplied) **with B's discipline rules** (mono, clear-space, small-size cuts)
applied to it; commission the A favicon cut before any integration. Choose C
only if the product should feel friendly/consumer rather than premium-service.
Choose B only if corporate/SaaS credibility matters more than the orbit story.
Final pick, and the green-vs-blue system decision, are the user's.

## Validation / NOT TESTED
- SVG XML parse (python `xml.etree`): **3/3 OK**. Rendered screenshots checked
  visually by builder (light/dark/mono/small rows present; A/B mono accent is
  white knockout so orbit/bar survive 1-colour).
- Wordmark text is live `<text>`, not outlined paths — final production logo
  must be outlined after font licence re-verification.
- **Trademark / prior-use search: NOT TESTED.** Contrast ratios, print/foil
  proof, favicon cuts, app-icon/OG, in-product consistency: NOT TESTED.
- No integration, deploy, commit, or AI-generated imagery in this lane.
