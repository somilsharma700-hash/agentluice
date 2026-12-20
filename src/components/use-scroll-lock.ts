"use client";
import { useEffect } from "react";

/* Body scroll lock for drawers/modals: locks html + body and stops
   touch overscroll so the page behind never scrolls (user defect
   2026-12-20). Restores previous values on close/unmount. */
export function useScrollLock(locked: boolean) {
  useEffect(() => {
    if (!locked) return;
    const html = document.documentElement;
    const prev = {
      htmlOverflow: html.style.overflow,
      bodyOverflow: document.body.style.overflow,
      overscroll: document.body.style.overscrollBehavior,
    };
    html.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    document.body.style.overscrollBehavior = "none";
    return () => {
      html.style.overflow = prev.htmlOverflow;
      document.body.style.overflow = prev.bodyOverflow;
      document.body.style.overscrollBehavior = prev.overscroll;
    };
  }, [locked]);
}
