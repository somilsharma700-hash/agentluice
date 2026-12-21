/* AgentLuice logo — monochrome mark, B Minimal SaaS (one colour everywhere). */
export function LogoMark({ className = "h-8 w-8", tone = "ink" }: { className?: string; tone?: "ink" | "paper" | "mono" }) {
  const toneCls = tone === "paper" ? "text-white" : tone === "mono" ? "" : "text-accent";
  return (
    <svg viewBox="0 0 100 100" className={`${toneCls} ${className}`} aria-hidden focusable="false">
      <path d="M50 8 L86 92 L68 92 L50 48 L32 92 L14 92 Z M50 62 L59 80 L41 80 Z" fill="currentColor" fillRule="evenodd" />
    </svg>
  );
}
export function LogoWordmark({ className = "text-xl", dark = false }: { className?: string; dark?: boolean }) {
  return <span className={`font-sans font-extrabold tracking-tight whitespace-nowrap ${className} ${dark ? "text-white" : "text-ink"}`}>AgentLuice</span>;
}
