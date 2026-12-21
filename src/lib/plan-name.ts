/** Plain-first plan naming (B-09): catalogue name "GEO / AI" is jargon
    to a shop owner; lead with what it does. Server+client safe. */
export function displayPlanName(planName: string): string {
  return /^geo\b/i.test(planName.trim()) ? "Google & AI listing (GEO)" : planName;
}
