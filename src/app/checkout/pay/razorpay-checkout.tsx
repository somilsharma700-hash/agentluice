"use client";

import { useState } from "react";
import { verifyRazorpayPaymentAction } from "@/lib/pdf-actions";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, handler: (resp: Record<string, unknown>) => void) => void;
    };
  }
}

/* Explicit payment states so the buyer always knows where they stand:
   idle (pending) -> opening -> confirming (paid at gateway, verifying)
   -> success is the server redirect; dismissed/failed keep the order
   pending and say retry is safe. */
type PayState = "idle" | "opening" | "confirming" | "dismissed" | "failed";

export function RazorpayCheckout(p: {
  keyId: string; razorpayOrderId: string; amountPaise: number;
  orderId: string; name: string; email: string; back: string;
  queue?: string; billing?: string;
}) {
  const [state, setState] = useState<PayState>("idle");
  const [error, setError] = useState("");
  const busy = state === "opening" || state === "confirming";
  async function pay() {
    setState("opening"); setError("");
    try {
      if (!window.Razorpay) {
        await new Promise<void>((resolve, reject) => {
          const s = document.createElement("script");
          s.src = "https://checkout.razorpay.com/v1/checkout.js";
          s.onload = () => resolve();
          s.onerror = () => reject(new Error("script"));
          document.body.appendChild(s);
        });
      }
      const rzp = new window.Razorpay!({
        key: p.keyId,
        amount: p.amountPaise,
        currency: "INR",
        name: "Agent Louis",
        order_id: p.razorpayOrderId,
        prefill: { name: p.name, email: p.email },
        handler: (resp: Record<string, string>) => {
          setState("confirming");
          const fd = new FormData();
          fd.set("orderId", p.orderId);
          fd.set("razorpay_order_id", resp.razorpay_order_id);
          fd.set("razorpay_payment_id", resp.razorpay_payment_id);
          fd.set("razorpay_signature", resp.razorpay_signature);
          if (p.queue) fd.set("queue", p.queue);
          if (p.billing) fd.set("billing", p.billing);
          void verifyRazorpayPaymentAction(fd);
        },
        modal: {
          ondismiss: () => {
            setState((s) => (s === "confirming" ? s : "dismissed"));
          },
        },
      });
      rzp.on("payment.failed", () => {
        setState("failed");
        setError("Payment failed at the bank/gateway — no successful charge was made. Your order is still pending; you can retry safely.");
      });
      rzp.open();
    } catch {
      setState("failed");
      setError("Payment window could not open. Nothing was charged — check your connection and try again.");
    }
  }
  return (
    <div className="mt-5">
      <button
        type="button" onClick={pay} disabled={busy}
        aria-busy={busy}
        className="inline-flex min-h-11 w-full items-center justify-center rounded-md bg-accent px-6 py-3 text-base font-semibold text-white hover:bg-accent-deep disabled:opacity-50"
      >
        {state === "opening" ? "Opening secure payment…"
          : state === "confirming" ? "Confirming payment…"
          : state === "dismissed" || state === "failed" ? "Retry payment"
          : "Pay securely"}
      </button>
      {state === "confirming" && (
        <p role="status" className="mt-3 rounded-xl border border-accent/40 bg-accent-soft px-4 py-3 text-sm leading-relaxed text-accent-deep">
          Payment received at the gateway — confirming it now. Please keep this page open and do not pay again.
        </p>
      )}
      {state === "dismissed" && !error && (
        <p role="status" className="mt-3 rounded-xl border border-marigold/40 bg-warn-soft px-4 py-3 text-sm leading-relaxed text-marigold">
          Payment window closed before paying. Your order is still <strong>pending payment</strong> and nothing was charged — retry whenever you are ready.
        </p>
      )}
      {error && <p role="alert" className="mt-3 rounded-xl border border-brick/40 bg-brick-soft px-4 py-3 text-sm leading-relaxed text-brick">{error}</p>}
      <p className="mt-3 text-center text-xs text-ink-soft">UPI, cards and netbanking via Razorpay.</p>
    </div>
  );
}
