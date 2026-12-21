/* Token constants for surfaces that cannot read CSS variables:
   recharts/SVG fill attributes, next/og ImageResponse (icon,
   apple-icon, opengraph-image). Values mirror the @theme tokens in
   src/app/globals.css — change both together. Everywhere else use
   Tailwind token classes (bg-accent, text-success, …), never hex. */
export const TOKEN = {
  paper: "#f8fafc",
  surface: "#ffffff",
  ink: "#0b1220",
  inkSoft: "#475569",
  inkFaint: "#52657d",
  line: "#e2e8f0",
  lineStrong: "#cbd5e1",
  accent: "#2563eb",
  accentDeep: "#1d4ed8",
  accentSoft: "#eff6ff",
  accentBorder: "#bfdbfe",
  accentWash: "#dbeafe",
  navy: "#0a2540",
  success: "#15803d",
  successSoft: "#f0fdf4",
  warn: "#b45309",
  warnSoft: "#fffbeb",
  danger: "#b91c1c",
  dangerSoft: "#fef2f2",
} as const;
