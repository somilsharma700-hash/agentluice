"use client";
import { useEffect, useRef, useState } from "react";

/* Demo site only: the sample phone/WhatsApp number must never ring a real
   stranger, so tel:/wa.me clicks are intercepted and explained instead.
   Directions and in-page anchors keep working. */
export function DemoGuard({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [note, setNote] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest("a");
      const href = a?.getAttribute("href") ?? "";
      if (href.startsWith("tel:") || href.includes("wa.me")) {
        e.preventDefault();
        setNote(true);
      }
    };
    el.addEventListener("click", onClick);
    return () => el.removeEventListener("click", onClick);
  }, []);
  return (
    <div ref={ref}>
      {children}
      {note && (
        <p
          role="status"
          className="fixed inset-x-4 bottom-20 z-50 mx-auto max-w-md rounded-xl bg-ink px-4 py-3 text-center text-sm text-white shadow-lg sm:bottom-6"
        >
          This is a sample website, so calling and WhatsApp are switched off. On your own
          website these buttons reach your real number.
        </p>
      )}
    </div>
  );
}
