# 158 — Reference density P0 (2026-12-21)

User: reference images read properly — components/elements; useful,
not AI slop; compact on laptop (100% features visible) and phone.

## Reference read (admin board + overview + client + website)
- Admin Overview fits one laptop screen: slim sidebar, 4 KPI in one
  row, Action Centre 6 tiles one row, chart + funnel side by side,
  delivery + pending side by side, recent leads/orders/activity in
  3 columns. Small type, tight padding, no explanation paragraphs.
- Client: profile strip, 5 service cards one row (icon+name+status),
  setup | website | quick actions, deliveries | approvals,
  orders | support | grow. Phone: list rows, bottom nav.
- Colours stay AgentLuice blue/white (user order); reference green/
  ivory NOT taken. No invented metrics; honesty labels kept.

## Changed (presentation only, no logic/count/permission change)
- Admin Overview: KPI cards compact (icon+short title one line,
  22px value, 11px sub), Action Centre 8 tiles one row on xl
  (4 on sm, 2 on phone), chart + Leads by stage side by
  side (horizontal stage bars: label, count, bar, %), Delivery Queue
  full-width compact with one-line count note (long paragraph cut,
  explanation kept in title), Recent orders/leads/activity 3 columns
  xl, 5 rows each, compact rows.
- Client Dashboard: next-step/profile/service cards/setup/quick
  actions padding and row heights tightened; setup ring text fixed.
- Phone: KPI titles no longer truncate (10px, tighter tracking);
  service list rows compact; bottom nav untouched.

## Evidence (local render, demo data — not live-browser photo)
- Admin Overview 1440x900: page height 1328px (was ~3000px full-page
  before this round); KPI row + Action Centre + chart/funnel +
  delivery + recent headers all inside first viewport.
- Client Dashboard 1440x900: 1515px. Phone 390x844 overflow 0 both.
- Screenshots: workspace/your_files/agentluice-shots-density-2026-12-21/
  (full-page + viewport, 1440 and 390, exact widths, no zoom).
- tsc clean, next build PASS. Smoke + live version in round report.
- NOT TESTED: authenticated live visual, real iPhone/Safari, dark mode.
- Score not raised by builder: 6.0/10, 8 gate FAIL stands.
