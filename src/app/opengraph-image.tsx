import { ImageResponse } from "next/og";
export const alt = "Louis Agent — Website, WhatsApp, Social Media and Ads for local businesses";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: "72px 88px", background: "#f6f3ec", color: "#16211c", fontFamily: "Georgia, serif" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div style={{ width: 72, height: 72, display: "flex", alignItems: "center", justifyContent: "center", background: "#16211c", borderRadius: 16, color: "#f6f3ec", fontSize: 44, fontWeight: 600 }}>L</div>
          <div style={{ display: "flex", fontSize: 44, fontWeight: 600, letterSpacing: -1 }}>Louis&nbsp;<span style={{ color: "#0c5a4c" }}>Agent</span></div>
        </div>
        <div style={{ marginTop: 56, fontSize: 64, lineHeight: 1.08, letterSpacing: -2, maxWidth: 920 }}>
          Website, WhatsApp, Social Media and Ads for local businesses.
        </div>
        <div style={{ marginTop: 36, width: 96, height: 4, background: "#9a7418" }} />
        <div style={{ marginTop: 28, fontFamily: "sans-serif", fontSize: 26, color: "#526158" }}>
          Choose a plan, build from a template, manage everything from one dashboard.
        </div>
      </div>
    ),
    size
  );
}
