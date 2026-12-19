
import { ServicePage } from "../service-page";
import { pageMetadata } from "@/lib/seo";
export const metadata = pageMetadata({ title: "Ads plan — Agent Louis", description: "Local Meta or Google ad campaigns set up and watched by our team. Ad spend stays separate and you set the budget.", path: "/ads" });
export default function Page(){ return <ServicePage slug="ads" points={["Our team sets up local ad campaigns for your business.","Ad spend is paid to the ad platform and stays separate from this plan.","Ads shows as Active in your dashboard with delivery status.","No result is promised — you see what was done and what it cost."]} />; }

/* Footer/support contact come from admin settings; refresh within a minute of an admin change. */
export const revalidate = 60;
