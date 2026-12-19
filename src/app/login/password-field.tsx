"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { inputCls } from "@/components/ui-primitives";
import { cn } from "@/components/cn";

/**
 * Password input with a show/hide toggle. The field name, autocomplete and
 * validation attributes are passed through unchanged so the existing server
 * actions keep receiving exactly the same form data. `error` renders inline
 * and is wired to the input with aria-describedby + aria-invalid.
 */
export function PasswordField({
  id, name, label, autoComplete, minLength, hint, error,
}: {
  id: string;
  name: string;
  label: string;
  autoComplete: string;
  minLength?: number;
  hint?: string;
  error?: string;
}) {
  const [show, setShow] = useState(false);
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-error` : null]
    .filter(Boolean).join(" ") || undefined;
  return (
    <div>
      <label htmlFor={id} className="block text-[13px] font-semibold">{label}</label>
      <div className="relative mt-1.5">
        <input
          id={id} name={name} type={show ? "text" : "password"} required
          minLength={minLength} autoComplete={autoComplete}
          aria-describedby={describedBy} aria-invalid={error ? true : undefined}
          className={cn(inputCls, "rounded-full px-5 pr-12", error && "border-brick")}
        />
        <button
          type="button" onClick={() => setShow((v) => !v)}
          aria-label={show ? "Hide password" : "Show password"} aria-pressed={show}
          className="absolute top-1/2 right-1 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-paper-deep hover:text-ink"
        >
          {show ? <EyeOff size={17} aria-hidden /> : <Eye size={17} aria-hidden />}
        </button>
      </div>
      {hint && <p id={`${id}-hint`} className="mt-1.5 text-xs text-ink-soft">{hint}</p>}
      {error && <p id={`${id}-error`} role="alert" className="mt-1.5 text-[13px] font-medium text-brick">{error}</p>}
    </div>
  );
}
