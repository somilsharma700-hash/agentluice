/* Published-site visitor helpers: WhatsApp deep links, Google Maps
   directions, and "open now" from the owner's free-text timings.
   Pure functions — unit-guarded in scripts/site-visit-test.ts. */

export const waDigits = (raw: string) => (raw || "").replace(/[^0-9]/g, "");

/** Category-aware first message, so the owner sees intent, not "hi". */
export function waMessage(name: string, category: string, service?: string): string {
  const verb =
    category === "Restaurant & Café" ? "book a table"
    : category === "Boutique & Fashion" ? "ask about a piece I saw"
    : category === "Coaching & Classes" ? "join a batch"
    : category === "Gym & Fitness" ? "book a free trial"
    : category === "Clinic & Dental" ? "book an appointment"
    : category === "Home & Local Services" ? "book a visit"
    : "book an appointment";
  const base = service
    ? `Hello ${name}, I found your website and want to enquire about ${service}. Please share the price and available time.`
    : `Hello ${name}, I found your website and want to ${verb}. Please share the available time.`;
  return base;
}

export function waLink(rawNumber: string, name: string, category: string, service?: string): string {
  const digits = waDigits(rawNumber);
  if (!digits) return "";
  return `https://wa.me/${digits}?text=${encodeURIComponent(waMessage(name, category, service))}`;
}

export function offerWaLink(rawNumber: string, name: string, offer: string): string {
  const digits = waDigits(rawNumber);
  if (!digits) return "";
  const text = `Hello ${name}, I saw this offer on your website: "${offer.trim().slice(0, 160)}". I want to claim it — please share the details.`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

/** Google Maps directions to the business (name + address + city query). */
export function directionsLink(name: string, address: string, city: string): string {
  const q = [name, address, city].map((s) => (s || "").trim()).filter(Boolean).join(", ");
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(q)}`;
}

export function mapsEmbedSrc(name: string, address: string, city: string): string {
  const q = [name, address, city].map((s) => (s || "").trim()).filter(Boolean).join(", ");
  return `https://www.google.com/maps?q=${encodeURIComponent(q)}&output=embed`;
}

/* ---------- open-now from free-text timings ---------- */

const DAY_IDX: Record<string, number> = {
  sun: 0, sunday: 0, mon: 1, monday: 1, tue: 2, tues: 2, tuesday: 2,
  wed: 3, wednesday: 3, thu: 4, thur: 4, thurs: 4, thursday: 4,
  fri: 5, friday: 5, sat: 6, saturday: 6,
};
const DAY_RE = /\b(sun(?:day)?|mon(?:day)?|tue(?:s|sday)?|wed(?:nesday)?|thu(?:r|rs|rsday)?|fri(?:day)?|sat(?:urday)?)\b/gi;

function daysInLine(line: string): Set<number> | null {
  const lower = line.toLowerCase();
  if (/\b(every ?day|daily|all days|open all)\b/.test(lower)) return new Set([0, 1, 2, 3, 4, 5, 6]);
  const hits = [...lower.matchAll(DAY_RE)].map((m) => DAY_IDX[m[1]]);
  if (hits.length === 0) return null;
  const days = new Set<number>();
  // "Mon–Sat" / "Mon to Sat" is a range; "Mon, Wed, Fri" is a list.
  const range = /\b(?:sun|mon|tue|wed|thu|fri|sat)[a-z]*\s*(?:–|—|-|\bto\b)\s*(?:sun|mon|tue|wed|thu|fri|sat)/i.test(line);
  if (range && hits.length >= 2) {
    let d = hits[0];
    for (let i = 0; i < 7; i++) { days.add(d); if (d === hits[1]) break; d = (d + 1) % 7; }
  } else hits.forEach((d) => days.add(d));
  return days;
}

type Clock = { h: number; m: number; meridiem: "am" | "pm" | null };
function clocksInLine(line: string): Clock[] {
  const out: Clock[] = [];
  for (const m of line.matchAll(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b/gi)) {
    const h = Number(m[1]);
    if (h > 24) continue;
    out.push({ h, m: Number(m[2] ?? 0), meridiem: (m[3]?.toLowerCase() as "am" | "pm") ?? null });
  }
  return out;
}
const toMinutes = (c: Clock) => {
  let h = c.h % 12;
  if (c.meridiem === "pm") h += 12;
  if (!c.meridiem && c.h >= 12) h = c.h; // 24h style "10:00 – 20:00"
  return h * 60 + c.m;
};

export type OpenState =
  | { state: "open"; closesAt: string }
  | { state: "closed"; opensAt?: string }
  | { state: "unknown" };

const fmt = (mins: number) => {
  const h24 = Math.floor(mins / 60) % 24, m = mins % 60;
  const suffix = h24 >= 12 ? "pm" : "am";
  const h = h24 % 12 === 0 ? 12 : h24 % 12;
  return m ? `${h}:${String(m).padStart(2, "0")} ${suffix}` : `${h} ${suffix}`;
};

/** Parse owner timing lines ("Mon–Sat · 10 am – 8 pm") for a given
    weekday (0=Sun) and minutes-since-midnight in the business timezone. */
export function openStateAt(lines: string[], weekday: number, minutes: number): OpenState {
  let sawSchedule = false;
  let nextOpen: number | undefined;
  for (const line of lines) {
    const days = daysInLine(line);
    const clocks = clocksInLine(line);
    if (/\bclosed\b/i.test(line)) {
      if (days?.has(weekday)) sawSchedule = true;
      continue;
    }
    if (clocks.length < 2) continue;
    if (days && !days.has(weekday)) continue;
    // No day named = applies every day.
    sawSchedule = true;
    const [a, b] = clocks;
    // "5–6 pm": start inherits pm, unless that makes start >= end
    // ("11–6 pm" means 11 am – 6 pm).
    if (!a.meridiem && b.meridiem) {
      a.meridiem = b.meridiem;
      if (toMinutes(a) >= toMinutes(b)) a.meridiem = a.meridiem === "pm" ? "am" : "pm";
    }
    const start = toMinutes(a), end = toMinutes(b);
    if (end <= start) continue; // overnight/odd ranges: do not guess
    if (minutes >= start && minutes < end) return { state: "open", closesAt: fmt(end) };
    if (minutes < start && (nextOpen === undefined || start < nextOpen)) nextOpen = start;
  }
  if (!sawSchedule) return { state: "unknown" };
  return { state: "closed", opensAt: nextOpen !== undefined ? fmt(nextOpen) : undefined };
}

/** Current weekday/minutes in Asia/Kolkata (businesses are India-local). */
export function istNow(now = new Date()): { weekday: number; minutes: number } {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false,
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const weekday = DAY_IDX[get("weekday").toLowerCase().slice(0, 3)] ?? 0;
  const hour = Number(get("hour")) % 24;
  return { weekday, minutes: hour * 60 + Number(get("minute")) };
}

export function openStateNow(lines: string[], now = new Date()): OpenState {
  const { weekday, minutes } = istNow(now);
  return openStateAt(lines, weekday, minutes);
}
