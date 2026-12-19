import { ServicePage } from "../service-page";
import { pageMetadata } from "@/lib/seo";
export const metadata = pageMetadata({ title: "GEO / AI — Agent Louis", description: "Clear, accurate business information so search and AI tools describe your business correctly.", path: "/geo" });
export default function Page(){ return <ServicePage slug="geo" points={["We audit how your business appears in search and AI answers — name, address, phone, hours and services.","We correct your website and business listings so every source says the same thing.","We write clear service descriptions and FAQs that search and AI tools can quote.","You see the work and its status on your GEO / AI service page. No ranking result is promised."]} />; }

/* Footer/support contact come from admin settings; refresh within a minute of an admin change. */
export const revalidate = 60;
