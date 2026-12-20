# Compact fit + login landing round (2026-12-20 night)

User video: login oversized on laptop, wants fit-to-screen no scroll;
then: every screen laptop+phone compact, too big. Then: admin login
lands on Settings security, should land on Overview.

## Root causes
- Section spacing tokens 5rem/7rem, card 1.75rem; display-xl up to
  3.2rem (tablet 3.9rem); marketing pages py-14 sm:py-20, mt-16.
- Auth pages py-8 sm:py-12 + p-8 aside + p-6 form + py-3 inputs.
- loginAction MFA-grace branch always redirected
  /admin/settings#security, ignoring next/Overview.

## Changes
- globals.css: section 3.25rem, section-lg 4.25rem, card 1.25rem;
  display-xl/lg/md and lede ~15% smaller (tablet too); laptop
  (>=1024px) root font 15px (Linear/Stripe density); phone keeps
  16px root and 44px targets.
- Auth (login/signup/forgot/reset/verify/MFA): py-5 lg:py-6,
  max-w-4xl, aside p-6, form p-5 space-y-3.5, inputs/buttons py-2.5.
- Marketing pages: py-14 sm:py-20 -> py-8 sm:py-10, mt-16 -> mt-10
  (home, builder, service, terms, privacy, faq, contact, trust,
  refund, how-it-works, templates detail, checkout pay, 404/error).
- Header py-3.5 -> py-2.5, logo smaller; footer mt-16 -> mt-10.
- Login: staff land on next || /admin (Overview). MFA grace reminder
  is now a banner on Overview with Set up now link to
  /admin/settings#security. Enrolled/past-grace MFA flow unchanged.

## Evidence (local build, Playwright measure)
- /login /signup /forgot: doc height == viewport (fits, no scroll)
  at 1440x900, 1366x768 and 390x844; overflowX 0 everywhere.
- Home/plans are long content pages, still scroll by design, now
  denser. Screenshot checked by eye (login 1366x768).
- tsc clean, build PASS, smoke 63/63, security 54/54.

## NOT TESTED
- Live authenticated login landing (parent browser recheck),
  real device. Score unchanged by builder: overall 7/10, 8 FAIL.
