
import { ServicePage } from "../service-page";
import { pageMetadata } from "@/lib/seo";
export const metadata = pageMetadata({ title: "Social Media plan — Agent Louis", description: "Monthly Instagram and Facebook posts planned by our team. You approve every post before it is published.", path: "/social-media" });
export default function Page(){ return <ServicePage slug="social" points={["Our team plans monthly posts for your business.","You approve posts before anything is published.","Social Media shows as Active in your dashboard with delivery status.","Pause or change direction by talking to our team."]} />; }

/* Footer/support contact come from admin settings; refresh within a minute of an admin change. */
export const revalidate = 60;
