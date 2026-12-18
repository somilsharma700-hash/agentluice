import type { Metadata } from "next";
import { Fraunces, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { Header, Footer } from "@/components/ui";

const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces" });
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta" });

export const metadata: Metadata = {
  title: "Louis Agent — Dukaan ki website, WhatsApp, Social aur Ads ek khate me",
  description:
    "Website, WhatsApp, Social Media aur Ads ke monthly/yearly plan aur bundle. Saaf keemat GST ke saath, domain aur account aapke naam par.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="hi" className={`${fraunces.variable} ${jakarta.variable}`}>
      <body className="min-h-screen">
        <Header />
        <main className="mx-auto max-w-6xl px-4">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
