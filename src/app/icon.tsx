import { ImageResponse } from "next/og";
export const size = { width: 64, height: 64 };
export const contentType = "image/png";
export default function Icon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#16211c", borderRadius: 14, color: "#f6f3ec", fontFamily: "Georgia, serif", fontSize: 40, fontWeight: 600 }}>
        L
      </div>
    ),
    size
  );
}
