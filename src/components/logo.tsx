/* Agent Louis logo — monochrome mark, B Minimal SaaS (one colour everywhere). */
export function LogoMark({ className = "h-8 w-8", tone = "ink" }: { className?: string; tone?: "ink" | "paper" | "mono" }) {
  const fill = tone === "paper" ? "#ffffff" : "#2563eb";
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden focusable="false">
      <path d="M50 8 L86 92 L68 92 L50 48 L32 92 L14 92 Z M50 62 L59 80 L41 80 Z" fill={fill} fillRule="evenodd" />
    </svg>
  );
}
export function LogoWordmark({ className = "text-[19px] sm:text-[21px]", dark = false }: { className?: string; dark?: boolean }) {
  return <span className={`font-sans font-extrabold tracking-tight whitespace-nowrap ${className} ${dark ? "text-white" : "text-[#0b1220]"}`}>Agent Louis</span>;
}
