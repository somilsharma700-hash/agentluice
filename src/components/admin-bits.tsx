"use client";
/* Admin-only heavy libraries (recharts + TanStack Table + Base UI Tabs).
   Imported via next/dynamic from admin pages so none of this reaches the
   marketing/root bundle (docs/46 slice E). */
import { useMemo, useState } from "react";
import { Tabs } from "@base-ui/react";
import {
  useTable, tableFeatures, rowSortingFeature, columnVisibilityFeature, createSortedRowModel, flexRender,
  type ColumnDef, type SortingState,
} from "@tanstack/react-table";
import { BarChart, Bar, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { ArrowUpDown } from "lucide-react";
import { TOKEN } from "@/components/tokens";

export type ClientRow = { id?: string; name: string; email: string; services: string; orders: number; sites: number; joined: string };
export function ClientsTable({ rows }: { rows: ClientRow[] }) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const columns = useMemo<ColumnDef<any, ClientRow>[]>(() => [
    { accessorKey: "name", header: "Client", cell: ({ row }) => (<span>{row.original.id ? <a href={`/admin/clients/${row.original.id}`} className="font-semibold text-accent-deep hover:underline">{row.original.name}</a> : <span className="font-medium">{row.original.name}</span>}<br /><span className="text-ink-soft">{row.original.email}</span></span>) },
    { accessorKey: "services", header: "Active services" },
    { accessorKey: "orders", header: "Orders" },
    { accessorKey: "sites", header: "Websites" },
    { accessorKey: "joined", header: "Joined" },
  ], []);
  const table = useTable({ features: tableFeatures({ rowSortingFeature, columnVisibilityFeature, sortedRowModel: createSortedRowModel() }), data: rows, columns, state: { sorting }, onSortingChange: setSorting });
  return (
    <div className="mt-3 overflow-x-auto">
      <table className="crm-cards w-full text-left text-sm">
        <thead>{table.getHeaderGroups().map((hg) => (
          <tr key={hg.id}>{hg.headers.map((h) => (
            <th key={h.id} scope="col" aria-sort={h.column.getIsSorted() === "asc" ? "ascending" : h.column.getIsSorted() === "desc" ? "descending" : undefined} className="border-b border-line-strong py-2.5 pr-4 text-micro font-semibold tracking-[0.08em] text-ink-faint uppercase">
              <button type="button" onClick={h.column.getToggleSortingHandler()} aria-label={`Sort by ${typeof h.column.columnDef.header === "string" ? h.column.columnDef.header : h.column.id}`} className="inline-flex min-h-11 items-center gap-1 hover:text-ink">
                {flexRender(h.column.columnDef.header, h.getContext())}<ArrowUpDown size={11} aria-hidden />
              </button>
            </th>))}
          </tr>))}
        </thead>
        <tbody>{table.getRowModel().rows.map((r) => (
          <tr key={r.id} className="transition-colors hover:bg-surface-2">
            {r.getVisibleCells().map((c) => (
              <td key={c.id} data-label={typeof c.column.columnDef.header === "string" ? c.column.columnDef.header : undefined} className="border-b border-line py-3 pr-4 align-top tabular-nums">{flexRender(c.column.columnDef.cell, c.getContext())}</td>
            ))}
          </tr>))}
        </tbody>
      </table>
    </div>
  );
}

export function AdminCharts({ plans, events }: { plans: { name: string; value: number }[]; events: { name: string; value: number }[] }) {
  // §I chart rules: series = accent-border, highest bar = accent,
  // axis = ink-faint, horizontal grid = line. Legend below says so —
  // colour carries meaning, not variety. TOKEN constants because
  // recharts fill attributes cannot read CSS variables.
  const chart = (label: string, data: { name: string; value: number }[], empty: string) => {
    const max = Math.max(...data.map((d) => d.value), 0);
    const maxIdx = data.findIndex((d) => d.value === max && max > 0);
    const summary = `${label}: ${data.map((d) => `${d.name} ${d.value}`).join(", ")}. Highest: ${data[maxIdx]?.name ?? "none"} (${max}).`;
    return data.length ? (
      <div>
      <figure role="img" aria-label={summary} className="m-0">
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke={TOKEN.line} />
          <XAxis dataKey="name" tick={{ fontSize: 11, fill: TOKEN.inkFaint }} axisLine={{ stroke: TOKEN.line }} tickLine={false} />
          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: TOKEN.inkFaint }} axisLine={false} tickLine={false} />
          <Tooltip cursor={{ fill: TOKEN.accentSoft }} contentStyle={{ borderRadius: 12, border: `1px solid ${TOKEN.line}`, background: TOKEN.surface, color: TOKEN.ink, fontSize: 13 }} />
          <Bar dataKey="value" name="Count" radius={[6, 6, 0, 0]} maxBarSize={44}>
            {data.map((d, i) => <Cell key={i} fill={i === maxIdx ? TOKEN.accent : TOKEN.accentBorder} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
      </figure>
      <ul className="sr-only" aria-label={`${label} data`}>
        {data.map((d) => <li key={d.name}>{d.name}: {d.value}</li>)}
      </ul>
      </div>
    ) : <p className="py-10 text-center text-sm text-ink-soft">{empty}</p>;
  };
  const legend = (
    <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-soft">
      <span className="inline-flex items-center gap-1.5">
        <span aria-hidden className="h-2.5 w-2.5 rounded-[3px] bg-accent-border" /> Count
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span aria-hidden className="h-2.5 w-2.5 rounded-[3px] bg-accent" /> Highest value
      </span>
    </p>
  );
  return (
    <Tabs.Root defaultValue="plans" className="panel mt-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-body font-semibold tracking-tight">Activity</h2>
        <Tabs.List aria-label="Chart" className="inline-flex rounded-full border border-line-strong bg-surface-2 p-1">
          {[["plans", "Active plans"], ["events", "Events (30 days)"]].map(([v, l]) => (
            <Tabs.Tab key={v} value={v} className="inline-flex min-h-11 items-center rounded-full px-4 py-1.5 text-note font-semibold text-ink-soft data-[active]:bg-ink data-[active]:text-paper">{l}</Tabs.Tab>
          ))}
        </Tabs.List>
      </div>
      <Tabs.Panel value="plans" className="mt-4">{chart("Active plans by plan", plans, "No active plans yet.")}{plans.length > 0 && legend}</Tabs.Panel>
      <Tabs.Panel value="events" className="mt-4">{chart("Events in the last 30 days by type", events, "No events in the last 30 days.")}{events.length > 0 && legend}</Tabs.Panel>
    </Tabs.Root>
  );
}
