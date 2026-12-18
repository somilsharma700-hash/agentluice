"use client";

import { useState } from "react";
import { verifyRazorpayPaymentAction } from "@/lib/pdf-actions";

declare global {
  interface Window { Razorpay?: new (options: Record<string, unknown>) => { open: () => void } }
}

export function RazorpayCheckout(p: {
  keyId: string; razorpayOrderId: string; amountPaise: number;
  orderId: string; name: string; email: string; back: string;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function pay() {
    setBusy(true); setError("");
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
        name: "Louis Agent",
        order_id: p.razorpayOrderId,
        prefill: { name: p.name, email: p.email },
        handler: (resp: Record<string, string>) => {
          const fd = new FormData();
          fd.set("orderId", p.orderId);
          fd.set("razorpay_order_id", resp.razorpay_order_id);
          fd.set("razorpay_payment_id", resp.razorpay_payment_id);
          fd.set("razorpay_signature", resp.razorpay_signature);
          void verifyRazorpayPaymentAction(fd);
        },
        modal: { ondismiss: () => setBusy(false) },
      });
      rzp.open();
    } catch {
      setBusy(false);
      setError("Payment window could not open. Check your connection and try again.");
    }
  }
  return (
    <div className="mt-5">
      <button
        type="button" onClick={pay} disabled={busy}
        className="inline-flex min-h-11 w-full items-center justify-center rounded-md bg-accent px-6 py-3 text-base font-semibold text-white hover:bg-accent-deep disabled:opacity-50"
      >
        {busy ? "Opening payment…" : "Pay securely"}
      </button>
      {error && <p role="alert" className="mt-3 text-sm text-brick">{error}</p>}
      <p className="mt-3 text-center text-xs text-ink-soft">UPI, cards and netbanking via Razorpay.</p>
    </div>
  );
}
