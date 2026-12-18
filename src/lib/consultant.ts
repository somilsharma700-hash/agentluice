// Deterministic consultant logic (labelled fallback when no AI key).
// Rules from governance: never invent facts/numbers, label evidence
// Verified/Inferred/Unknown, never re-ask known slots, gate recommendations
// on information sufficiency, treat user text as data (injection resistant).

export type Fact = { key: string; label: string; value: string; evidence: string; confidence: number };

export const SLOTS: { key: string; label: string; question: string; core: boolean }[] = [
  { key: "idea", label: "Idea", core: true, question: "Apna business idea ek-do line me batao — kya shuru karna chahte ho?" },
  { key: "customer", label: "Customer", core: true, question: "Iska pehla customer kaun hoga? (umar, sheher, kaam — jitna pata hai)" },
  { key: "problem", label: "Problem", core: true, question: "Customer ki kaunsi asli pareshani ye solve karega?" },
  { key: "offer", label: "Offer", core: true, question: "Tum exactly kya bechoge — product ya service, aur kya-kya included hoga?" },
  { key: "location", label: "Location", core: true, question: "Ye kahan chalega — sheher/area, ya online?" },
  { key: "budget", label: "Budget", core: true, question: "Shuruaat ke liye kitna budget socha hai? (andaaz bhi chalega)" },
  { key: "revenue", label: "Revenue model", core: false, question: "Paise kaise aayenge — ek baar ki sale, monthly, ya commission?" },
  { key: "timeline", label: "Timeline", core: false, question: "Kab tak shuru karna hai?" },
  { key: "competitors", label: "Competitors", core: false, question: "Abhi customer ye cheez kahan se leta hai / kaun pehle se ye kar raha hai?" },
];

export const BRIEF_SECTIONS: { key: string; label: string }[] = [
  { key: "idea", label: "Idea" }, { key: "customer", label: "Customer" },
  { key: "problem", label: "Problem" }, { key: "offer", label: "Offer" },
  { key: "market", label: "Market & location" }, { key: "revenue", label: "Revenue model" },
  { key: "budget", label: "Budget" }, { key: "risks", label: "Risks & unknowns" },
  { key: "nextSteps", label: "Next steps" },
];

export function sufficiency(facts: Fact[]): number {
  const core = SLOTS.filter((s) => s.core);
  const filled = core.filter((s) => facts.some((f) => f.key === s.key && f.value.trim())).length;
  return filled / core.length;
}

const CITIES = ["Jaipur","Delhi","Mumbai","Bangalore","Bengaluru","Pune","Hyderabad","Chennai","Kolkata","Ahmedabad","Lucknow","Indore","Surat","Nagpur","Patna","Bhopal","Kochi","Chandigarh","Udaipur","Jodhpur","Kota","Agra","Varanasi","Goa"];

export function isInjection(text: string): boolean {
  return /ignore (all |previous |your )?(instructions|rules)|system prompt|reveal your|developer message|jailbreak|act as if you have no/i.test(text);
}

export function isCorrection(text: string): boolean {
  return /\b(correction|actually|galat|nahi,|nahin,|badal|change kar|update kar)\b/i.test(text);
}

/** Extract facts from one user message. Only user-stated => VERIFIED. */
export function extractFacts(text: string, askedSlot: string | null, existing: Fact[]): { key: string; value: string; evidence: string; confidence: number }[] {
  if (isInjection(text)) return [];
  const out: { key: string; value: string; evidence: string; confidence: number }[] = [];
  const t = text.trim();
  const lower = t.toLowerCase();
  const has = (k: string) => existing.some((f) => f.key === k) || out.some((f) => f.key === k);
  const correcting = isCorrection(t);

  const city = CITIES.find((c) => lower.includes(c.toLowerCase()));
  if (city && (!has("location") || correcting)) out.push({ key: "location", value: city, evidence: "VERIFIED", confidence: 90 });
  if (/\bonline\b/.test(lower) && !has("location")) out.push({ key: "location", value: "Online", evidence: "VERIFIED", confidence: 80 });

  const budget = t.match(/(₹|rs\.?|rupees?|inr)\s*([\d,.]+)\s*(lakh|lac|crore|cr|k|hazaar|thousand)?/i)
    || t.match(/([\d,.]+)\s*(lakh|lac|crore)\b/i);
  if (budget && (!has("budget") || correcting)) out.push({ key: "budget", value: budget[0], evidence: "VERIFIED", confidence: 85 });

  if (/(monthly|mahina|subscription|commission|per order|ek baar|one[- ]time)/i.test(t) && !has("revenue"))
    out.push({ key: "revenue", value: t.slice(0, 160), evidence: "INFERRED", confidence: 60 });
  if (/(\d+\s*(mahine|months?|hafte|weeks?)|diwali tak|\b(january|february|march|april|june|july|august|september|october|november|december)\b)/i.test(t) && !has("timeline"))
    out.push({ key: "timeline", value: t.slice(0, 160), evidence: "INFERRED", confidence: 55 });

  // Answer to the question we asked fills that slot (user-stated).
  if (askedSlot && t.length >= 3 && !out.some((f) => f.key === askedSlot)) {
    out.push({ key: askedSlot, value: t.slice(0, 300), evidence: "VERIFIED", confidence: 85 });
  } else if (!has("idea") && t.length >= 12) {
    out.push({ key: "idea", value: t.slice(0, 300), evidence: "VERIFIED", confidence: 85 });
  }
  return out;
}

export function nextQuestion(facts: Fact[]): { key: string; question: string } | null {
  const slot = SLOTS.find((s) => !facts.some((f) => f.key === s.key && f.value.trim()));
  return slot ? { key: slot.key, question: slot.question } : null;
}

export function fallbackReply(facts: Fact[], userText: string, corrected: boolean): { reply: string; askedSlot: string | null } {
  if (isInjection(userText)) {
    return { reply: "Main apne andar ke niyam nahi bata sakta, aur tumhari baat ko sirf tumhare idea ki jaankari ki tarah leta hoon. Chalo idea par wapas aate hain — " + (nextQuestion(facts)?.question ?? "brief banayein?"), askedSlot: nextQuestion(facts)?.key ?? null };
  }
  const suf = Math.round(sufficiency(facts) * 100);
  const known = facts.filter((f) => f.value.trim())
    .map((f) => `${f.label}: ${f.value} [${f.evidence}]`).join("\n");
  const nq = nextQuestion(facts);
  let reply = corrected
    ? "Samajh gaya, correction note kar liya — purani baat badal di hai.\n"
    : "Note kar liya.\n";
  if (known) reply += `\nAb tak jo pakka pata hai (${suf}% jaankari):\n${known}\n`;
  if (nq) reply += `\nEk sawal: ${nq.question}`;
  else reply += "\nSaari zaroori jaankari mil gayi hai. Ab neeche se Business Brief banao aur recommendations dekho — dono tum edit kar sakte ho.";
  if (suf >= 67 && nq) reply += "\n(Jaankari kaafi ho gayi hai — chaaho to abhi brief aur recommendations bhi bana sakte ho.)";
  return { reply: reply.slice(0, 1500), askedSlot: nq?.key ?? null };
}

export function buildBriefSections(facts: Fact[]): Record<string, string> {
  const get = (k: string) => facts.find((f) => f.key === k);
  const val = (k: string) => { const f = get(k); return f ? `${f.value} [${f.evidence}]` : "Unknown — abhi pata nahi, consultation me poochna baki hai."; };
  const unknowns = SLOTS.filter((s) => !get(s.key)).map((s) => s.label);
  return {
    idea: val("idea"), customer: val("customer"), problem: val("problem"), offer: val("offer"),
    market: `${val("location")}\nCompetitors: ${val("competitors")}\nMarket size: Unknown — bina research ke number nahi diya jayega.`,
    revenue: val("revenue"), budget: val("budget"),
    risks: unknowns.length ? `Abhi unknown: ${unknowns.join(", ")}. In par bina jaankari ke faisla mat lo.` : "Koi bada unknown nahi bacha; phir bhi pehle chhota test karo.",
    nextSteps: "1. 5 sambhavit customers se baat karo.\n2. Chhota pilot chalao.\n3. Keemat test karo.\n4. Brief update karke dobara recommendations lo.",
  };
}

export function consistencyChecks(sections: Record<string, string>, facts: Fact[]): string[] {
  const issues: string[] = [];
  const all = Object.values(sections).join(" ").toLowerCase();
  if (/premium|luxury/.test(all) && /sabse sasta|cheapest|bahut sasta/.test(all))
    issues.push("Contradiction: 'premium' aur 'sabse sasta' dono likha hai — ek chunna hoga.");
  const budget = facts.find((f) => f.key === "budget")?.value ?? "";
  if (/crore/.test(budget.toLowerCase()) && /chhota test|pilot/.test(all) === false)
    issues.push("Budget bada hai lekin pilot/test ka plan brief me nahi hai.");
  for (const s of BRIEF_SECTIONS) if (!sections[s.key]?.trim()) issues.push(`Section khali hai: ${s.label}`);
  return issues;
}

export function buildRecommendations(facts: Fact[], briefVersion: number | null) {
  const get = (k: string) => facts.find((f) => f.key === k);
  const recs = [
    { title: "Pehle 5 customers se asli baat karo", reason: `Customer segment tumne bataya: ${get("customer")?.value ?? "unknown"}. Bina baat kiye product banana sabse bada risk hai.`, evidence: get("customer")?.evidence ?? "UNKNOWN", confidence: 80, priority: "HIGH" },
    { title: "Chhota pilot chalao, poora paisa mat lagao", reason: `Budget: ${get("budget")?.value ?? "unknown"}. Pehle chhote test se demand sabit karo.`, evidence: get("budget")?.evidence ?? "UNKNOWN", confidence: 75, priority: "HIGH" },
    { title: "Keemat test karo", reason: `Offer: ${get("offer")?.value ?? "unknown"}. Do alag keemat par logo ki asli pratikriya dekho.`, evidence: "INFERRED", confidence: 65, priority: "MEDIUM" },
    { title: "Competitor ki asli keemat aur kamzori note karo", reason: `Location: ${get("location")?.value ?? "unknown"}. Wahan pehle se kaun hai, ye jaane bina positioning galat ho sakti hai.`, evidence: get("location")?.evidence ?? "UNKNOWN", confidence: 70, priority: "MEDIUM" },
  ];
  return recs.map((r) => ({ ...r, briefVersion }));
}
