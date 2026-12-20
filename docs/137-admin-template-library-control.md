# 137 — Admin template library: category, add, control (2026-12-20 night)

User defect (23:20 IST): in Admin → Plans & Templates, choosing a template
category did not show that category's templates, there was no way to add a
template, and control was missing.

Root cause: `/admin/catalog` Template library had no category chooser at all
(only a text search), no add-template form, and edit covered only
tier/price/active/description — name/category were not editable and hidden
templates showed no Hidden badge in the list.

Fix:
- Category chips (All + each category with count) above the library;
  `?cat=` filters the list, count reads "3 of 12", `#templates` anchor with
  scroll margin, empty state with "Show all" door.
- "+ Add a template" panel (catalog:edit only): name, category (pick existing
  or type new), tier, premium price, Selling toggle, description, step-up
  confirm. Slug auto-generated and de-duplicated; sections/suggestions/
  palette/layout copied from the first template in that category so the
  builder works immediately. Audit `template-create`.
- Edit now includes name + category; list shows Hidden badge; expanded card
  has a Preview link to `/templates/[slug]`; save returns to the same
  category filter.
- `err`/`note` redirect helpers now place query params before `#hash`
  (previously `…#templates?notice=` would have broken).

Evidence (local, `.al-tpl` copy of remote main; both edited files verified
byte-identical to remote before edit):
- tsc clean, `next build` PASS, security-regression 55/55.
- Local server + admin session: `?cat=Salon & Spa` showed only the 3 salon
  templates ("3 of 12"), other categories absent.
- Add form POST created `qa-glow-test` (sections/suggestions copied, audit
  row written), redirect to category + notice + `#templates`; public
  `/templates?category=…` listed it and `/templates/qa-glow-test` was 200.
  QA template deleted from local DB after the test.
- NOT TESTED: live authenticated visual after push (parent browser recheck),
  phone viewport.

Score: builder does not raise it — overall 7/10, 8 gate FAIL stands.
