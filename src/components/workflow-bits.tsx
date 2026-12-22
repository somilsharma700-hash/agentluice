// Compact score pill shared by CRM leads and client health.
// One line: band + score; reasons ride in the title/aria label and,
// where space allows, as a short line under the pill.
import type { Score } from "@/lib/workflow";

const TONES: Record<string, string> = {
  Hot: "bg-success-soft text-success",
  Healthy: "bg-success-soft text-success",
  Converted: "bg-success-soft text-success",
  Warm: "bg-warn-soft text-warn",
  Watch: "bg-warn-soft text-warn",
  Cold: "bg-paper-deep text-ink-soft",
  "At risk": "bg-danger-soft text-danger",
  Lost: "bg-danger-soft text-danger",
};

export function ScorePill({ label, score }: { label: string; score: Score }) {
  const why = score.reasons.join(" · ");
  return (
    <span
      title={why ? `${label} ${score.score}/100 — ${why}` : `${label} ${score.score}/100`}
      aria-label={`${label} ${score.score} out of 100, ${score.band}${why ? `. ${why}` : ""}`}
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-micro font-bold whitespace-nowrap tabular-nums ${TONES[score.band] ?? "bg-paper-deep text-ink-soft"}`}
    >
      {score.band} · {score.score}
    </span>
  );
}
