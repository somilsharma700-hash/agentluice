# 108 — Pilot Readiness Business Risk Audit (2026-12-20)

भूमिका: Devil's Advocate + Guardian. आधार: `src/lib/catalog.ts` के
असली deliverables/prices, live health (version `14311bd`, test
payments ON, email/AI provider नहीं, demo seed मौजूद, 14 parked jobs),
docs 104–107 (user-eye 7.5, code 7.5, overall 7/10, 8 gate FAIL)।
समय/लागत के आँकड़े नीचे **अनुमान** हैं — असली pilot में time-log से
ही सच पता चलेगा, ये मापे हुए नहीं हैं।

## एक लाइन का सच

**सभी 5 services के साथ public pilot: NO-GO. जान-पहचान के 5–10
clients के साथ Website + WhatsApp का सीमित pilot: GO, शर्तों के साथ।**
कारण product नहीं, delivery economics है: Social/Ads/GEO में इंसानी
मेहनत हर महीने लगेगी, और अभी delivery करने वाला असल में एक ही
इंसान है (Owner), कोई measured delivery time नहीं, कोई renewal
proof नहीं, support SLA काग़ज़ पर है टीम में नहीं।

## Service-wise gap

### 1. Website ₹999/माह — pilot-ready, सबसे मज़बूत
- Deliverable साफ़ है: 1 site, included templates, 4 edits/माह,
  hosting+SSL, domain fee/premium/store excluded — लिखा हुआ है।
- Risk: "4 edits by our team" — अगर हर edit 30 min खाए तो 2 घंटे =
  ₹500/घंटा gross, support अलग। Self-serve रहे तो ठीक, done-for-you
  बन गया तो ₹999 घाटा है। Pilot में edit की परिभाषा लिखो: text/photo
  बदलना = edit; नया section/page = add-on।
- Renewal risk: site बनने के बाद client पूछेगा "हर महीने ₹999 क्यों?"
  जवाब hosting+edits+support है — pilot में month-2 renewal ही असली test है।
- Domain client के नाम पर — सही फैसला, lock-in का आरोप नहीं लगेगा।

### 2. WhatsApp ₹1,499/माह — pilot-ready, पर monthly value पतली
- Setup (profile, 20 catalogue, 10 quick replies) ज़्यादातर एक बार का
  काम है; हर महीने का deliverable सिर्फ़ "enquiry summary" है।
  Month-2 में client को value दिखानी होगी वरना cancel।
- Message/BSP charges "at cost अलग" लिखा है — सही, पर pilot से पहले
  एक असली bill का उदाहरण तैयार रखो, वरना पहला extra bill = भरोसा टूटा।
- Number/client access पर निर्भर: client details देर से दे तो
  "2 business days" का वादा तुम्हारी गलती गिना जाएगा। वादा
  "details मिलने के बाद" लिखा है — अच्छी बात, onboarding में दोहराओ।

### 3. Social ₹4,999/माह — pilot में सबसे बड़ा घाटा-risk
- 12 posts + 4 reels: अनुमान 45–75 min प्रति piece (design, caption,
  approval, revision) = **12–20 घंटे/माह/client**, यानी ₹250–416/घंटा
  gross — revision और support से पहले। 5 client = 60–100 घंटे सिर्फ़
  Social, बाकी सब काम अलग।
- Client photos/clips न दे तो delivery रुकेगी, दोष तुम्हारा लगेगा।
  Pilot शर्त: महीने की शुरुआत में content supply, नहीं तो posts कम —
  पहले से लिखित।
- Approval bottleneck: "approve से पहले publish नहीं" सही है, पर
  client 3 दिन reply न करे तो calendar फटेगा। 48-घंटे auto-approve
  या "approval delay = delivery delay" नियम चाहिए।
- Yearly 10× पर यही मेहनत 2 महीने मुफ़्त — labour पर yearly discount
  सबसे ख़तरनाक है। Social/Ads पर yearly pilot में मत बेचो।

### 4. Ads ₹5,999/माह — बेचना आसान, नतीजा सबसे अनिश्चित
- 1 campaign + 4 creatives + weekly check: अनुमान 6–10 घंटे =
  ₹600–1,000/घंटा, economics ठीक। असली risk नतीजा है: छोटे local
  budget पर enquiries न आएँ तो client plan को दोष देगा, budget को नहीं।
- Ad spend अलग और client budget तय करता है — लिखा है, सही। Pilot में
  minimum सुझाया budget और "enquiry guarantee नहीं" पहले दिन लिखित लो।
- Account access (Meta/Google) client के नाम पर रखो; password माँगना
  कभी नहीं — access invite से। Policy reject/ad account ban का
  जवाब पहले से तैयार रखो।

### 5. GEO ₹1,499/माह — सबसे कमज़ोर renewal कहानी
- Audit + corrections एक बार का काम; monthly "check" client को
  दिखेगा नहीं। "No ranking promised" ईमानदार है, पर फिर client
  हर महीने क्यों दे — इसका जवाब अभी product में नहीं है।
- सुझाव: pilot में GEO अलग plan की जगह Website के साथ one-time
  setup या bundle रखो; monthly तभी जब monthly report में दिखने
  वाला बदलाव हो (कौन-सी listing सुधरी, कितनी queries में दिखे)।

## Pricing के कुल risk
- Yearly = 10× हर plan पर: Website (software-जैसा) पर ठीक,
  Social/Ads (मेहनत) पर 17% छूट सीधे margin खाती है।
- Setup fee कोई नहीं: onboarding का सबसे भारी काम (details, photos,
  access, पहला setup) मुफ़्त है। Pilot में छोटी setup fee या
  "पहला महीना setup समेत" साफ़ लिखो, वरना churn month-1 में ही
  पूरा घाटा।
- GST/tax, refund, cancellation की असली शर्तें launch से पहले
  CA/lawyer से — ये owner-deferred है, pilot के पैसे से पहले ज़रूरी।
- Test payments ON और demo data मौजूद: pilot client को demo
  ₹39,480 कभी असली revenue जैसा न दिखे — अब analytics में अलग
  labelled है (doc 106/107), यही नियम हर screen/report में रखो।

## Support और scaling
- अभी support = Owner अकेला। 10 client × हर हफ़्ते 2 ticket भी हुए
  तो delivery रुक जाएगी। Pilot cap लिखो: एक साथ अधिकतम 10 client,
  उसके बाद waitlist — cap ही quality बचाएगा।
- Support target (first reply 24h / resolve 72h) internal है;
  client को वादा तभी करो जब निभा सको। Weekend/रात का जवाब
  pilot में स्पष्ट लिखो।
- Email provider नहीं जुड़ा: password reset ticket से जाता है,
  14 jobs parked हैं। Pilot client का पहला reset ही अनुभव बिगाड़
  सकता है — pilot से पहले email जोड़ना सबसे सस्ता भरोसा है।
  (ये owner-deferred launch item है; pilot फैसला owner का।)
- हर delivery का time-log pilot की शर्त रखो: कौन-सी service कितने
  घंटे खाती है, यही आँकड़ा price तय करेगा, अंदाज़ा नहीं।
- Kill rules पहले लिखो: जैसे Social में 2 महीने लगातार
  15 घंटे/client से ऊपर, या month-2 renewal 50% से नीचे, तो
  plan बंद/price बदलाव — भावना से नहीं, आँकड़े से।

## Devil's Advocate
"Product तैयार है" और "business तैयार है" अलग बातें हैं। Screens
7.5/10 हैं, पर एक भी असली client ने पैसा देकर renew नहीं किया —
renewal ही इस model का सच है और वो zero है। पाँच services एक साथ
बेचना पाँच अलग delivery मशीनें चलाना है; एक इंसान के साथ पहला
client खुश और पाँचवाँ नाराज़ होगा, और नाराज़ वाला ही review देगा।
Proof zero रहते हुए अनजान client को बेचना भरोसे की लड़ाई है जो
price से नहीं जीती जाएगी।

## Guardian verdict
- **Known-circle सीमित pilot (Website+WhatsApp, 5–10 client,
  time-log + लिखित शर्तें): GO.**
- **Public launch / सभी services / yearly labour plans: NO-GO**
  जब तक: असली payment + email जुड़े, demo data बंद, Social/Ads
  delivery time मापा हुआ, month-2 renewal का पहला proof।
- Score इस audit से नहीं बदलता: overall **7/10, 8 gate FAIL**।
  Business readiness अलग से: **4/10** — product आगे, delivery
  economics और proof पीछे। ये score भी अनुमान-आधारित है,
  pilot data आते ही बदलेगा।
