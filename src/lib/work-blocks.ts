import { istDayStart } from "./report-period";

/** Time blocks for Today's work, from each item's real due/follow-up
 *  date (IST days): overdue first, then today, then the rest of the
 *  week. Undated work (tickets, pending orders) sits in "later" —
 *  it is never given an invented deadline. */
export type WorkBlock = "overdue" | "today" | "week" | "later";

export const WORK_BLOCKS: { key: WorkBlock; label: string; hint: string }[] = [
  { key: "overdue", label: "Overdue", hint: "Do these first" },
  { key: "today", label: "Due today", hint: "Finish today" },
  { key: "week", label: "This week", hint: "Next 7 days" },
  { key: "later", label: "Later", hint: "Later or no date set" },
];

export function workBlock(due: Date | null, now: Date): WorkBlock {
  if (!due) return "later";
  const todayStart = istDayStart(now).getTime();
  const t = due.getTime();
  if (t < todayStart) return "overdue";
  if (t < todayStart + 86400000) return "today";
  if (t < todayStart + 8 * 86400000) return "week";
  return "later";
}

export function parseWorkBlock(v: string | undefined): WorkBlock | "" {
  return WORK_BLOCKS.some((b) => b.key === v) ? (v as WorkBlock) : "";
}
