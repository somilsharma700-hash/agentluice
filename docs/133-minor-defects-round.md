# 133 — Minor defects round (2026-12-20 night)

Base: live de677e4. Har edited file pehle remote se byte-match verify ki,
sirf wahi files push huin — parallel kaam revert nahi hoga.

Fixes:
- Ragged plan column: non-recommended rows ko recommended jaisi padding
  (px-5/sm:px-7), price-column buttons full-width — right edge seedhi.
- Delivery row heights: service/title/name/email ek line truncate
  (title attr me poora), meta line min-h-8 reserved — cards ki height
  email wrap se nahi badalti.
- Sidebar name truncated: footer stacked, naam poora wrap hota hai,
  Log out neeche — "AgentLuice A…" khatm.
- Pills wrap: Badge primitive + goal pills + delivery count pills
  whitespace-nowrap + shrink-0 — pill ke andar text nahi tootega.
- Email wrap: delivery/overview email truncate+title, support
  break-words — break-all mid-word todna band.
- Dual highlight flash: admin + client nav me clicked item turant
  akela light hota hai (optimistic pending), purana section saath nahi
  jalta; CRM tab sync se pehle koi galat Leads highlight nahi.
- Auth flicker: header auth area fixed width reserve (7.5rem/13rem),
  placeholder aur final buttons ek jitni jagah — layout shift nahi.

Tests: tsc clean, build PASS. NOT TESTED: live authenticated visual
(phone+laptop) is round ke baad, real device.
Score: overall 7/10, 8 gate FAIL (builder score nahi badhata).
