// Sufficiency gate for legacy workspace facts (admin metrics only).
// The retired consultant/brief UI was removed; Knip 2026-12-20 (doc 95)
// confirmed every other export here was dead — grep across src/scripts
// showed only `sufficiency` imported (src/lib/admin-metrics.ts).
// Behaviour is unchanged: core slots and the meaningful-content rule
// below are copied verbatim from the previous implementation.

export type Fact = { key: string; label: string; value: string; evidence: string; confidence?: number };

const CORE_SLOTS = ["idea", "customer", "problem", "offer", "location", "budget"] as const;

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
function isMeaningfulFact(key: string, value: string): boolean {
  const v = (value ?? "").trim();
  if (!v) return false;
  const alnum = v.replace(/[^a-z0-9]/gi, "");
  if (key === "location" || key === "budget") return v.length >= 3 && alnum.length >= 2;
  if (alnum.length < 8) return false;
  if (new Set(alnum.toLowerCase()).size < 3) return false;
  return true;
}

export function sufficiency(facts: Fact[]): number {
  const filled = CORE_SLOTS.filter((key) => {
    const f = facts.find((x) => x.key === key);
    return f && isMeaningfulFact(key, f.value);
  }).length;
  return filled / CORE_SLOTS.length;
}
