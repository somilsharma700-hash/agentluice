import { ImageResponse } from "next/og";
import { TOKEN } from "@/components/tokens";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

// Apple touch icon: same mark as /brand/app-icon.svg (blue tile, white A).
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: TOKEN.accent,
          color: TOKEN.surface,
          fontFamily: "sans-serif",
          fontSize: 118,
          fontWeight: 600,
        }}
      >
        A
        <div
          style={{
            position: "absolute",
            top: 34,
            right: 34,
            width: 26,
            height: 26,
            borderRadius: 999,
            background: TOKEN.surface,
          }}
        />
      </div>
    ),
    size
  );
}
