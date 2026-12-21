# 159 — Admin inner screens arrangement (2026-12-21)

User: baaki admin screens (Overview ke neeche saare options) reference
density par arrange karo, laptop 100% + phone compact, useful, no slop.
Colours own blue/white. Presentation only — logic/counts/permissions/
prices/forms unchanged (lanes verified action/field/permission counts).

## Baseline -> after (local render, demo/QA data, 1440x900 page height)
- Delivery 17901 -> 2379: kanban columns internal scroll, compact cards
  (email off face, in title/update), new-deliverable collapsed.
- Support 12256 -> 4505: ticket compact header + preview, triage/reply/
  resolve in collapsed "Reply / triage" details.
- Users 3108 -> 1426: actions column wider, short inline buttons, no clip.
- CRM Leads 2205 -> 1999, Orders 1727 -> 1636, Domains 1059 -> 1040:
  slim stat strip/chips, compact rows, Timeline in action row.
  Note: lead assignee inputs in details bound via form=id (native HTML).
- Analytics 958 -> 900 (fits one laptop screen): funnel left-aligned
  horizontal bars count+%, honesty note 2 lines, controls one row.
- Clients 1827 -> 1404; Catalogue 1544 -> 913 (5 plan cards one row,
  templates 3-col grid, edit forms in details full-width when open);
  Audit 1136 -> 1088; Settings 900 -> 900 (2-col card grid lg).
- Sidebar promo card removed (reference slop, wasted space).
- Phone 390: overflow 0 all 11 screens; heights also down
  (Delivery 22340->4570, Support 22154->5908, Users 9904->8376).

## Evidence
- tsc clean; next build --webpack PASS (turbopack fails on symlinked
  node_modules in this tree — pre-existing, not this change).
- Screenshots 1440+390 exact widths, full+viewport:
  workspace/your_files/agentluice-shots-inner-2026-12-21/
  (local render demo data, NOT live-browser photo).
- NOT TESTED: authenticated live visual, real iPhone/Safari, dark mode,
  lead-status save with form=id binding (QA click), settings opened-card
  width. Score not raised by builder: 6.0/10, 8 gate FAIL stands.
