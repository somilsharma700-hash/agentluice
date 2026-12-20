"use server";
import { redirect } from "next/navigation";
import { indianMobile, INDIAN_MOBILE_ERROR } from "@/lib/phone";
/* Demo enquiry: shows the real form experience without creating a lead
   or contacting anyone. Validation is real: garbage phone/name/consent
   must not show a false "Enquiry sent". */
export async function demoEnquiryAction(fd: FormData) {
  const str = (k: string) => String(fd.get(k) ?? "").trim();
  const back = (msg: string) =>
    redirect("/site/demo?enquiry=error&msg=" + encodeURIComponent(msg) + "#enquiry");
  if (str("website")) redirect("/site/demo?enquiry=sent#enquiry"); // honeypot
  if (fd.get("consent") !== "on") back("Please tick the box so the business may contact you.");
  if (str("name").length < 2) back("Please enter your name.");
  if (!indianMobile(str("phone"))) back(INDIAN_MOBILE_ERROR);
  const email = str("email");
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))
    back("That email does not look valid - fix it or leave it blank.");
  redirect("/site/demo?enquiry=sent#enquiry");
}
