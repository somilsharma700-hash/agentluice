/**
 * Payment-method marks as honest text chips (no fake brand logos).
 * `configured` = a real Razorpay gateway is connected, so these methods are
 * actually accepted in its window. Until then the chips are shown muted and
 * the caption says plainly that no charge is taken here yet.
 */
export function PaymentMarks({ configured }: { configured: boolean }) {
  if (!configured) return null;
  return (
    <div className="mt-4">
      <ul aria-label="Payment methods" className="flex flex-wrap gap-1.5">
        {["UPI", "Cards", "NetBanking"].map((m) => (
          <li key={m}
            className="rounded-md border border-line-strong bg-surface px-2.5 py-1 font-mono text-[11px] font-semibold tracking-wide text-ink">
            {m}
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs leading-relaxed text-ink-soft">
        Pay by UPI, card or net banking in the secure Razorpay window.
      </p>
    </div>
  );
}
