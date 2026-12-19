"use client";

import { useEffect, useRef } from "react";
import { toast } from "sonner";

/** Success/error toast for the ?notice= / ?error= redirect message
    (save, apply suggestions, publish). The inline Notice banner stays
    as the persistent, screen-reader-friendly record. */
export function NoticeToast({ notice, error }: { notice?: string; error?: string }) {
  const shown = useRef<string | null>(null);
  useEffect(() => {
    const key = notice ? `ok:${notice}` : error ? `err:${error}` : null;
    if (!key || shown.current === key) return;
    shown.current = key;
    if (notice) toast.success(notice);
    else if (error) toast.error(error);
  }, [notice, error]);
  return null;
}
