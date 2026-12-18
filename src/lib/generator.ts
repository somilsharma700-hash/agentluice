export type BuilderAnswers = {
  businessName: string;
  businessType: string;
  area: string;
  whatsapp: string;
  services: string[];
  language: string;
  headline?: string;
  about?: string;
  timing?: string;
};

export type SiteContent = {
  businessName: string;
  businessType: string;
  area: string;
  whatsapp: string;
  language: string;
  headline: string;
  about: string;
  timing: string;
  services: { title: string; detail: string }[];
  palette: { bg: string; ink: string; accent: string };
  layout: string;
  generatedBy: string;
};

/**
 * Deterministic site generator (test mode). When AI_PROVIDER_API_KEY is
 * configured this is where the LLM adapter plugs in; until then the UI
 * honestly labels generation as template-based, never fake "AI".
 */
export function generateSite(
  answers: BuilderAnswers,
  template: { palette: string; layout: string; headline: string; about: string },
): SiteContent {
  let palette = { bg: "#FAF6EE", ink: "#221C15", accent: "#0F766E" };
  try {
    palette = { ...palette, ...JSON.parse(template.palette) };
  } catch {}
  const services = (answers.services.length
    ? answers.services
    : ["Hamari services"]
  ).map((s) => ({
    title: s,
    detail: `${answers.businessName} par ${s.toLowerCase()} ke liye WhatsApp par sampark karein.`,
  }));
  return {
    businessName: answers.businessName,
    businessType: answers.businessType,
    area: answers.area,
    whatsapp: answers.whatsapp,
    language: answers.language,
    headline:
      answers.headline?.trim() ||
      template.headline ||
      `${answers.businessName} — ${answers.area} me bharosa ka naam`,
    about:
      answers.about?.trim() ||
      template.about ||
      `${answers.businessName} ${answers.area} me ${answers.businessType} ki seva deta hai. Aaiye, dekhiye, phir faisla kijiye.`,
    timing: answers.timing?.trim() || "Roz subah 10 baje se raat 9 baje tak",
    services,
    palette,
    layout: template.layout,
    generatedBy: process.env.AI_PROVIDER_API_KEY
      ? "ai-adapter"
      : "template-generator (test mode)",
  };
}
