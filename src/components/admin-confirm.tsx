"use client";
/* Destructive-action confirm: wraps a submit button, asks first.
   Server still re-checks permission + step-up; this only stops slips. */
export function ConfirmButton({ message, className, children }: {
  message: string; className?: string; children: React.ReactNode;
}) {
  return (
    <button type="submit" className={className}
      onClick={(e) => { if (!window.confirm(message)) e.preventDefault(); }}>
      {children}
    </button>
  );
}
