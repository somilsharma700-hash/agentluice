import { ServicePage } from "../service-page";
import { pageMetadata } from "@/lib/seo";
export const metadata = pageMetadata({ title: "Be found correctly on Google & AI (GEO) — AgentLuice", description: "Your name, address, phone and services correct on Google and in AI answers. Google & AI listing (GEO) plan by AgentLuice.", path: "/geo" });
export default function Page(){ return <ServicePage slug="geo" points={["First we check how your business appears on Google and in AI answers — name, address, phone, hours and services.","We correct your website and business listings so every source says the same thing.","We write clear service descriptions and FAQs that search and AI tools can quote.","You see the work and its status on your Google & AI listing (GEO) service page. No ranking result is promised."]} />; }

/* Footer/support contact come from admin settings; refresh within a minute of an admin change. */
export const revalidate = 60;
