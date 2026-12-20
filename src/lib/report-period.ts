// Daily / weekly report periods for the client dashboard.
// Periods follow the client's day in India (Asia/Kolkata), not the
// server's UTC day — a lead at 1am IST belongs to that IST date.
export type ReportRange = "daily" | "weekly" | "monthly";

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Start (00:00 IST) of the IST day containing `now`, as a UTC Date. */
export function istDayStart(now = new Date()): Date {
  const shifted = now.getTime() + IST_OFFSET_MS;
  const dayStartShifted = Math.floor(shifted / DAY_MS) * DAY_MS;
  return new Date(dayStartShifted - IST_OFFSET_MS);
}

export type ReportPeriod = {
  range: ReportRange;
  start: Date;
  end: Date; // exclusive
  prevStart: Date;
  prevEnd: Date; // exclusive, = start
};

/** Daily = today (IST). Weekly = today + previous 6 IST days.
    Monthly = today + previous 29 IST days (rolling 30, so weekly
    totals are always the sum of their dailies). */
export function reportPeriod(range: ReportRange, now = new Date()): ReportPeriod {
  const today = istDayStart(now);
  const days = range === "daily" ? 1 : range === "weekly" ? 7 : 30;
  const start = new Date(today.getTime() - (days - 1) * DAY_MS);
  const end = new Date(today.getTime() + DAY_MS);
  const prevStart = new Date(start.getTime() - days * DAY_MS);
  return { range, start, end, prevStart, prevEnd: start };
}

export const fmtIstDate = (d: Date) =>
  d.toLocaleDateString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    year: "numeric",
  });

export const fmtIstDateTime = (d: Date) =>
  d.toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
