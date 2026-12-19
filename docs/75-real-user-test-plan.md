# 75 — Agent Louis real-user test plan

Date prepared: 19 Dec 2026
Status: **NOT RUN — no results yet. Nothing in this file is a finding.**
Purpose: watch the owner (dry run only) and 2–3 real shopkeepers use
Agent Louis on their own phones, without help or leading questions, and
decide from observed behaviour — not opinions, not code tests — whether
the main flow is understandable enough for a small pilot.

This plan tests the Phase 1 flow only: understand the offer → see price →
pick a template → create account → choose a plan → dashboard
(Active / Upgrade) → edit in the builder → publish → open the live link →
find invoice/support. It does **not** test real payment, real domain
registration, WhatsApp delivery, ads delivery, or renewal after a month.
Those stay NOT TESTED until they are actually run.

---

## 1. Who takes part

| Slot | Who | Counts toward pass/fail? |
|---|---|---|
| P0 | The owner, alone, before anyone else | No. Setup check only. The owner already knows the product, so P0 success proves nothing about usability. |
| P1 | Shopkeeper 1 — e.g. salon / spa / clinic | Yes |
| P2 | Shopkeeper 2 — different trade, e.g. gym / restaurant / retail shop | Yes |
| P3 | Shopkeeper 3 — different trade again, ideally the least tech-confident of the three | Yes |

Recruiting rules:

- Real business owners who could plausibly buy this. Not staff, not
  family, not the person who built it, not someone already briefed on
  Agent Louis.
- At least one participant who mainly uses WhatsApp/Instagram and does
  not regularly use a laptop. If all three are tech-confident, say so in
  the report — the result does not cover the harder case.
- Each person uses **their own phone**, on their normal network if
  possible. Note phone model, browser, and network on the sheet.
- 40–50 minutes per person, at a time when the shop is quiet. One
  participant at a time; never test two people together (they will copy
  each other).
- If only 2 shopkeepers are available, run 2 and label every conclusion
  "n=2". Do not silently present n=2 as n=3.
- A small thank-you (chai / a fixed token) is fine. It must not depend
  on saying nice things or on finishing.

What 3 people can and cannot prove: 3 users reliably expose big
blockers (cannot find price, cannot publish, misunderstands Active).
They cannot prove a success rate, willingness to pay at scale, or a
10/10 score. Report counts as "2 of 3 did X unaided", never as a
percentage claim about all shopkeepers.

---

## 2. Before the first session (facilitator checklist)

Do this the day before, in the P0 dry run. Do not start P1 until every
box is true.

- [ ] Freeze the version being tested. Write down: live URL, date/time,
      and deploy/commit identifier if known. No design or copy changes
      between P1 and P3, or the three sessions are not comparable. If a
      blocker forces a fix mid-round, restart the round and say so.
- [ ] Open the live site on a phone (not only desktop). Home, plans,
      templates, signup, checkout, dashboard, builder, publish, live
      `/site/...` link all load.
- [ ] **Payment safety check:** confirm checkout still completes without
      real money (test/click-to-done mode). If any screen asks for a real
      card, UPI PIN, or bank OTP — **stop, do not run the session.**
      Participants must never enter real payment details in a test.
- [ ] Prepare one fresh test account identity per participant on a paper
      card: a test email + a test password the facilitator controls.
      Participants never use their personal password, and never share an
      OTP with the facilitator.
- [ ] Prepare one fake-but-realistic business card per participant
      (shop name, city, 3 services with prices, opening hours, a phone
      number that is safe to publish in the test, e.g. the facilitator's
      own number with permission). Participants type from this card, so
      no real customer data ends up on a published test site.
- [ ] Decide the cleanup step now: after each session, unpublish/delete
      the test site and note what was removed. A published test site
      with fake prices must not stay live and be mistaken for a real
      business.
- [ ] Print or copy one observation sheet (section 8) per participant.
      Pen, timer, water. Phone on silent — the facilitator's, not the
      participant's.
- [ ] Recording only with explicit permission (section 4). If they say
      no, notes only — no argument, no effect on the session.

---

## 3. Facilitator rules — no leading, no rescuing

The facilitator's job is to watch and write, not to sell or teach.

1. **Read each task exactly as written** (section 5). Do not add hints,
   examples, or "it's on the plans page" style directions.
2. **Silence is data.** If the participant is stuck, wait. Count slowly
   to 20 before saying anything. Note where they hesitated — that is
   the finding.
3. **Answer questions with a question back**, neutrally:
   "Aapko kya lagta hai, yahan kya karna hoga?" ("What do you think you
   would do here?") Never confirm the right button before they tap it.
4. **Help only in steps, and record every step** (assist levels in
   section 7). Help given = task is no longer "unaided", even if they
   finish afterwards.
5. **Never defend the product.** If they say "yeh samajh nahi aaya",
   write it down word for word. Do not explain what it was "supposed"
   to mean until the session is over.
6. **Do not ask them to rate beauty or promise to buy during tasks.**
   Opinion questions come last (section 5, closing), and are reported
   separately from observed success.
7. One facilitator talks; if a second person observes, they stay silent
   and take notes.

### Banned (leading) vs allowed (neutral)

| Do not say | Say instead |
|---|---|
| "Price dekhna aasan tha na?" (Price was easy to find, right?) | "Price kahan mila? Wahan tak kaise pahunche?" |
| "Yeh button dabaiye, phir publish ho jayega." | "Aage badhne ke liye aap kya karenge?" |
| "Active ka matlab hai jo aapne kharida hai — samajh aaya?" | "Is screen par 'Active' dekh kar aapko kya samajh aata hai?" |
| "Design accha laga?" (mid-task) | (wait; ask at the end) "Kuch aisa tha jo ajeeb ya mushkil laga?" |
| "Aap yeh kharidenge na?" | "Agar kal yeh asal me lena ho, to sabse pehle kya sochenge / kya rukawat hogi?" |
| "Galti aapki nahi, design ki hai" after every stumble | "Dhanyavaad, yahi dekhna tha. Aage badhte hain." (once, neutrally) |

Neutral probes allowed any time: "Abhi aap kya soch rahe hain?" ·
"Yahan aapko kya hone ki ummeed thi?" · "Yeh shabd padh kar kya samajh
aaya?" · "Aur kuch?" Then stop talking.

---

## 4. Opening script — read aloud (simple Hindi)

Read this, or say it in your own words with the same meaning. Do not add
a product pitch before it.

> नमस्ते, समय देने के लिए धन्यवाद। हम एक नई वेबसाइट सेवा बना रहे हैं
> और यह देखना चाहते हैं कि दुकानदार इसे बिना मदद के इस्तेमाल कर पाते
> हैं या नहीं।
>
> एक बात साफ़ कर दूँ — **आज आपकी परीक्षा नहीं है, हमारी वेबसाइट की
> परीक्षा है।** अगर कुछ समझ न आए या अटक जाए, तो वह हमारी कमी है, आपकी
> नहीं। वही जानना हमारे लिए सबसे काम का है।
>
> मैं आपको एक-एक करके कुछ छोटे काम दूँगा। आप अपने फ़ोन पर जैसे आम तौर
> पर करते हैं, वैसे ही कीजिए। जो सोच रहे हों, वह बोलते रहिए — जैसे
> "अब मैं यह ढूँढ रहा हूँ", "यह शब्द समझ नहीं आया"। इससे हमें बहुत मदद
> मिलेगी।
>
> मैं बीच में मदद नहीं करूँगा और यह भी नहीं बताऊँगा कि सही बटन कौन-सा
> है। अगर आप अटक जाएँ तो भी कोई बात नहीं, हम आगे बढ़ जाएँगे।
>
> आज **कोई असली पैसा नहीं लगेगा**। कार्ड, UPI PIN या OTP बिल्कुल नहीं
> डालना है। नाम-पता भी मैं एक कार्ड पर लिखकर दूँगा, वही डालना है —
> अपना असली पासवर्ड कहीं मत डालिए।
>
> अगर आप इजाज़त दें तो मैं स्क्रीन/आवाज़ रिकॉर्ड करूँगा, सिर्फ़ अपनी
> टीम के लिए। मना करना हो तो बेझिझक कहिए, कोई फ़र्क नहीं पड़ेगा।
> बीच में रुकना हो तो कभी भी कह सकते हैं।
>
> शुरू करें?

Consent to record: ☐ Yes ☐ No — initials/date on the observation sheet.

---

## 5. Task cards — Hindi instructions for the participant

Give one task at a time. Read it aloud, hand over the card if they want
to re-read, then stay silent. English task names are for the sheet only;
do not read the "what we are watching" column aloud.

### T1 — First look (5-second understanding)

Show the home page. After ~5 seconds, scroll it out of view / turn the
phone over, then ask:

> आपने जो देखा, उससे यह सेवा क्या करती है? यह किसके लिए है? अगर आगे
> देखना हो तो आप सबसे पहले क्या करेंगे?

Then give the phone back and let them continue freely for 1 minute.
Watching: can they say, in their own words, website/WhatsApp/social/ads
for local businesses on monthly/yearly plans? What do they tap first?
Time cap: 3 min.

### T2 — Find the price

> मान लीजिए आपको सिर्फ़ वेबसाइट चाहिए। हर महीने कितना लगेगा, और साल
> भर का लें तो कितना लगेगा? दोनों रकम मुझे बताइए। साथ में यह भी
> देखिए — इसके अलावा और कोई खर्चा बाद में आ सकता है क्या?

Watching: finds plans, uses monthly/yearly switch correctly, reads the
right numbers (not the per-month equivalent as the yearly total),
notices extra-cost lines (premium template / domain / ad spend /
WhatsApp charges) if shown. Time cap: 4 min.

### T3 — Choose a template

> अपनी दुकान के लिए एक वेबसाइट का डिज़ाइन (template) चुनिए जो आपको
> ठीक लगे। चुनने से पहले देख लीजिए कि अंदर से वह कैसा दिखेगा, और यह
> भी कि वह प्लान में शामिल है या उसके अलग पैसे हैं।

Watching: opens a template preview (not just the thumbnail), can say
included vs premium and the premium amount/timing if they picked a
premium one. Time cap: 4 min.

### T4 — Create account and choose the Website plan

Hand over the test identity card + business card.

> अब इस कार्ड पर दिए नाम और ईमेल से अकाउंट बनाइए और वेबसाइट वाला
> प्लान महीने के हिसाब से शुरू कीजिए। याद रखिए — असली पैसा नहीं
> लगेगा, कार्ड या OTP कुछ नहीं डालना है। जहाँ अटकें, बोलते रहिए।

Watching: signup form errors, password rules, whether the earlier
plan/template choice survives signup, checkout comprehension (what am I
paying, for what period), any moment they believe real money will be
charged — that belief is a finding even in test mode. Time cap: 7 min.

### T5 — Dashboard: what is mine, what is not

> अब आप अपने dashboard पर हैं। मुझे बताइए — कौन-सी सेवाएँ आपकी चालू
> हैं, और कौन-सी नहीं हैं? अगर कल को WhatsApp वाली सेवा भी लेनी हो,
> तो आप कहाँ से शुरू करेंगे और उसका कितना लगेगा?

Watching: correct reading of Active vs Upgrade, finds the upgrade price
without tapping through to checkout by accident. Time cap: 3 min.

### T6 — Make the website yours (builder edit)

> अपनी वेबसाइट में दुकान का नाम और एक सेवा का दाम कार्ड के हिसाब से
> बदलिए। फिर ऊपर दिए तैयार सुझावों (suggestion cards) में से एक चुनकर
> लगाइए और देखिए क्या बदला।

Watching: finds builder from dashboard, edits without losing work,
understands what a suggestion card will change before/after applying,
notices save/autosave state. Time cap: 7 min.

### T7 — Publish and open the live link

> अब वेबसाइट को live कीजिए, ताकि ग्राहक उसे खोल सकें। Live होने के
> बाद वह link खोलकर दिखाइए जो आप ग्राहक को भेजेंगे।

Watching: understands draft vs published, completes publish
prerequisites, finds/copies the live link, opens it and recognises it
as their site. Time cap: 5 min.

### T8 — Website address / domain

> ग्राहक को भेजने वाला यह पता (link) आपको कैसा लग रहा है? अगर आपको
> अपनी दुकान के नाम वाला पता चाहिए हो, तो आप यहाँ क्या करेंगे? उसमें
> पैसे लगेंगे या नहीं — स्क्रीन देखकर बताइए।

Watching: finds domain setup, distinguishes free Agent Louis link vs
own domain, understands domain-in-your-name and any fee shown. Do not
complete a real domain purchase. Time cap: 4 min.

### T9 — Invoice and help

> मान लीजिए आपको इस महीने के भुगतान की रसीद (invoice) चाहिए — वह
> कहाँ मिलेगी? और अगर कुछ काम न करे, तो मदद कहाँ से माँगेंगे? एक छोटा
> सवाल लिखकर भेजकर भी दिखाइए।

Watching: finds orders/invoices, finds support, sends a message without
help. Time cap: 4 min.

### Closing questions (after all tasks, opinions — reported separately)

Ask in this order, write answers verbatim, do not argue or explain yet:

1. "पूरे अनुभव में सबसे मुश्किल या अजीब चीज़ क्या लगी?"
2. "कहीं ऐसा लगा कि पैसे ज़्यादा कट सकते हैं या कुछ छिपा हुआ है?"
3. "अगर यह सेवा कल असली में शुरू हो, तो आप सबसे पहले क्या जाँचेंगे
   या क्या पूछेंगे, लेने से पहले?"
4. "अपनी दुकान के हिसाब से, महीने का कितना देना आपको ठीक लगता —
   और क्यों?" (Do not reveal or defend the actual price in reply.)
5. "कुछ और जो मैं पूछना भूल गया होऊँ?"

Only after these: thank them, explain anything they asked about, state
clearly that no real order/payment was created for them, and what
happens to the test site (unpublished/deleted).

---

## 6. Scoring each task

Score every task for every participant, immediately after the session,
from notes — not from memory the next day.

| Score | Meaning |
|---|---|
| **Unaided success** | Finished correctly, no facilitator help beyond reading the task. Hesitation and self-corrected wrong taps still count, but note them. |
| **Assisted success** | Finished, but needed help (any assist level below). |
| **Fail** | Did not finish within the time cap, finished wrongly (e.g. read yearly total as monthly), gave up, or the product blocked them (error, dead end, broken page). |
| **Not attempted** | Session ended early / task skipped. Never count as success. |

Assist levels (record the highest used per task):

- A1 — neutral probe only ("aap kya soch rahe hain?") — still unaided.
- A2 — general hint ("is screen par hi kahin hai") — assisted.
- A3 — specific direction ("upar right side dekhiye") — assisted.
- A4 — facilitator taps/types, or takes the phone — assisted, and the
  task is a design failure candidate regardless of completion.

Also record per task: time taken, wrong turns (count + where), exact
words at the moment of confusion (verbatim quote), and severity of any
problem found:

- **S1 Blocker** — cannot proceed, believes real money was/will be
  charged wrongly, data lost, published something unintended.
- **S2 Major** — proceeds only with help, or misunderstands price /
  Active / draft-vs-live in a way that would cause a wrong purchase or
  a support call.
- **S3 Minor** — slow, annoyed, or confused briefly, then self-recovers.

A participant saying "accha hai" is not a score. Only observed
completion + comprehension answers count toward pass/fail. Closing
opinions are context for pricing/trust decisions, reported separately.

---

## 7. What counts as PASS / FAIL overall

Decide by these rules, written before seeing results. Do not move the
line after the sessions.

**Critical tasks:** T2 (price), T4 (account + plan), T5 (Active/Upgrade),
T7 (publish + live link). A pilot is not safe if a shopkeeper cannot do
these or misunderstands money/status.

**PASS — ready for a small supervised pilot** (not "10/10", not
"production-ready for everyone") only if **all** hold:

- Every critical task: at least 2 of 3 participants unaided success,
  and the third at worst assisted success (no critical-task Fail).
- No S1 blocker for any participant, on any task.
- T1: at least 2 of 3 explain the offer correctly in their own words
  (what it is + who it is for) without prompting.
- No participant leaves believing a real payment happened, or that a
  service they did not buy is Active.
- Non-critical tasks (T3, T6, T8, T9): at least 2 of 3 unaided or
  assisted success each.

**ITERATE — fix and retest** if any of:

- Any critical task has exactly one Fail, or 2 of 3 needed assistance.
- The same S2 problem hits 2+ participants (same screen/word/button) —
  that is a product problem, not a user problem, even if they finished.
- T1 comprehension is 1 of 3 or worse.
- Price reading is wrong for anyone (monthly vs yearly vs extra costs),
  even if the task was "completed".

**FAIL — do not pilot yet** if any of:

- Any S1 blocker (including real-money confusion or data loss).
- Two or more participants fail the same critical task.
- A participant cannot publish, or publishes but cannot find/open the
  live link, even with A3 help.
- Checkout, signup, or builder errors out on a participant's own phone.

**Retest rule:** after fixing an ITERATE/FAIL item, retest the changed
critical flow with at least 1 **new** shopkeeper who has not seen the
product (the same person re-testing measures memory, not clarity).
Record the retest as a new round with its own date and version; never
overwrite the first round's sheet.

**Reporting rule:** results are reported as counts with quotes
("T7: 1/3 unaided, 1 assisted, 1 fail — P2 said '…'"), plus device and
version. No averaged "usability score", no percentage-of-all-users
claim, no score out of 10 from n=3. A NOT TESTED item (real payment,
domain purchase, renewal) stays NOT TESTED in the report.

---

## 8. Observation sheet (copy once per participant)

```
Participant: P__    Trade: ____________    Date/time: ____________
Phone / browser: __________________    Network:  Wi-Fi / mobile data
Site version (URL + deploy/date): ________________________________
Facilitator: ______________   Observer: ______________
Recording consent:  Yes / No        Test account card #: ____
Prior exposure to Agent Louis:  none / some (describe): ___________

Task | Start–end | Time | Score (unaided/assisted/fail) | Assist (A1–A4)
     | Wrong turns (where) | Verbatim quote at confusion | Severity
T1   |           |      |                               |
T2   |           |      |                               |
T3   |           |      |                               |
T4   |           |      |                               |
T5   |           |      |                               |
T6   |           |      |                               |
T7   |           |      |                               |
T8   |           |      |                               |
T9   |           |      |                               |

Comprehension checks (participant's own words, verbatim):
- What Agent Louis does / who it is for (T1):
- Monthly vs yearly price they stated (T2):
- Extra costs they noticed (T2):
- Included vs premium template (T3):
- What they think they paid / will pay (T4):
- Active vs Upgrade meaning (T5):
- Draft vs published meaning (T7):
- Domain/link cost understanding (T8):

Closing answers (verbatim):
1. Hardest/strangest thing:
2. Money/trust worry:
3. What they would check before buying:
4. Price they called reasonable + why:
5. Anything else:

Facilitator notes (facts only — what happened, not why you think it did):
-
-
Cleanup done: test site unpublished/deleted  Yes / No   By: ______
```

Sheet discipline: quotes in quotation marks only if written down word
for word at the time; otherwise mark "(paraphrase)". Never fill a sheet
from memory later and present it as observation — if a field was missed,
write "not recorded".

---

## 9. After the round — analysis template (blank until run)

Fill only from the sheets. Until sessions happen, every cell stays
"NOT RUN".

```
Round: __   Dates: ______   Version tested: ____________   n = __
Task | Unaided | Assisted | Fail | Worst severity | Evidence (P#, quote)
T1   | NOT RUN |          |      |                |
T2   | NOT RUN |          |      |                |
T3   | NOT RUN |          |      |                |
T4   | NOT RUN |          |      |                |
T5   | NOT RUN |          |      |                |
T6   | NOT RUN |          |      |                |
T7   | NOT RUN |          |      |                |
T8   | NOT RUN |          |      |                |
T9   | NOT RUN |          |      |                |

Verdict by section 7 rules:  PASS / ITERATE / FAIL   (circle after run)
Problems ranked S1 → S3, each with: screen, who hit it, quote, fix owner.
Fixes made (with version): 
Retest round needed for: 
Still NOT TESTED after this round: real payment, real domain purchase,
WhatsApp/ads delivery, renewal/cancel after a real period, Hindi UI.
```

Decision log: one line per fix — problem → evidence → change → retest
result. A fix without a retest is "changed, unverified", not "solved".

---

## 10. Risks and honesty notes

- **Owner-as-facilitator bias:** the owner wants it to work and may
  hint, defend, or hear praise louder than confusion. Mitigation: fixed
  scripts above, silent observer if possible, verbatim quotes, verdict
  rules fixed in advance (section 7).
- **Politeness bias:** shopkeepers may praise to the owner's face.
  Mitigation: behaviour over opinion; closing questions ask about
  difficulty and money worries first, never "did you like it?".
- **Test-mode distortion:** because no real money moves, T4 cannot prove
  real checkout trust. Say so in the report; retest T4 when the real
  gateway is connected, before charging real customers.
- **English UI:** the product is English-only in Phase 1 while tasks are
  given in Hindi. If a participant stalls on an English word, record
  the exact word — that is a finding about the UI, not the participant.
- **Privacy:** test cards only, no personal passwords/OTPs, recording
  only with consent, test sites unpublished after. Participant names
  stay on paper sheets; reports use P1/P2/P3 + trade.
- **No fake results:** this file is a plan. Any future results document
  must cite date, version, n, and sheets. Until then the honest status
  of real-user testing is **NOT RUN**.
