"use server";
import { redirect } from "next/navigation";
/* Demo enquiry: shows the real form experience without creating a lead
   or contacting anyone. */
export async function demoEnquiryAction() {
  redirect("/site/demo?enquiry=sent#enquiry");
}
