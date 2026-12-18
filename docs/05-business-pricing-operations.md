# Louis Agent — Business, Pricing & Operations Audit (Phase 1)

**Role:** Business, Pricing & Operations Lead
**Date:** 18 Dec 2026
**Product name:** **Louis Agent** (the PDF spells it "AgentLuice" — owner has confirmed the name is Louis Agent; use Louis Agent everywhere client-facing, keep the PDF filename as-is)
**Scope:** Phase 1 only, per `AgentLuice_Strategy__1_.pdf.pdf` — 4 plans (Website, WhatsApp, Social Media, Ads) monthly/yearly, AI website builder from templates + fixed prompt suggestions (~9-minute target), free/paid templates, admin/team CRM, client dashboard (subdomain / buy domain / connect own domain, Active vs Upgrade).
**Inputs read:** the PDF + `01-architecture-loopholes-qa.md`, `02-frontend-design-system.md`, `03-backend-data-security.md`.
**Status:** Planning/audit only. No coding. Nothing here is legal or tax advice — items marked **[CA]** / **[Lawyer]** need a chartered accountant / lawyer before real money is taken.

---

## 0. Executive verdict

1. **The PDF sells four undefined services.** No prices, no deliverables, no limits. That is the single biggest business loophole: a client who pays ₹4,999 for "Social Media" will imagine reels, daily replies and shoots; the team will imagine 12 static posts. Every plan below is therefore rewritten as a **deliverable contract**: exact counts, exact exclusions, exact revision limits. If it is not written, it is not included — and the checkout page must say so.
2. **Assumed prices (from doc 01, owner to confirm):** Website ₹999, WhatsApp ₹1,499, Social ₹4,999, Ads ₹3,999 per month, ex-GST, yearly = 10× monthly.
3. **Which plans lose money at those prices?**
   - **Ads ₹3,999 — loses money or breaks even at best** once a real ads specialist + designer time is counted. Raise to **₹5,999** or cut scope hard (Section 3.4).
   - **Social ₹4,999 for 12 posts — thin but survivable only** with batch production, client-supplied photos, no reels, no shoot, no daily community management, 1 revision round. With reels/shoot/daily replies included, it loses money. Recommend **₹6,999** for the 12-post scope, or keep ₹4,999 as a launch price with **8 posts**.
   - **WhatsApp ₹1,499 — profitable only if** (a) Meta per-message charges are passed through via a prepaid wallet, never "included", and (b) no third-party BSP platform fee per client is absorbed. If either condition fails, it loses money fast: 1,000 marketing messages alone cost ~₹1,019 incl. GST.
   - **Website ₹999 — profitable only as self-serve software.** The moment the team hand-builds sites, does unlimited edits or gives unlimited AI generations, it becomes a loss-making agency service wearing a SaaS price.
4. **Yearly = 10× monthly is too generous for human-delivered plans.** It is a 16.7% discount on a cost base that is mostly salaries. Keep 10× for Website (software), use **11× for WhatsApp/Social/Ads**, or keep 10× only as a launch offer with a stated end date.
5. **No setup fee is a silent killer.** Onboarding (account setup, access, catalogue, first campaign, content calendar) costs 2–5 team-hours per service. Without a setup fee, a client who churns after month 1 is a guaranteed loss on every plan. Charge setup, waive it on yearly — that also pushes yearly sales honestly.
6. **GEO/AI tile: register-interest only, do not sell** (agrees with docs 01/02). It is undefined in the PDF; selling it is selling vapour.
7. **Account ownership is the trust weapon:** domain, WhatsApp number, ad account, social pages — all in the client's name, Louis Agent gets partner access only. This is the exact opposite of the Boost360 lock-in fault found in earlier research, and it should be printed on the pricing page.

---

## 1. Pricing rules that apply to all four plans

| Rule | Locked recommendation |
|---|---|
| Currency / tax display | Prices shown **ex-GST with "+ GST" label**; 18% GST as separate line at checkout and on invoice (doc 01). **Conflict to resolve:** doc 03 §8.2 recommends GST-inclusive pricing. Pick one before coding — recommendation: **ex-GST display** (B2B norm, matches agency market), total incl. GST shown big at checkout so there is no surprise. **[CA to confirm rate/SAC]** |
| Monthly vs yearly | Monthly = cancel anytime, access till period end. Yearly Website = 10× monthly; yearly WhatsApp/Social/Ads = **11× monthly** (see §3.5). Yearly is prepaid; no monthly instalments in Phase 1. |
| Setup fee | Website ₹0 (self-serve) / assisted setup ₹1,499 one-time. WhatsApp ₹1,999, Social ₹1,999, Ads ₹2,999 one-time. **Waived on yearly plans.** Setup fee is for work done at start; non-refundable once onboarding has begun (state at checkout). |
| Payment | Advance only. Service activates only on PAID order (doc 01/03). No credit, no "pehle kaam phir paisa" in Phase 1 — that is how small agencies die. |
| Renewal | Manual renewal in Phase 1 (no stored cards/auto-debit promise). Reminders 7/3/1 days before expiry. Early renewal stacks — no lost days (doc 03 §7). Renewal price = price locked at purchase for that subscription; price hikes apply to new orders only, or to renewals after 30 days' notice — owner decision (§9). |
| Cancel | Client can cancel anytime from dashboard; access/delivery continues till period end; no mid-period pro-rata refund except the refund policy below. Cancellation creates an admin task (exit checklist, §5.5). |
| Refund draft | 7-day refund on a plan **if no delivery has started** (no site published, no campaign sent, no posts delivered, no ad campaign live). Setup fee non-refundable once onboarding started. Paid templates: refund only if never used in a published site. Domain purchase: non-refundable once registered (registrar will not refund us). Yearly plans: refund only inside the same 7-day unused window; after that, cancel-at-period-end, no pro-rata. Refunds to original payment method, 7–10 working days, GST credit note issued **[CA]**. Owner must approve this draft before it goes on the refund-policy page — it is stricter than some competitors and that must be a conscious choice. |
| Pause | No pause in Phase 1 (pause = free storage + support load + accounting mess). Cancel and rejoin; data retained per §5.5. |
| Price-change protection | Existing yearly clients: price fixed for the paid year, full stop. Monthly clients: 30 days' notice before a hike applies to them. |
| Discounts | No ad-hoc discounting by team. Launch offers must have an end date and a code. Bundle discount max 10% and only on 3+ plans (§3.6). Never discount setup fee + yearly + bundle together. |
| Support (all plans) | Hindi/English support on WhatsApp + email, **Mon–Sat, 10am–7pm IST**, first response within **1 business day** (target 4 working hours). No 24×7 promise. No support on client holidays list published in dashboard. Emergency = site down / ad account blocked only, best-effort same day. |

**Copy rule (from doc 02, business-critical):** every exclusion that costs money — ad spend, Meta message charges, domain renewal, paid templates, shoot/reels — must appear on the pricing page, at checkout, and on the invoice note. A surprise charge is a refund + a 1-star review.

---

## 2. What each plan actually includes / excludes

### 2.1 Website — ₹999/month, ₹9,990/year (+ GST)

**Positioning:** self-serve software. The client builds; the team supports. Not a web-design agency service.

**Included:**
- AI website builder: pick template → fixed prompt suggestions → generate → refine → publish; ~9 minutes is a **target, not a guarantee** (doc 01).
- All **free templates**; paid templates extra (§6).
- **1 published website** per subscription; unlimited drafts.
- Free subdomain (`yourshop.louisagent.com` style; exact domain TBC by owner).
- Connect own domain (client-owned) or buy domain through us (extra, §2.5).
- **AI generation cap: 20 generations/month** included (1 generation = 1 full site generation or major section regeneration set — define precisely in product). Extra generation packs: ₹199 / 20 generations. *Uncapped AI at ₹999 is an open wallet.*
- Self-editing: text, photos, colours, sections, timings, services, WhatsApp/call buttons, map link — unlimited self-edits.
- **2 assisted minor edits/month** by team (text/photo swap, ≤15 min each). Extra assisted edit ₹299 each.
- Basic on-page SEO fields (title, description) auto-filled from answers. **No ranking promise, ever.**
- SSL on subdomain; SSL guidance for own domain.
- Support per §1.

**Excluded (state explicitly):**
- Custom design / custom code / pages outside template structure.
- E-commerce checkout, payment gateway on client site, inventory, booking engine (Phase 2 territory — do not promise).
- Content writing beyond AI-generated draft from client's answers; logo design; photo shoot; stock-photo licences beyond template-bundled images.
- Domain cost and renewal; paid templates; email hosting (Google Workspace etc. — client buys, team can guide).
- Migration of an existing website's content (offer as one-time ₹2,999 add-on if wanted).

**Assisted setup add-on ₹1,499 one-time:** team builds the first version with the client on one call (≤60 min), 1 revision round. This converts "I can't do it" churn into revenue.

### 2.2 WhatsApp — ₹1,499/month, ₹16,489/year at 11× (+ GST) + message wallet

**Positioning:** WhatsApp Business **setup + managed campaigns** service. Not a chat-agent product, not unlimited messaging.

**Included:**
- WhatsApp Business setup assistance: number onboarding guidance, business profile, catalogue up to **20 products/services**, greeting/away messages, quick replies (up to 10).
- **2 message templates** created + submitted for Meta approval per month (approval is Meta's decision, not guaranteed).
- **2 managed broadcast campaigns/month**: team prepares audience from client's opt-in list, template, scheduling, sends via client's WhatsApp Business account, delivery report.
- Opt-in list import + cleaning (client confirms consent, §7.3); list size cap **5,000 contacts** in Phase 1.
- Monthly report: sent/delivered/read/replies per campaign.
- Support per §1.

**Excluded / pass-through (the money-critical part):**
- **Meta per-message charges are NOT included.** Prepaid wallet, minimum recharge ₹500, deducted per delivered message at published rates: marketing **₹1.10/message**, utility/service **₹0.20/message** (Meta India list from 1 Oct 2026: marketing ₹0.8631, utility/service ₹0.115, before GST — wallet rates include GST + provider/handling margin; publish the rate card in dashboard and honour rate changes with 15 days' notice). Wallet balance never expires while plan is active; unused wallet refunded on exit minus GST already accounted **[CA]**.
- No 24×7 chat replies by team; no chatbot/AI agent (later phase). Client replies to customers themselves.
- Number itself: client provides/owns the number. We never own the client's WhatsApp number.
- Template rejection by Meta, number quality-rating drops or bans caused by client's list/content: team helps appeal, outcome not guaranteed, no refund for Meta-side blocks.
- Extra campaign ₹499 each; extra template ₹299 each.

**Hard rule:** if a third-party BSP (WhatsApp API provider) is used and charges a per-client platform fee, that fee is either passed through as a line item or the plan price rises — it is never silently absorbed (see §3.3).

### 2.3 Social Media — ₹4,999/month launch (8 posts) or ₹6,999/month (12 posts); yearly 11× (+ GST)

Two honest options; owner picks one (§9). Do not sell 12 posts + reels + everything at ₹4,999.

**Option A — Launch ₹4,999/month:** 8 static posts/month, Instagram + Facebook (same creative adapted), captions + hashtags, monthly content calendar, **1 revision round per monthly batch**, scheduling/posting by team, monthly report.
**Option B — Standard ₹6,999/month:** 12 static posts/month, rest same, + 4 stories/month (from post creatives).

**Included (both):**
- Content calendar shared by the 25th for next month; client approval window 48 hours (§5.3).
- Design from client's photos/logo/brand colours; festive/offer posts inside the monthly count.
- Captions in Hindi/English/Hinglish as client chooses.
- Posting via Meta Business Suite partner access (client owns pages).
- Monthly performance report (reach, profile visits, top posts) — no follower/sales guarantee.

**Excluded:**
- **Reels/video editing** (add-on: ₹999/reel from client-shot video; shoot not offered in Phase 1).
- Photo/video shoot at client location; models; influencer outreach.
- Daily community management / DM replies (add-on ₹2,999/month for business-hours replies, capped — or don't offer in Phase 1).
- Ad spend and ads management (that's the Ads plan).
- LinkedIn/Twitter/YouTube (add-on per platform ₹1,999/month).
- Extra post ₹499; extra revision round ₹999/batch; urgent same-day post ₹799 (best-effort).

### 2.4 Ads — recommended ₹5,999/month, yearly 11× (+ GST); ₹3,999 only with cut scope

**Included (at ₹5,999):**
- **1 platform** (Meta **or** Google) — second platform add-on ₹2,999/month.
- Campaign setup: account structure, audience, **up to 2 ad sets / 2 campaigns** live at a time.
- **4 ad creatives/month** (static; copy + design from client photos). Video creative add-on ₹1,499 each.
- Weekly optimisation check (budget, audience, pause losers); changes logged in dashboard task.
- Monthly report + 30-min review call.
- Pixel/conversion tracking setup guidance (client grants access).

**Excluded (print everywhere):**
- **Ad spend is client's money, paid by client directly to Meta/Google from client's own ad account.** Never collected by us, never included, no markup on spend in Phase 1. Minimum recommended spend ₹10,000–15,000/month — below that, tell the client honestly that results data will be too thin; selling management on ₹3,000 spend is a churn machine.
- Landing page building (Website plan), lead follow-up/calling (client's job), CRM.
- Guarantees of leads, sales, ROAS, or cost-per-lead. We guarantee process (setup, checks, reporting), not outcomes.
- Special-category ads (housing, employment, credit, political) — Meta rules restrict targeting; flag at onboarding, may decline.

**If owner insists on ₹3,999:** 1 platform, 1 campaign, 2 creatives/month, fortnightly check, report only (no call), setup fee ₹2,999 mandatory, minimum 3-month commitment. Even then margin is thin (§3.4).

### 2.5 Domain (add-on, not a plan)

- Subdomain free with Website plan.
- Buy domain: registrar cost + margin, shown before payment with **renewal price disclosed upfront** (bait first-year pricing is a trust fault). Indicative .com ₹899–1,199/year at current registrar rates — final price from registrar at checkout, re-confirmed before capture (doc 01/03).
- **Domain registered in client's name** with client as registrant; we are technical contact only. Transfer-out allowed anytime after registrar lock period; exit help free.
- Connect own domain: free, DNS instructions for manual/Namecheap/Cloudflare + team help on one call.
- Domain renewal reminders 30/7 days (doc 03: losing a client's domain is the worst failure mode). Auto-renew only with client's prepaid wallet/consent.

---

## 3. Unit economics — cost to serve and margin

### 3.1 Cost assumptions (state them, then argue with them)

| Cost line | Assumption |
|---|---|
| Junior designer / content exec, fully loaded | ₹30,000/month ≈ **₹190/hour** (160 hrs) |
| Account / ops exec, fully loaded | ₹32,000/month ≈ **₹200/hour** |
| Ads specialist, fully loaded | ₹50,000/month ≈ **₹310/hour** |
| Blended ops rate used below | **₹200/hour**; specialist **₹300/hour** |
| Owner time | Counted at ops rate in sensitivity — owner time is not free; a plan that only works if the owner works unpaid is a job, not a business |
| Payment gateway | **2% + GST on fee = 2.36%** of amount collected (Razorpay standard domestic rate, Dec 2026). New-merchant 0% offers exist but are temporary — never price on a promo |
| Hosting/infra per Website client | ₹50–150/month at 20–100 clients on shared infra (VPS + DB + storage + backups); falls with scale |
| AI generation | ₹5–20 per full generation depending on provider/model/tokens — cap is what makes this predictable |
| WhatsApp messages | Meta India: marketing ₹0.8631, utility/service ₹0.115 per delivered message + 18% GST (rate card eff. 1 Oct 2026) |
| Tools allocation | ₹100–300/client/month (design tools, scheduling, email, monitoring) |
| GST | Collected from client, not revenue. All margins below are on ex-GST price |
| Not included below | Sales/CAC, rent, owner salary, software development cost, bad debt. Gross margin must cover all of these — target **≥40% gross margin** on human services, ≥70% on Website at scale |

### 3.2 Website ₹999 — margin table (per client/month)

| Line | Self-serve client | Assisted/heavy client |
|---|---:|---:|
| Revenue (ex-GST) | 999 | 999 |
| Hosting/infra share | −100 | −100 |
| AI generations (10 avg / 40 uncapped) | −100 | −600 |
| Support + assisted edits (0.25 hr / 2 hrs) | −50 | −400 |
| Onboarding amortised (0.5 hr / 3 hrs over 6 months) | −17 | −100 |
| Payment fee 2.36% of ₹1,179 collected | −28 | −28 |
| Tools allocation | −30 | −30 |
| **Gross profit** | **≈ ₹674 (67%)** | **≈ −₹259 (loss)** |

**Verdict:** ₹999 works **only** with generation cap, assisted-edit cap, and assisted setup sold separately. Yearly at ₹9,990 (₹833/month effective) still works self-serve (~₹500 gross) and buys retention. Optional price rise to **₹1,299/month** once templates/builder quality is proven — test after first 20 clients, not before.

### 3.3 WhatsApp ₹1,499 — margin table (per client/month)

| Line | Messages pass-through, direct Meta API | Messages "included" (1,000 marketing) | BSP fee absorbed (₹1,500/mo) |
|---|---:|---:|---:|
| Revenue (ex-GST) | 1,499 | 1,499 | 1,499 |
| Team time: 2 campaigns + report + support ≈ 3 hrs | −600 | −600 | −600 |
| Onboarding amortised (2 hrs / 6 mo) | −67 | −67 | −67 |
| Meta message cost | 0 (wallet) | −1,019 | 0 (wallet) |
| BSP platform fee | 0 | 0 | −1,500 |
| Payment fee | −42 | −42 | −42 |
| Tools | −50 | −50 | −50 |
| **Gross profit** | **≈ ₹740 (49%)** | **≈ −₹279 (loss)** | **≈ −₹760 (loss)** |

**Verdict:** ₹1,499 is fine **only** under the wallet pass-through + no absorbed BSP fee model. Wallet margin (₹1.10 vs ₹1.019 cost per marketing message) adds ~8% on message volume — small, honest, disclosed. If a BSP is needed for speed, either pass its fee through or raise plan to **₹2,499**. Setup fee ₹1,999 covers onboarding so month-1 churn is not a loss.

### 3.4 Social ₹4,999 / Ads ₹3,999 — margin tables (per client/month)

**Social, 12 posts, ₹4,999:**

| Line | Efficient batch production | Typical with revisions |
|---|---:|---:|
| Revenue | 4,999 | 4,999 |
| Designer: 12 posts × 0.6 hr / × 0.9 hr @ ₹190 | −1,368 | −2,052 |
| Captions + calendar 2.5 hrs @ ₹200 | −500 | −500 |
| Approval chasing, posting, report 2 hrs | −400 | −600 |
| Tools | −150 | −150 |
| Payment fee | −139 | −139 |
| Onboarding amortised | −67 | −67 |
| **Gross profit** | **≈ ₹2,375 (48%)** | **≈ ₹1,491 (30%)** |

Add 4 reels (1.5 hrs each edit) = −₹1,140 → margin collapses to ~7–25%. Add daily community management (0.5 hr/day × 26 = 13 hrs) = −₹2,600 → **loss**. Market check: Jaipur sellers publicly list 12 posts at ₹4,999–5,999/month (often with reels bundled as bait) — matching them scope-for-scope is a race to the bottom; compete on approval discipline, Hindi captions, report quality and ownership, not on giving away reels.
**Verdict:** ₹4,999 survivable only as Option A (8 posts, no reels, no daily replies). 12-post scope should be **₹6,999** (gross ~₹3,500 efficient / ~₹2,500 typical, 36–50%).

**Ads, ₹3,999:**

| Line | Cut scope (1 campaign, 2 creatives) | Full scope (2 campaigns, 4 creatives, weekly) |
|---|---:|---:|
| Revenue | 3,999 | 3,999 |
| Ads specialist 4 hrs / 8 hrs @ ₹300 | −1,200 | −2,400 |
| Designer creatives 1.5 hrs / 3 hrs @ ₹190 | −285 | −570 |
| Reporting + client calls 1 hr / 2 hrs | −200 | −400 |
| Tools | −100 | −100 |
| Payment fee | −111 | −111 |
| Onboarding amortised (setup fee covers if charged) | 0 | 0 |
| **Gross profit** | **≈ ₹2,103 (53%)** | **≈ ₹418 (10%)** |

**Verdict:** ₹3,999 full-scope Ads is a **loss after overheads** (10% gross cannot pay rent, sales or the owner). Either **₹5,999 full scope** (gross ≈ ₹2,400, 40%) or ₹3,999 cut scope with mandatory setup fee + 3-month minimum. Alternative model for bigger spenders: 15% of ad spend, minimum ₹5,999 — offer only above ₹40,000/month spend, Phase 1 keep flat fee simple.

### 3.5 Yearly pricing correction

Yearly = 10× monthly means the client pays for 10, we deliver 12. On Website (software) fine. On human plans it cuts Social Option B effective revenue to ₹5,833/month and Ads ₹5,999-plan to ₹4,999/month — back into thin-margin territory, with salary inflation risk locked in for a year.
**Recommendation:** Website yearly 10× (₹9,990); WhatsApp ₹16,489 (11×), Social ₹54,989 / ₹76,989 (11× of 4,999/6,999), Ads ₹65,989 (11× of 5,999). Waive setup fee on yearly — that is the yearly incentive, stated clearly. If owner wants 10× everywhere for marketing simplicity, it must be a **launch offer with end date**, and human-plan scope caps become non-negotiable.

### 3.6 Bundles and CAC reality

- Bundle (Website + WhatsApp + Social + Ads at recommended prices): ₹999 + 1,499 + 6,999 + 5,999 = **₹15,496/month**. A 10% bundle discount = ₹13,946 — still healthy **only if** each plan's caps hold. Never bundle-discount below the sum of cut-scope floors.
- CAC: one sales conversation + demo + follow-ups ≈ 2–4 owner-hours. At ₹200/hr that is ₹400–800 before any ad spend on own marketing. A ₹999-only client needs ~2 months to repay CAC from gross profit; a Social/Ads client repays in month 1 if setup fee is charged. **Implication:** Website plan is the entry/retention product; money is made on WhatsApp/Social/Ads attach. Dashboard Upgrade tiles (§6.3) are therefore a revenue feature, not decoration.
- Churn math: at 5%/month churn, average life = 20 months; at 10%, 10 months. Yearly plans + setup-fee waiver are churn tools, not generosity.

### 3.7 Corrected price card (recommendation to owner)

| Plan | Monthly | Yearly | Setup | Notes |
|---|---:|---:|---:|---|
| Website | ₹999 | ₹9,990 (10×) | ₹0 self-serve / ₹1,499 assisted | Generation + edit caps |
| WhatsApp | ₹1,499 | ₹16,489 (11×) | ₹1,999, waived yearly | + prepaid message wallet |
| Social | ₹4,999 (8 posts) **or** ₹6,999 (12 posts + 4 stories) | 11× | ₹1,999, waived yearly | Reels/shoot/replies excluded |
| Ads | **₹5,999** (₹3,999 cut-scope only) | ₹65,989 (11×) | ₹2,999, waived yearly | Ad spend client's, min ₹10k recommended |
| Paid templates | ₹1,999 / ₹2,999 / ₹4,999 one-time | — | — | §6 |
| Domain .com | registrar + margin, renewal disclosed | — | — | Client-owned |

All prices ex-GST. Owner may override any number — but overriding downward without cutting scope is choosing to lose money; the table above shows by how much.

---

## 4. Service delivery operations

### 4.1 Who does the work (Phase 1 minimum team)

| Role | Owns | Capacity guardrail |
|---|---|---|
| Owner / Account lead | Sales, onboarding calls, approvals escalation, monthly review calls, pricing decisions | Max ~25 active service clients before hiring account exec |
| Designer / content exec | Social posts, ad creatives, template previews, assisted website edits | 12-post client ≈ 10–12 hrs/month → max ~10 Social clients per designer with batching |
| Ops / WhatsApp exec (can be same person initially) | WhatsApp setup, templates, campaigns, lists, reports | 2 campaigns/client ≈ 3 hrs/month → max ~30 WhatsApp clients |
| Ads specialist (freelancer/part-time acceptable Phase 1) | Campaign setup, weekly optimisation, reporting | Full-scope client ≈ 8 hrs/month → max ~15 Ads clients |
| Developer (owner + AI-assisted initially) | Builder, dashboard, bug fixes | Support tickets capped by plan caps; feature requests go to Phase 2 list, not same-week promises |

**Freelancer rule:** written agreement, IP assignment for creatives/templates, confidentiality, no direct client contact outside assigned channels, payment per deliverable with revision cap mirrored from client plan. **[Lawyer for template agreement]**

### 4.2 Task workflow (every paid service = visible tasks)

Payment PAID → delivery tasks auto-created (doc 01 J6) → assigned owner + due date → status TODO → IN_PROGRESS → WAITING_ON_CLIENT → DONE, with client-visible note. Client dashboard shows progress; admin sees ageing. No work happens on WhatsApp-chat memory alone — if it is not a task, it does not exist.

Standard task chains:
- **Website assisted setup:** onboarding call → collect content/photos → build draft → client review (1 round) → publish → domain connect → handover note.
- **WhatsApp:** number/profile setup → catalogue → template drafting → Meta approval wait → opt-in list import + consent confirmation → campaign 1 → report.
- **Social (monthly cycle):** calendar by 25th → batch design → client approval (48 hrs) → schedule → post → month-end report by 5th.
- **Ads:** access grant → tracking check → campaign build → creative approval → launch → weekly optimisation log → monthly report + call.

### 4.3 SLA table (publish in dashboard; under-promise, over-deliver)

| Item | SLA |
|---|---|
| Inquiry first response | 1 business day |
| Onboarding kickoff after payment + access received | 2 business days |
| WhatsApp template draft | 2 business days (Meta approval time excluded, typically hours–days) |
| Campaign send after client approval + wallet balance | 1 business day |
| Social monthly batch for approval | By 25th of previous month |
| Post scheduling after approval | 1 business day |
| Ad campaign live after access + creative approval + client-funded ad account | 3 business days |
| Monthly reports (Social/Ads/WhatsApp) | By 5th of next month |
| Support first response | 1 business day (target 4 working hours), Mon–Sat 10–7 IST |
| Website publish (self-serve) | Client-controlled; assisted setup draft in 3 business days after content received |

**SLA clock rules:** clock pauses while WAITING_ON_CLIENT (access, photos, approval, wallet recharge, ad-account funding). State this in terms — otherwise every client delay becomes our SLA breach.

### 4.4 Client approvals

- Nothing public goes live without client approval: posts, ad creatives, WhatsApp campaign copy/audience, website publish (assisted).
- Approval channel: dashboard task approve button preferred; WhatsApp "OK" accepted but logged into task by team same day.
- 48-hour approval window for social batch; reminder at 24 hrs. **No deemed approval for ads spend or WhatsApp broadcasts** (money/compliance). For social posts, if client is silent after 2 reminders, posts shift — count does not carry over beyond month-end unless delay was ours. State carry-over rule: unused posts/campaigns/creatives **do not roll over** (they are monthly capacity, not a bank balance), except when Louis Agent missed the SLA.
- Revision counting: 1 round = one consolidated feedback list per batch/creative set. Drip-feed feedback = extra rounds = add-on pricing. Teach this kindly at onboarding.

### 4.5 Account ownership & access (non-negotiable)

| Asset | Owner | Louis Agent access |
|---|---|---|
| Domain | Client (registrant) | Technical contact / DNS help |
| Website content + data | Client | Platform hosting while plan active; export on exit (§5.5) |
| WhatsApp number + Business account | Client | Partner/agent access via Meta |
| Facebook Page / Instagram | Client | Partner access via Meta Business Suite |
| Ad account (Meta/Google) | Client, client payment method | Partner access; we never hold client ad money |
| Google Business Profile (if touched) | Client primary owner | Manager access only |
| Templates purchased | Client licence (§6) | — |
| Louis Agent platform, builder, free-template IP | Louis Agent | — |

**Never ask for client passwords.** Access only via official partner invites + 2FA on team accounts. Password-sharing is a security incident and a Meta-policy risk. Print the ownership table on the pricing page — it is a selling point against lock-in competitors.

### 4.6 Onboarding checklist (per service, task-generated)

**Common:** business legal name, GSTIN (if any), billing address/state, contact person + WhatsApp, logo/photos, brand colours, services + prices, timings, address/map link, consent confirmations (§7), terms acceptance recorded.
**Website:** template choice, fixed-prompt answers, domain choice (subdomain/buy/connect), publish approval.
**WhatsApp:** number ownership confirmation, Meta Business verification status, catalogue items, opt-in list + consent source declaration, wallet first recharge, template topics.
**Social:** page/profile partner access, photo bank (min 20 usable photos or accept stock/template imagery), content pillars, competitor/reference pages, approval contact.
**Ads:** ad account partner access, payment method added by client, monthly spend budget confirmation, landing page/WhatsApp destination, offer details, special-category check, tracking access.

Onboarding is complete only when access + assets + approvals contact are in. Delivery SLA starts then, not at payment — say so at checkout ("setup starts after access milne par").

### 4.7 Exit / offboarding

- Cancel → access till period end → exit checklist task: remove partner access (or client removes us), domain transfer help, website content export (text/photos/services in a zip/CSV), final invoice/wallet settlement, data retention: site/data retained **90 days** after expiry then deleted (doc 01), invoices retained per tax law **[CA]**.
- Expired Website: published site stays up **15-day grace** with renewal banner, then unpublished (doc 01; doc 03 says 3 days — **resolve conflict before coding; recommendation 15 days** because domain/site loss is the top churn-complaint in this market).
- No exit fee. No holding domain/data hostage for dues — pursue dues separately. Trust is the brand.

---

## 5. Legal & compliance flags

*Not legal/tax advice. Each item needs owner + CA/lawyer confirmation before first real customer.*

### 5.1 GST & invoicing **[CA]**
- Decide entity (proprietorship/LLP/Pvt Ltd) + GST registration timing (threshold, inter-state supply of services, voluntary registration for B2B credibility/input credit).
- SAC codes per service (website/hosting vs advertising vs social media management may differ), place-of-supply rules, CGST/SGST vs IGST by buyer state (doc 03 §8).
- Invoice format: sequential numbering per FY, seller/buyer GSTIN, address, state code, taxable value, tax split, amount in words; credit notes for refunds; e-invoicing applicability threshold.
- Until seller GSTIN is configured, invoices marked PROFORMA/TEST (doc 03) — never issue a fake tax invoice.
- Wallet (WhatsApp messages): advance receipt, GST on recharge vs on consumption, refund of unused balance — CA to design.
- TDS: some business clients may deduct TDS on service payments; invoice/contract should address it.
- Payment gateway KYC, settlement account in entity name, refund/chargeback handling.

### 5.2 Privacy & data (DPDP Act) **[Lawyer]**
- Privacy policy + terms + refund policy + grievance officer/contact (IT Act intermediary-style grievance handling as applicable).
- Client customer data (WhatsApp lists, leads) = client is data fiduciary, Louis Agent is processor — contract clause, purpose limitation, deletion on exit, breach notification path.
- Consent records for marketing messages; data minimisation in builder answers; photo/logo IP warranty from client.
- Cookie/analytics consent on marketing site and generated client sites.

### 5.3 WhatsApp rules
- Opt-in required for marketing templates; client declares consent source at list import; no purchased/scraped lists — reject and document.
- Template category honesty (marketing vs utility — mis-categorising to save money risks number ban).
- 24-hour service window, quality rating monitoring, block/report rate watch; stop campaigns to bad lists.
- Meta Commerce/WhatsApp Business policies: prohibited goods/services screening at onboarding.

### 5.4 Ads & social policy
- Meta/Google ad policies: before/after claims (salon/clinic), personal attributes, special ad categories, landing-page claims matching ad claims.
- No fake reviews, no incentivised reviews, no follower buying — refuse in writing if client asks.
- Copyright: client photos/music/fonts warranty; template-bundled assets licence scope; freelancer IP assignment.
- Consumer protection: no guaranteed results claims in ads for Louis Agent itself; pricing ads must match checkout reality (GST, setup, pass-throughs).

### 5.5 Contracts needed before launch **[Lawyer]**
Terms of service, privacy policy, refund/cancellation policy, service-specific inclusions page (Section 2 as annexure), template licence, freelancer agreement, client data-processing clause, grievance/contact page. Drafts can be built into the site marked DRAFT until lawyer-approved (doc 01).

---

## 6. Template store, GEO tile, upsell path

### 6.1 Template economics

| Item | Recommendation |
|---|---|
| Free templates | 4–6 strong ones (salon, café/restaurant, clinic, boutique/retail, coaching, services). Free = acquisition + builder proof. Every free template must look genuinely good — a bad free tier kills the 9-minute promise |
| Paid templates | ₹1,999 / ₹2,999 / ₹4,999 one-time by design depth (doc 01). Cost to produce one premium template properly: 30–60 design/dev hours ≈ ₹6,000–15,000 internal cost → break-even at ~3–8 sales. Do not commission 20 paid templates before demand exists; launch 3–4 paid, add by category demand |
| Licence | 1 website, non-transferable, use while Website plan active or site hosted with us; design IP stays with Louis Agent; client content is client's. Updates/bug-fixes to template included 12 months. State before purchase (doc 01) |
| Refund | Before use in published site: 7 days. After publish: no refund (digital good consumed); refund revokes licence + flags site (doc 03) |
| Attach math | If 20% of Website clients buy a ₹2,999 template, that is +₹600 average revenue per Website client at near-zero marginal cost — templates are margin, protect quality |
| Cannibalisation guard | Paid templates must be visibly better (sections, animations, category-specific flows), not free templates with a price tag |

### 6.2 GEO/AI tile decision

**Register-interest only in Phase 1** (docs 01/02 agree). Dashboard tile: "GEO / AI Search — jald aa raha hai", button creates a lead, no payment, no price, no date promise. Reason: GEO (getting cited by AI search) has no defined deliverable, no measurable SLA and no team skill yet; selling it now creates refund risk. Phase 2 gate: define deliverable (e.g., GBP + structured data + FAQ/content pack + monthly AI-visibility report), pilot free on 3 clients, then price.

### 6.3 Upsell path Active → Upgrade (revenue design)

Dashboard sidebar is the shop (PDF Step 3): purchased = **ACTIVE** stamp, not purchased = visible **UPGRADE** with price + one-line outcome.
- Website active → upsell WhatsApp ("website se aaye customer ko WhatsApp par jawab/offer bhejo"), paid template at publish moment, domain at publish moment.
- WhatsApp active → upsell Social (content for broadcasts) and Ads (click-to-WhatsApp campaigns).
- Social active → upsell Ads (boost best posts; creative already exists, marginal cost low).
- Ads active → upsell Website/landing improvement when click-to-site conversion is weak — show data, not pressure.
- Renewal moment → yearly upgrade offer (setup already paid, discount = 11× vs 12×, honest math shown).
- Rules: max one upsell banner at a time, dismissible, never block the paid service behind an upsell, prices identical to pricing page (no dashboard-only dark patterns).

---

## 7. Risks & mitigations (business view)

| Risk | Impact | Mitigation |
|---|---|---|
| Scope creep ("bhaiya ek reel bhi bana do") | Margin death, team burnout | Deliverable contract §2, add-on price list, revision counting, task system |
| Client delays (photos/approval/access) | SLA breach blame, capacity block | WAITING_ON_CLIENT clock pause, no rollover rule, onboarding checklist gate |
| Meta account/number bans | Client blames us, refunds | Opt-in discipline, category honesty, ownership model, policy screening |
| Ad results disappointment | Churn, disputes | No outcome guarantees, min spend guidance, weekly logs, monthly call |
| Price war with ₹4,999-with-reels sellers | Race to bottom | Compete on ownership, Hindi support, approval/report discipline; walk away from loss deals |
| Owner does everything | Capacity ceiling, quality drop | Capacity guardrails §4.1, hire trigger = 25 service clients or SLA misses 2 weeks running |
| Yearly prepaid + service failure | Refund liability | Yearly only after delivery system proven on monthly; keep refund reserve |
| AI generation cost spike | Website margin loss | Generation cap + packs, provider cost monitoring, deterministic fallback (doc 03) |
| Domain expiry loss | Reputation killer | 30/7-day reminders, admin expiring-domains view, client-owned registrant |
| GST/tax mistakes | Penalties | CA before first invoice; PROFORMA mode until configured |

---

## 8. Owner decisions needed before coding (ranked by impact)

1. **Final prices + scope option per plan** — especially Social 8-post ₹4,999 vs 12-post ₹6,999, and Ads ₹5,999 vs cut-scope ₹3,999. *Blocks: seed data, pricing page, checkout, margins.*
2. **Yearly multiplier:** 10× everywhere vs 11× human plans + setup waiver. *Blocks: pricing/checkout logic.*
3. **Setup fees:** charge/waive-on-yearly as recommended, or free setup (accept month-1 churn losses)? *Blocks: checkout, onboarding SLA copy.*
4. **WhatsApp model:** direct Meta Cloud API vs BSP reseller; wallet rates ₹1.10/₹0.20 approval; who holds Meta Business verification. *Blocks: WhatsApp delivery design, margin.*
5. **GST display:** ex-GST "+ GST" (recommended) vs GST-inclusive; entity + GSTIN readiness. **[CA]** *Blocks: invoice/checkout math (doc 01 vs doc 03 conflict).*
6. **Refund/cancel policy draft approval** (§1) incl. yearly no-pro-rata stance. **[Lawyer]** *Blocks: legal pages, checkout copy.*
7. **Support promise:** Mon–Sat 10–7, 1-business-day response — can the team actually staff it? *Blocks: SLA copy everywhere.*
8. **Team reality:** who is designer, who runs WhatsApp, who runs Ads (employee/freelancer/owner) and their real loaded cost vs §3.1 assumptions. *Blocks: capacity + margin truth.*
9. **Domain registrar + margin + renewal pricing**, and final brand domain for subdomains (Louis Agent name → domain choice). *Blocks: domain flow, subdomain format.*
10. **Template launch set:** how many free (4–6) and paid (3–4), categories, price tiers. *Blocks: builder content production — the longest lead-time item.*
11. **AI provider + generation cap** (20/month + ₹199 packs) and per-generation budget ceiling. *Blocks: builder cost control.*
12. **Grace period conflict:** 15 days (doc 01) vs 3 days (doc 03) — recommendation 15. *Blocks: expiry logic.*
13. **GEO tile:** confirm register-interest only. *Blocks: dashboard scope.*
14. **Legal entity, support email/WhatsApp number, business address** for footer/invoices. *Blocks: legal pages, invoice seller block.*
15. **Launch offer:** any launch discount, its end date and code — or none. *Blocks: pricing copy honesty.*

---

## 9. Sources & assumption honesty

- Plan prices ₹999/₹1,499/₹4,999/₹3,999 and template/domain seed prices are **assumptions from doc 01** — the PDF contains no prices. Corrected prices in §3.7 are recommendations with reasoning, not market facts.
- WhatsApp Meta India per-message list rates (marketing ₹0.8631, utility/service ₹0.115, +18% GST, eff. 1 Oct 2026; 1,000 free service replies/number/month): Meta rate card as reported Dec 2026 — https://wapi.to/blog/whatsapp-business-api-pricing/ and https://www.reachlee.co/guides/whatsapp-pricing/ (re-check Meta pricing page before quoting clients; rates can change quarterly).
- Razorpay standard domestic fee 2% + GST on fee (effective 2.36%): https://razorpay.com/blog/razorpay-payment-gateway-pricing-explained/ (Dec 2026; temporary new-merchant offers not priced in).
- Jaipur social-media market anchors (12 posts listed at ₹4,999–5,999/month by local sellers; tier-2 starter retainers commonly quoted higher): https://indiabizstation.com/rajasthan/jaipur/social-media-marketing , https://7startup.in/freelance-digital-marketer-in-jaipur , https://mydigitalsevak.in/free-tools/social-media-pricing-calculator/ — seller list prices, not verified delivery quality.
- Team loaded-cost rates, hours per deliverable, hosting/AI/tool allocations are **planning assumptions** (§3.1) for owner to replace with real numbers; margins move directly with them.
- Legal/tax items are flags for CA/lawyer, not advice.
