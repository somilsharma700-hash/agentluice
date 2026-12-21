import { Children, cloneElement, isValidElement, type ReactElement, type ReactNode } from "react";
import Link from "next/link";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/components/cn";

/* ---------- Primitives ---------- */

export const buttonVariants = cva(
  "inline-flex max-w-full shrink-0 items-center justify-center gap-2 rounded-xl text-center text-sm leading-tight font-semibold tracking-[-0.01em] transition-all duration-200 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98] [&>svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "bg-accent text-white shadow-accent hover:bg-accent-deep hover:-translate-y-px",
        ink: "bg-ink text-paper shadow-lift hover:-translate-y-px",
        outline: "border border-line-strong bg-surface text-ink hover:border-ink hover:-translate-y-px",
        ghost: "text-ink-soft hover:bg-paper-deep hover:text-ink",
      },
      size: {
        sm: "min-h-11 px-4 py-2",
        md: "min-h-11 px-5 py-2.5",
        lg: "min-h-12 px-7 py-3 text-body",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  }
);

const badgeVariants = cva(
  "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-micro font-semibold tracking-wide whitespace-nowrap",
  {
    variants: {
      tone: {
        /* §I tone map: Active/Paid/Live = success, Pending/Test =
           warn, Expired/Failed = danger, Premium = accent ring,
           Info = accent-soft. Old tone names kept for existing
           callers; semantic names preferred in new code. */
        active: "bg-success-soft text-success",
        success: "bg-success-soft text-success",
        premium: "bg-accent-soft text-accent-deep ring-1 ring-accent-border",
        pending: "bg-warn-soft text-warn",
        warn: "bg-warn-soft text-warn",
        expired: "bg-danger-soft text-danger",
        danger: "bg-danger-soft text-danger",
        info: "bg-accent-soft text-accent-deep",
        neutral: "bg-paper-deep text-ink-soft",
        ink: "bg-ink text-paper",
      },
    },
    defaultVariants: { tone: "neutral" },
  }
);

export function Badge({
  className, tone, ...props
}: React.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />;
}


export const inputCls =
  "w-full rounded-xl border border-line-strong bg-surface px-4 py-3 text-base text-ink shadow-field transition placeholder:text-ink-faint";
export const btnCls = buttonVariants({ variant: "primary", size: "md" });
export const btnGhost = buttonVariants({ variant: "outline", size: "sm" });


/* Mobile stacked-card labels, root fix: the thead labels are copied onto
   each body cell as data-label, and globals.css renders them above the
   value on phones (where the thead itself is clipped). Every dashboard /
   admin table gets understandable cards without per-page markup. */
function textOf(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join(" ");
  if (isValidElement(node)) return textOf((node.props as { children?: ReactNode }).children);
  return "";
}
function isCell(el: ReactElement, kind: "th" | "td") {
  return el.type === kind || el.type === (kind === "th" ? Th : Td);
}
function headerLabels(children: ReactNode): string[] {
  let labels: string[] = [];
  const walk = (node: ReactNode) => {
    Children.forEach(node, (child) => {
      if (!isValidElement(child)) return;
      if (child.type === "thead") {
        const cells: string[] = [];
        const collect = (n: ReactNode) => Children.forEach(n, (c) => {
          if (!isValidElement(c)) return;
          if (isCell(c, "th")) cells.push(textOf((c.props as { children?: ReactNode }).children).trim());
          else collect((c.props as { children?: ReactNode }).children);
        });
        collect((child.props as { children?: ReactNode }).children);
        if (cells.length) labels = cells;
      } else walk((child.props as { children?: ReactNode }).children);
    });
  };
  walk(children);
  return labels;
}
function labelRows(children: ReactNode, labels: string[]): ReactNode {
  if (!labels.length) return children;
  return Children.map(children, (child) => {
    if (!isValidElement(child)) return child;
    const props = child.props as { children?: ReactNode; "data-label"?: string };
    if (child.type === "thead") return child;
    if (child.type === "tr") {
      let i = 0;
      const cells = Children.map(props.children, (cell) => {
        if (!isValidElement(cell) || !isCell(cell, "td")) return cell;
        const label = labels[i++];
        const cellProps = cell.props as { "data-label"?: string; colSpan?: number };
        if (cellProps.colSpan && cellProps.colSpan > 1) return cell; // empty-state row: no column label
        return label && !cellProps["data-label"]
          ? cloneElement(cell as ReactElement<Record<string, unknown>>, { "data-label": label })
          : cell;
      });
      return cloneElement(child as ReactElement<Record<string, unknown>>, {}, cells);
    }
    if (props.children) return cloneElement(child as ReactElement<Record<string, unknown>>, {}, labelRows(props.children, labels));
    return child;
  });
}

export function Table({ className, children, ...props }: React.TableHTMLAttributes<HTMLTableElement>) {
  return (
    <div className="overflow-x-auto">
      <table className={cn("crm-cards w-full min-w-[640px] text-left text-sm", className)} {...props}>
        {labelRows(children, headerLabels(children))}
      </table>
    </div>
  );
}
export function Th({ className, ...props }: React.ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th
      scope="col"
      className={cn("border-b border-line-strong py-2.5 pr-4 text-micro font-semibold tracking-[0.08em] text-ink-faint uppercase", className)}
      {...props}
    />
  );
}
export function Td({ className, ...props }: React.TdHTMLAttributes<HTMLTableCellElement>) {
  return <td className={cn("border-b border-line py-3 pr-4 align-top tabular-nums", className)} {...props} />;
}

export function Notice({ children, tone = "ok" }: { children: React.ReactNode; tone?: "ok" | "err" | "warn" }) {
  const cls =
    tone === "ok"
      ? "border-success/40 bg-success-soft text-success"
      : tone === "warn"
        ? "border-warn/40 bg-warn-soft text-warn"
        : "border-danger/40 bg-danger-soft text-danger";
  return (
    <p role={tone === "err" ? "alert" : "status"} className={cn("rounded-xl border px-4 py-3 text-sm font-medium", cls)}>
      {children}
    </p>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("skeleton rounded-xl", className)} />;
}

export function EmptyState({ title, children, action }: { title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-line-strong px-6 py-10 text-center">
      <p className="font-display text-lg font-semibold tracking-tight">{title}</p>
      {children && <div className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-soft">{children}</div>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/** Page/section kicker. `rule` adds the accent rule used on public heroes.
    Canonical eyebrow — do not hand-roll mono-uppercase clones. */
export function Eyebrow({
  rule = false, className, style, children,
}: { rule?: boolean; className?: string; style?: React.CSSProperties; children: React.ReactNode }) {
  return (
    <p className={cn("eyebrow", rule && "flex items-center gap-3", className)} style={style}>
      {rule && <span className="inline-block h-px w-10 bg-accent" aria-hidden />}
      {children}
    </p>
  );
}

/** Small mono label (chips, captions, row labels). Colour overridable
    via text-* utilities; size/tracking stay canonical. */
export function MetaLabel({
  as: Tag = "span", className, children, ...props
}: {
  /** Keep the semantic element the label needs (heading, dt, form label…). */
  as?: "span" | "p" | "dt" | "h2" | "h3" | "label";
  className?: string; children: React.ReactNode;
  htmlFor?: string; id?: string; style?: React.CSSProperties;
}) {
  return <Tag className={cn("meta-label", className)} {...props}>{children}</Tag>;
}

/** Numbered public section heading: top rule + accent index + display title.
    One pattern for service, template and marketing sections. */
export function SectionHeading({
  index, title, children,
}: { index: string; title: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 border-t border-line-strong pt-5">
      <span className="section-index">{index}</span>
      <h2 className="display-md">{title}</h2>
      {children}
    </div>
  );
}


/**
 * Designed pending state for leaf-segment loading.tsx files (dashboard
 * orders/domain/support, admin crm/catalog/users/support/audit).
 * Deliberately NOT used at dashboard/admin root segments: a root
 * loading.tsx wraps every nested segment in Suspense, so a nested
 * notFound() (another user's builder site, retired admin screens) would
 * stream with HTTP 200 instead of 404. Leaf segments here have no
 * notFound() in their subtree, so their status codes stay exact.
 */
export function LoadingState({ title = "Loading" }: { title?: string }) {
  return (
    <div role="status" aria-label={title} className="py-6">
      <EmptyState title={title}>
        <span className="sr-only">Please wait while this loads.</span>
        <span aria-hidden className="mt-1 grid gap-2.5 text-left">
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-1/2" />
        </span>
      </EmptyState>
    </div>
  );
}
