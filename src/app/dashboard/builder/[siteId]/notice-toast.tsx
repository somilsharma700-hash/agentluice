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
    // Fixed toast id: a remount/refresh of the same redirect message
    // replaces the toast instead of stacking a duplicate.
    if (notice) toast.success(notice, { id: key });
    else if (error) toast.error(error, { id: key });
  }, [notice, error]);
  return null;
}
