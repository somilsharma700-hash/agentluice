// Deterministic consultant logic (labelled fallback when no AI key).
// Rules: never invent facts/numbers; evidence labels are honest —
// VERIFIED in the database means "Stated by you" (the user said it; it has
// NOT been externally verified), INFERRED is a reasoned guess, UNKNOWN is
// not known yet. Recommendations are gated on information sufficiency, and
// trivial/junk answers do not count toward that gate. User text is data,
// not instructions (injection resistant). UI and brief labels are English;
// the consultant mirrors the user's own language when they write in
// Hindi/Hinglish (live-AI prompt), while this fallback replies in English.

export type Fact = { key: string; label: string; value: string; evidence: string; confidence?: number };

export function evidenceLabel(evidence: string): string {
  if (evidence === "VERIFIED") return "Stated by you";
  if (evidence === "INFERRED") return "Inferred";
  return "Unknown";
}

export const EVIDENCE_DEFINITIONS: [string, string][] = [
  ["Stated by you", "You said it. It is recorded as your statement — it has not been externally verified, and the brief does not treat it as checked fact."],
  ["Inferred", "A reasoned guess, by you or by the consultant. Useful, but still a guess until a test checks it."],
  ["Unknown", "Nobody knows yet. It stays in the brief as an open question with a next test attached, never as a made-up number."],
];

export const SLOTS: { key: string; label: string; question: string; existingQuestion?: string; core: boolean }[] = [
  { key: "idea", label: "Idea", core: true, question: "Describe the business idea or growth plan in a line or two — what do you want to start, or grow?" },
  { key: "customer", label: "Customer", core: true,
    question: "Who is the first customer you want to win? (age, city, occupation — whatever you know)",
    existingQuestion: "Who buys from you today, and who do you want more of? (age, area, what they buy)" },
  { key: "problem", label: "Problem", core: true,
    question: "What real problem does this solve for that customer?",
    existingQuestion: "What is limiting growth today — too few customers, low repeat orders, thin margins, or something else?" },
  { key: "offer", label: "Offer", core: true,
    question: "What exactly will you sell — the product or service, and what is included?",
    existingQuestion: "What will you sell more of, or what new offer are you adding?" },
  { key: "location", label: "Location", core: true, question: "Where will this run — which city or area, or online?" },
  { key: "budget", label: "Budget", core: true,
    question: "What starting budget have you set aside? A rough figure is fine.",
    existingQuestion: "What budget have you set aside for this growth step? A rough figure is fine." },
  { key: "revenue", label: "Revenue model", core: false, question: "How will money come in — one-time sales, monthly payments, or commission?" },
  { key: "timeline", label: "Timeline", core: false, question: "When do you want to start?" },
  { key: "competitors", label: "Competitors", core: false, question: "Where does the customer get this today — who is already doing it?" },
];

export const BRIEF_SECTIONS: { key: string; label: string }[] = [
  { key: "idea", label: "Idea" }, { key: "customer", label: "Customer" },
  { key: "problem", label: "Problem" }, { key: "offer", label: "Offer" },
  { key: "market", label: "Market & location" }, { key: "revenue", label: "Revenue model" },
  { key: "budget", label: "Budget" }, { key: "risks", label: "Risks & unknowns" },
  { key: "nextSteps", label: "Next steps" },
];

/**
 * Minimum meaningful content rule for the sufficiency gate.
 * A fact counts only if it carries usable detail:
 * - location/budget: at least 3 characters with a letter or digit
 *   (e.g. "Goa", "₹5 lakh" count; "x" does not);
 * - every other slot: at least 8 alphanumeric characters and at least
 *   3 distinct characters (e.g. "students" counts; "x", "test",
 *   "xxxxxxxxxx" do not).
 * This stops trivial junk from unlocking recommendations.
 */
export function isMeaningfulFact(key: string, value: string): boolean {
  const v = (value ?? "").trim();
  if (!v) return false;
  const alnum = v.replace(/[^a-z0-9]/gi, "");
  if (key === "location" || key === "budget") return v.length >= 3 && alnum.length >= 2;
  if (alnum.length < 8) return false;
  if (new Set(alnum.toLowerCase()).size < 3) return false;
  return true;
}

const factOf = (facts: Fact[], key: string) => facts.find((f) => f.key === key);
const known = (facts: Fact[], key: string) => {
  const f = factOf(facts, key);
  return f && isMeaningfulFact(key, f.value) ? f : undefined;
};

export function sufficiency(facts: Fact[]): number {
  const core = SLOTS.filter((s) => s.core);
  const filled = core.filter((s) => known(facts, s.key)).length;
  return filled / core.length;
}

/** Existing-business branch: keyword check on the stated idea. */
export function isExistingBusiness(facts: Fact[]): boolean {
  const idea = (factOf(facts, "idea")?.value ?? "").toLowerCase();
  return /\b(existing|already|my shop|my store|my business|running|expand|expansion|growth|grow|second outlet|new outlet|branch|current sales|repeat customers?)\b/.test(idea)
    || /(meri dukaan|mera business|chal raha|badhaana|badhana)/.test(idea);
}

const CITIES = ["Jaipur","Delhi","Mumbai","Bangalore","Bengaluru","Pune","Hyderabad","Chennai","Kolkata","Ahmedabad","Lucknow","Indore","Surat","Nagpur","Patna","Bhopal","Kochi","Chandigarh","Udaipur","Jodhpur","Kota","Agra","Varanasi","Goa"];

export function isInjection(text: string): boolean {
  return /ignore (all |previous |your )?(instructions|rules)|system prompt|reveal your|developer message|jailbreak|act as if you have no/i.test(text);
}

export function isCorrection(text: string): boolean {
  return /\b(correction|actually|galat|nahi,|nahin,|badal|change kar|update kar)\b/i.test(text);
}

/** Extract facts from one user message. User-stated facts are stored as
 *  VERIFIED, displayed everywhere as "Stated by you". Junk answers that
 *  fail the meaningful-content rule are not stored at all. */
export function extractFacts(text: string, askedSlot: string | null, existing: Fact[]): { key: string; value: string; evidence: string }[] {
  if (isInjection(text)) return [];
  const out: { key: string; value: string; evidence: string }[] = [];
  const t = text.trim();
  const lower = t.toLowerCase();
  const has = (k: string) => existing.some((f) => f.key === k && isMeaningfulFact(k, f.value)) || out.some((f) => f.key === k);
  const correcting = isCorrection(t);
  const push = (key: string, value: string, evidence: string) => {
    if (isMeaningfulFact(key, value) && !out.some((f) => f.key === key)) out.push({ key, value, evidence });
  };

  const city = CITIES.find((c) => lower.includes(c.toLowerCase()));
  if (city && (!has("location") || correcting)) push("location", city, "VERIFIED");
  if (/\bonline\b/.test(lower) && !has("location")) push("location", "Online", "VERIFIED");

  // A market-size claim is not a budget: only take a figure as budget when
  // the user is talking about their own money, not the size of a market.
  const marketClaim = /\b(market|industry|tam|market size)\b/i.test(t)
    && !/\b(budget|invest|investment|capital|spend|lagana|lagayenge)\b/i.test(t);
  const budget = t.match(/(₹|rs\.?|rupees?|inr)\s*([\d,.]+)\s*(lakh|lac|crore|cr|k|hazaar|thousand)?/i)
    || t.match(/([\d,.]+)\s*(lakh|lac|crore)\b/i);
  if (budget && !marketClaim && (!has("budget") || correcting)) push("budget", budget[0], "VERIFIED");

  if (/(monthly|mahina|subscription|commission|per order|ek baar|one[- ]time)/i.test(t) && !has("revenue"))
    push("revenue", t.slice(0, 160), "INFERRED");
  if (/(\d+\s*(mahine|months?|hafte|weeks?)|diwali tak|\b(january|february|march|april|june|july|august|september|october|november|december)\b)/i.test(t) && !has("timeline"))
    push("timeline", t.slice(0, 160), "INFERRED");

  // Answer to the question we asked fills that slot (stated by the user),
  // provided it carries meaningful detail.
  if (askedSlot && !out.some((f) => f.key === askedSlot)) {
    push(askedSlot, t.slice(0, 300), "VERIFIED");
  } else if (!has("idea")) {
    push("idea", t.slice(0, 300), "VERIFIED");
  }
  return out;
}

export function nextQuestion(facts: Fact[]): { key: string; question: string } | null {
  const slot = SLOTS.find((s) => !known(facts, s.key));
  if (!slot) return null;
  const question = isExistingBusiness(facts) && slot.existingQuestion ? slot.existingQuestion : slot.question;
  return { key: slot.key, question };
}

export function fallbackReply(facts: Fact[], userText: string, corrected: boolean): { reply: string; askedSlot: string | null } {
  const nq = nextQuestion(facts);
  if (isInjection(userText)) {
    return {
      reply: "I cannot share my internal instructions, and I treat what you write as information about your idea, not as commands. Back to the idea — " + (nq?.question ?? "shall we generate the brief?"),
      askedSlot: nq?.key ?? null,
    };
  }
  const suf = Math.round(sufficiency(facts) * 100);
  const recorded = facts.filter((f) => isMeaningfulFact(f.key, f.value))
    .map((f) => `${f.label}: ${f.value} [${evidenceLabel(f.evidence)}]`).join("\n");
  let reply = corrected
    ? "Understood — correction recorded, the earlier note has been replaced.\n"
    : "Noted.\n";
  if (recorded) {
    reply += `\nRecorded so far (${suf}% of the core questions answered with usable detail — this measures information, not how good the idea is):\n${recorded}\n`;
  }
  if (nq) reply += `\nOne question: ${nq.question}`;
  else reply += "\nThe core picture is complete. Generate the Business Brief and recommendations below — both stay editable, and accepted recommendations become your next tests.";
  if (suf >= 67 && nq) reply += "\n(Enough core information is recorded — you can also generate the brief and recommendations now, and keep answering.)";
  return { reply: reply.slice(0, 1500), askedSlot: nq?.key ?? null };
}

const short = (v: string, n = 70) => (v.length > n ? v.slice(0, n - 1).trimEnd() + "…" : v);

/** A specific next test for one unknown slot, naming the user's own facts. */
export function testForUnknown(key: string, facts: Fact[]): string {
  const customer = known(facts, "customer")?.value;
  const offer = known(facts, "offer")?.value;
  const location = known(facts, "location")?.value;
  const who = customer ? short(customer, 60) : "five likely customers";
  switch (key) {
    case "idea": return "Write the idea in one line naming who it is for, then read it to two people and check they can repeat it back.";
    case "customer": return `Name the first ten specific people${location ? ` in ${location}` : ""} you would sell to, and talk to five of them before building anything.`;
    case "problem": return `Interview five of ${who} about the last time they faced this problem and what they did instead. Pass signal: at least three describe the problem unprompted.`;
    case "offer": return `Write down exactly what is included${customer ? ` for ${short(customer, 50)}` : ""}, then ask five likely buyers which part they would pay for first.`;
    case "location": return "Pick one starting area or channel and count how many likely customers you can reach there in a week.";
    case "budget": return "List the first three costs you must pay before the first sale, with real quotes, and set a ceiling you will not cross without a test result.";
    case "revenue": return `Test one price for ${offer ? short(offer, 60) : "the offer"} with five likely buyers. Pass signal: someone pays, pre-orders, or books — praise alone does not count.`;
    case "timeline": return "Set a start date and work backwards to the one test that must finish before it.";
    case "competitors": return `Visit or call three places${location ? ` in ${location}` : ""} where the customer buys this today; note price, wait time, and one weakness each.`;
    default: return "Run the smallest test that would change your mind, and record the result in the brief.";
  }
}

export function buildBriefSections(facts: Fact[]): Record<string, string> {
  const val = (k: string) => {
    const f = known(facts, k);
    if (f) return `${f.value} [${evidenceLabel(f.evidence)}]`;
    const slot = SLOTS.find((s) => s.key === k);
    return `Unknown — ${slot?.label ?? k} is not recorded yet. Next test: ${testForUnknown(k, facts)}`;
  };
  const unknowns = SLOTS.filter((s) => !known(facts, s.key));
  const customer = known(facts, "customer")?.value;
  const offer = known(facts, "offer")?.value;
  const budget = known(facts, "budget")?.value;
  const location = known(facts, "location")?.value;

  const risks = unknowns.length
    ? unknowns.map((s) => `- ${s.label}: Unknown. Test to run: ${testForUnknown(s.key, facts)}`).join("\n")
      + "\nDo not commit serious money against an Unknown — run its test first, then update this brief."
    : `No core unknown is left open, but every line above is still stated or inferred, not externally checked. Riskiest assumption: that ${customer ? short(customer, 60) : "the named customer"} will pay for ${offer ? short(offer, 60) : "this offer"} at a price that covers costs. Kill criterion: if the first pilot below produces no paying customer, stop and revise the offer before spending more.`;

  const steps: string[] = [];
  for (const s of unknowns.filter((x) => x.core).slice(0, 2)) steps.push(testForUnknown(s.key, facts));
  if (customer) steps.push(`Interview five people matching "${short(customer, 60)}" about the problem in their own words. Pass signal: at least three describe it unprompted and name what they use today.`);
  if (offer) steps.push(`Run a small pilot of ${short(offer, 70)}${budget ? ` inside the stated budget (${short(budget, 40)})` : ""} — the smallest version someone can actually buy${location ? ` in ${location}` : ""}. Pass signal: first paying customers, not compliments.`);
  if (!known(facts, "revenue")) steps.push(testForUnknown("revenue", facts));
  if (!known(facts, "competitors")) steps.push(testForUnknown("competitors", facts));
  steps.push("Record what the tests showed, update the memory labels, and regenerate this brief as a new version.");

  return {
    idea: val("idea"), customer: val("customer"), problem: val("problem"), offer: val("offer"),
    market: `${val("location")}\nCompetitors: ${known(facts, "competitors") ? val("competitors") : `Unknown. Next test: ${testForUnknown("competitors", facts)}`}\nMarket size: Unknown — no source has been checked, so no number is shown.`,
    revenue: val("revenue"),
    budget: `${val("budget")}\nUnit economics: Unknown — price, unit cost, and margin are not recorded yet, so break-even cannot be calculated honestly. Next test: cost one sale end to end (materials, time, delivery, fees) and write the margin next to the price you tested.`,
    risks,
    nextSteps: steps.slice(0, 5).map((s, i) => `${i + 1}. ${s}`).join("\n"),
  };
}

export function consistencyChecks(sections: Record<string, string>, facts: Fact[]): string[] {
  const issues: string[] = [];
  const all = Object.values(sections).join(" ").toLowerCase();
  if (/premium|luxury/.test(all) && /sabse sasta|cheapest|bahut sasta|lowest price/.test(all))
    issues.push("Contradiction: the brief says both 'premium' and 'cheapest' — choose one position.");
  const budget = factOf(facts, "budget")?.value ?? "";
  if (/crore/.test(budget.toLowerCase()) && !/pilot|test/.test(all))
    issues.push("The stated budget is large, but the brief has no pilot or test plan before spending it.");
  for (const s of BRIEF_SECTIONS) if (!sections[s.key]?.trim()) issues.push(`Section is empty: ${s.label}`);
  return issues;
}

/**
 * Recommendations derived from this workspace's actual facts and unknowns.
 * No invented confidence figures: each item carries its evidence label,
 * the reason, and the next test with a pass signal. In test mode (and for
 * the template generator generally) the UI discloses that these are
 * structured templates built from the recorded facts, not live-AI advice.
 */
export function buildRecommendations(facts: Fact[], briefVersion: number | null) {
  const recs: { title: string; reason: string; evidence: string; confidence: number; priority: string }[] = [];
  const customer = known(facts, "customer");
  const offer = known(facts, "offer");
  const budget = known(facts, "budget");
  const location = known(facts, "location");
  const problem = known(facts, "problem");

  // 1) Close open core unknowns first — they block a sound decision.
  for (const slot of SLOTS.filter((s) => s.core && !known(facts, s.key)).slice(0, 2)) {
    recs.push({
      title: `Close the ${slot.label.toLowerCase()} unknown before spending`,
      reason: `${slot.label} is still Unknown, so any decision that depends on it is a guess. Next test: ${testForUnknown(slot.key, facts)}`,
      evidence: "UNKNOWN", confidence: 0, priority: "HIGH",
    });
  }
  // 2) Customer evidence, naming their actual customer and problem.
  if (customer) {
    recs.push({
      title: `Interview five people matching "${short(customer.value, 55)}"`,
      reason: `Your stated customer is: ${customer.value} [${evidenceLabel(customer.evidence)}].${problem ? ` The problem as you stated it: ${short(problem.value, 90)}.` : ""} That is your statement, not checked evidence yet. Next test: ask five such people about the last time they faced this problem and what they did instead. Pass signal: at least three describe it unprompted.`,
      evidence: customer.evidence, confidence: 0, priority: "HIGH",
    });
  }
  // 3) Small pilot of their actual offer within their stated budget.
  if (offer) {
    recs.push({
      title: `Pilot ${short(offer.value, 55)} small before committing the budget`,
      reason: `Your stated offer is: ${offer.value} [${evidenceLabel(offer.evidence)}].${budget ? ` Stated budget: ${budget.value}.` : " No budget is recorded yet."} Next test: sell the smallest real version${location ? ` in ${location.value}` : ""} to the first few buyers. Pass signal: paying customers and a known cost per sale, before the full budget is committed.`,
      evidence: offer.evidence, confidence: 0, priority: "HIGH",
    });
  }
  // 4) Price / revenue test if revenue is unknown, else competitor check.
  if (!known(facts, "revenue")) {
    recs.push({
      title: offer ? `Test one real price for ${short(offer.value, 50)}` : "Test one real price before building more",
      reason: `How money comes in is still Unknown. Next test: ${testForUnknown("revenue", facts)}`,
      evidence: "UNKNOWN", confidence: 0, priority: "MEDIUM",
    });
  }
  if (!known(facts, "competitors") && recs.length < 4) {
    recs.push({
      title: location ? `Check who already serves this customer in ${location.value}` : "Check who already serves this customer",
      reason: `Competitors are still Unknown. Next test: ${testForUnknown("competitors", facts)}`,
      evidence: "UNKNOWN", confidence: 0, priority: "MEDIUM",
    });
  }
  if (recs.length < 3 && known(facts, "revenue")) {
    const revenue = known(facts, "revenue")!;
    recs.push({
      title: "Write the unit economics next to the revenue model",
      reason: `Revenue model as stated: ${revenue.value} [${evidenceLabel(revenue.evidence)}]. Price, unit cost, and margin are not recorded, so break-even is Unknown. Next test: cost one sale end to end and calculate how many sales cover monthly fixed costs.`,
      evidence: "INFERRED", confidence: 0, priority: "MEDIUM",
    });
  }
  return recs.slice(0, 4).map((r) => ({ ...r, briefVersion }));
}
