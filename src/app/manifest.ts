import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Agent Louis",
    short_name: "Agent Louis",
    description:
      "Website, WhatsApp, Social Media and Ads for local businesses — one dashboard.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#2563eb",
    icons: [
      { src: "/brand/app-icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/brand/favicon.svg", sizes: "64x64", type: "image/svg+xml" },
    ],
  };
}
