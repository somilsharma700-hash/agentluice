# Louis Agent — Phase 1 Master Plan (approval ke liye)

Date: 18 Dec 2026. Status: **Owner approval pending. Coding iske baad hi shuru hogi.**
Source: Louis Agent PDF (PDF me naam "AgentLuice" likha hai, owner ne naam **Louis Agent** confirm kiya) + docs 01–08 (architecture, design, backend, market research, business/pricing, UX audit, tech audit, team/QA plan).

## 1. Phase 1 me kya banega (locked scope)
- Marketing website: 10 pages (home, 4 service pages, templates, pricing, how-it-works, contact) + legal pages (terms, privacy, refund draft)
- 4 plans monthly/yearly: Website, WhatsApp, Social Media, Ads
- AI website builder: template chuno → taiyaar jawab (fixed prompt chips) → website banao → sudhaaro → live karo; ~9 minute target, asli timer dikhega
- Template library: free + paid designs, paid bina khareede nahi khulega
- Client dashboard ("Mera Khata"): service Chalu hai / Chalu karo, domain jodna, bill, kaam ki progress
- Admin dashboard: poochtaachh (inquiries), orders, invoices, clients, delivery tasks, domain queue, price badalna
- Domain: free subdomain / domain khareedna (request + admin queue) / apna domain jodna (asli DNS checking)
- GEO/AI tile: sirf "interest batao", Phase 1 me bechna nahi

Phase 1 me NAHI: AI voice call, inventory/e-commerce OS, copilot, repeat orders. Ye baad ke phase.

## 2. Kiske liye hai
- Pehle Jaipur/Tier-2 ke ek-dukaan wale owner: salon/spa, clinic, cafe, boutique, coaching, gym
- Problem asli hai: sirf ~13% chhote business digital marketing karte hain, ~19% ke paas website hai (research doc 04)
- Jeet ka tareeka: saaf monthly price, GST ke saath total pehle se, domain/account client ke naam par, kaam ki progress dikhti hui, monthly cancel. Boost360 ki band-keemat aur lock-in wali galti nahi karni.

## 3. Prices (owner ko final karna hai — research ke baad ki salah)
| Plan | Salah wali price | Kya milega (tay seema) |
|---|---|---|
| Website | ₹999/mahina | AI builder, subdomain, 2 assisted edit/mahina |
| WhatsApp | ₹1,499/mahina + message kharcha alag | Setup + templates; message prepaid wallet se (marketing ~₹1.10, utility ~₹0.20) |
| Social Media | ₹4,999/mahina | 8 post/mahina (12 post chahiye to ₹6,999) |
| Ads | ₹5,999/mahina | 1 platform campaign management; ad ka paisa client seedha Meta/Google ko dega |
- Yearly: Website 10x, baaki 11x monthly. Setup fee ₹1,999–2,999, yearly par maaf.
- Owner ko hamesha GST ke saath wala total dikhega, pricing page wala price = checkout wala price.
- Paid templates: ₹1,999 / ₹2,999 / ₹4,999 ek baar, ek website ke liye.
- **Bundles (owner decision 18 Dec, alag plans ke upar):** Shuruaat (Website+WhatsApp) ₹1,999/mahina; Badhat (Website+WhatsApp+Social 8 post) ₹6,999/mahina; Poora (chaaron services) ₹11,999/mahina. Bundle yearly = monthly x 11, setup fee yearly par maaf, monthly par ₹1,999 ek baar. WhatsApp message kharcha aur ad spend bundle me bhi alag. Bundle ek order me khareeda jayega, har included service Active hogi.
- Chetaavni: Ads ₹3,999 aur Social ₹4,999/12-post ghate wale hain (doc 05). Upar wali salah usi ka fix hai.
- Ye prices abhi bhi assumption hain — dukaan-daar sach me dega ya nahi, ye pilot se verify hoga.

## 4. Design aur bhasha
- Pehchan: "Digital Bahi-Khata" — kagaz jaisa background, syahi, genda-peela, eent-laal, teal. Marketing pages par poori pehchan, dashboard/builder me shaant aur saaf (UX audit doc 06).
- Banned: purple gradient, glass design, stock photo, jhoothe review/logo/number, emoji icon.
- Bhasha: aasan Hinglish, har technical shabd ke saath roz ki misaal. "Prompt" shabd UI me nahi — "taiyaar jawab". Active/Upgrade ki jagah "Chalu hai / Chalu karo".
- Builder me sirf 6 zaroori jawab: dukaan ka naam, type, area, WhatsApp number, services (chips), website ki bhasha. Photo optional.

## 5. Technology (final)
- Next.js (latest stable) + TypeScript — frontend + backend ek system
- Tailwind v4 + apne components + thode Radix hisse; Lucide icons; Zod validation
- Prisma (exact pin) + PostgreSQL (Neon) — SQLite wala shortcut audit me reject hua, baad me badalna mehenga padta
- Apna surakshit login (bcrypt + session), admin khud register nahi hoga, har client sirf apna data dekhega
- Razorpay payment (2.36% kharcha), ResellerClub domain, sasta AI model + bina-AI fallback generator, Resend email, Cloudflare DNS, Vercel hosting
- Chalne ka kharcha andaz: 10 client par ₹1.8–3.2k/mahina, 100 par ₹3.6–11.7k, 1000 par ₹21.6–60k (team ki salary alag)
- Purana scaffold: folder/docs rahenge, config naye sire se banegi, naam louis-agent hoga

## 6. Team (8 roles, shuruaat me 5 zaroori)
1. Product Manager — scope, price, faisle (zaroori)
2. Designer — pehchan + templates (zaroori)
3. Frontend Developer — pages, dashboard, builder (zaroori)
4. Backend Developer — login, database, payment, bill, suraksha (zaroori)
5. QA Tester — banane wale se alag, rokne ka haq (zaroori)
6. DevOps — live karna, backup (part-time)
7. Content Writer — aasan Hinglish likhai (part-time)
8. Support/Ops — WhatsApp/Social/Ads ka asli kaam (part-time)

## 7. Banane ka kram (approval ke baad)
1. M0: Ye master plan approve (gate)
2. M1: Naam/design/template ki taiyaari
3. M2: Database + frontend-backend ka naksha freeze (gate)
4. M3: Backend — login, order, payment, bill, subscription
5. M4: Marketing website + pricing + inquiry
6. M5: Website builder + templates (sabse lamba hissa)
7. M6: Client dashboard + domain flow
8. M7: Admin dashboard + delivery tasks
9. M8: QA poori testing + suraksha checking (gate) → delivery

## 8. Sachchai wali seema (honest scope)
- "Aaj complete working" ka matlab: saare PDF flows chalte hue, lekin payment/domain/AI/WhatsApp **test mode** me saaf label ke saath.
- Asli live ke liye owner ko chahiye hoga: Razorpay KYC, domain company ka account + paisa, Meta/WhatsApp verification, GST details, Louis Agent ka apna domain.
- Insaanon ki team se ye kaam 26–55 person-days ka hai (docs 07/08). AI team parallel kaam karke aaj test-mode working version de sakti hai; production-hardening uske baad ka kaam hai.
- Refund/GST/kanooni baatein draft hain — CA/vakeel se final karna hoga.

## 9. Owner ke faisle (approval ke saath)
1. Naam pakka: Louis Agent (domain usi hisaab se lena hoga)
2. Prices upar wali salah se rakhen ya badlen? (khaas karke Ads ₹5,999 aur Social 8-post)
3. Plan khatm hone ke baad website 15 din grace me rahe — theek hai?
4. Pehle client kis type ke: salon/spa se shuru karen?
5. Test-mode working version aaj, asli live accounts ke baad — ye kram theek hai?
