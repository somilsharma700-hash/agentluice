
import { ServicePage } from "../service-page";
import { pageMetadata } from "@/lib/seo";
export const metadata = pageMetadata({ title: "WhatsApp plan — Agent Louis", description: "Bookings and enquiries on the WhatsApp number your customers already use, managed from your dashboard.", path: "/whatsapp" });
export default function Page(){ return <ServicePage slug="whatsapp" points={["Your order reaches our team dashboard and setup starts from there.","We help connect your business number for bookings and enquiries.","WhatsApp shows as Active in your dashboard; status updates appear there.","Message charges, if any, are explained before any real payment."]} />; }

/* Footer/support contact come from admin settings; refresh within a minute of an admin change. */
export const revalidate = 60;
