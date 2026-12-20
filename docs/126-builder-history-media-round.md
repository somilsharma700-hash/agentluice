# 126 — Builder autosave / version history / undo-redo / assets round

Date: 2026-12-20 IST. Baseline live version before slice: `941f5aa`.
Edited files were verified byte-identical to remote main before editing
(local tree is dirty elsewhere; nothing outside this slice was pushed).

## Already existed (verified, not rebuilt)
- Autosave: debounced draft text save, serialized saves, conflict 409
  protection, keepalive flush before publish/other forms, version
  snapshot at most once a minute.
- Version history: immutable SiteVersion snapshots, restore to draft,
  publish rollback, retention (50 drafts, published never pruned).
- Undo last draft change; photo upload with browser shrink, make-main,
  delete, owner-only serving.

## Gaps fixed in this slice
1. **Redo** (`redoSiteAction`): only straight after an undo; restores the
   "Before undo" snapshot, snapshots "Before redo" first, audited.
   Redo button disabled until an undo happens, with plain-English hint.
2. **Undo walks backwards**: repeated undo no longer toggles between two
   states; after "Undo to version T" the next undo goes before T, and
   undo after redo returns to the undo target.
3. **Version labels**: "Current draft" and "Live now" badges in history.
4. **Photo management**: move up/down (transactional reorder with spaced
   sortOrders, owner-scoped), rename with extension preserved and
   unsafe characters stripped, make-main hidden on the already-main photo.
5. **Multi-photo upload**: up to 10 at a time, one request per photo so
   one bad file never loses the rest, progress + partial-failure message.
6. **Autosave feedback**: saved time + draft version shown; Retry button
   on autosave error instead of only "use Save edits".

## Tests (local fresh build, test payments, sqlite preview)
- `scripts/builder-history-e2e.mjs`: **18/18 PASS** — login, draft,
  edit A/B, autosave version, undo→Alpha, redo→Beta, two uploads,
  move up, rename keeps extension, order verified, cross-account
  rename refused 404. (Signup is rate-limited locally, so the E2E logs
  in with FLOW_CLIENT_* test users when provided.)
- `scripts/builder-history-media-test.mjs`: **15/15 PASS** with BASE_URL
  (13 static guards + unauth media/autosave refused).
- Smoke **63/63**, security-regression **54/54**, `tsc --noEmit` clean,
  production build PASS.

## NOT TESTED
- Live authenticated builder visual (saved login stale; HTTP/E2E only).
- Real-device multi-photo upload; human 9-minute builder claim.
- Score unchanged by builder: overall 7/10, 8 gate FAIL.
