# 127 — Video review: admin panel, professional way (2026-12-20)

## What the user sent
- 162s phone video walking the live admin on a laptop: Overview,
  Analytics, CRM leads, Orders, Delivery, Plans & templates, Users,
  Settings, back to Overview.
- Audio is very quiet (mean -29dB, far mic). Local transcription
  (faster-whisper base + small, loudnorm) recovered only fragments:
  "admin panel", "professional way". The rest was NOT reliably
  recoverable — marked honestly, not invented.
- Intent read from the screens + standing orders (expert judgement,
  not word-chasing): the panel must look and work like a professional
  business tool — no wasted space, no meaningless chart, every panel
  with a direct door, whole product, not one screenshot.

## Benchmark
Shopify admin / Linear: dense sidebar, full-width work area, bar
charts with baseline + date axis for sparse daily data, panel headers
with View-all doors, counts that lead somewhere.

## Changes (this slice)
1. Admin + client dashboard work area widened: max-w-7xl (1280) ->
   1440px, tighter side padding. Marketing pages unchanged.
2. Admin sidebar 248 -> 232px, gap 5 -> 4, top padding tightened:
   more room for the actual work on laptop.
3. Overview 14-day chart: zigzag polyline (meaningless with sparse/
   zero revenue) replaced with grouped bars (leads blue, real revenue
   green), baseline, date labels, legend chips, hover title per day,
   zero days shown as faint stubs — honest, never inflated.
4. Recent orders / Recent leads panels gained "View all" doors.

## Not changed / honest limits
- Prices, scope, demo labels, RBAC untouched.
- Audio words beyond the two fragments: NOT TESTED / unrecoverable
  locally. If the user names a specific screen from the video, that
  screen gets the next slice.
- Live-browser authenticated visual: NOT TESTED (stale saved login).
- Score unchanged by builder: overall 7/10, 8 gate FAIL.
