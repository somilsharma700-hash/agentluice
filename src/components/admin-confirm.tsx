"use client";
/* Destructive-action confirm: wraps a submit button, asks first.
   Server still re-checks permission + step-up; this only stops slips. */
export function ConfirmButton({ message, className, children, name, value }: {
  message: string; className?: string; children: React.ReactNode; name?: string; value?: string;
}) {
  return (
    <button type="submit" name={name} value={value} className={className}
      onClick={(e) => { if (!window.confirm(message)) e.preventDefault(); }}>
      {children}
    </button>
  );
}
