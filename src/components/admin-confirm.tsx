"use client";
/* Destructive-action confirm: wraps a submit button, asks first.
   Server still re-checks permission + step-up; this only stops slips. */
export function ConfirmButton({ message, className, children, name, value, confirmWhenSelect }: {
  message: string; className?: string; children: React.ReactNode;
  name?: string; value?: string;
  /* Only ask when the named select in the same form has this value
     (e.g. invoice status = VOID); other saves go straight through. */
  confirmWhenSelect?: { name: string; value: string };
}) {
  return (
    <button type="submit" name={name} value={value} className={className}
      onClick={(e) => {
        if (confirmWhenSelect) {
          const sel = e.currentTarget.form?.elements.namedItem(confirmWhenSelect.name) as HTMLSelectElement | null;
          if (sel?.value !== confirmWhenSelect.value) return;
        }
        if (!window.confirm(message)) e.preventDefault();
      }}>
      {children}
    </button>
  );
}
