import type { CardInteraction } from "@/lib/services/card-interactions";

export const DAY = 24 * 60 * 60 * 1000;
const ZONE = "Africa/Lagos";
// Lagos is UTC+1 all year.
const OFFSET = 60 * 60 * 1000;

/** Midnight in Lagos at the start of the day holding `t`. */
export function lagosDayStart(t: number): number {
  return Math.floor((t + OFFSET) / DAY) * DAY - OFFSET;
}

export const shortDate = (t: number) =>
  new Date(t).toLocaleDateString("en-NG", { day: "numeric", month: "short", timeZone: ZONE });

export const dateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-NG", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: ZONE,
  });

export interface Bucket {
  label: string;
  taps: number;
  scans: number;
}

/**
 * One bar per day for up to two weeks, one per week for longer. Weeks count
 * back from the last day, so only the first bar can be a short week.
 */
export function buckets(items: CardInteraction[], start: number, end: number): Bucket[] {
  const first = lagosDayStart(start);
  const last = lagosDayStart(end);
  const days = Math.round((last - first) / DAY) + 1;
  const size = days <= 14 ? 1 : 7;
  const count = Math.ceil(days / size);
  const out: Bucket[] = Array.from({ length: count }, (_, i) => {
    const from = last + DAY - (count - i) * size * DAY;
    return { label: shortDate(Math.max(from, first)), taps: 0, scans: 0 };
  });
  for (const item of items) {
    const ago = Math.round((last - lagosDayStart(Date.parse(item.createdAt))) / DAY);
    const bucket = out[count - 1 - Math.floor(ago / size)];
    if (!bucket) continue;
    if (item.method === "TAP") bucket.taps++;
    else bucket.scans++;
  }
  return out;
}

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function top(values: number[]): number | null {
  const counts = new Map<number, number>();
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
}

export function busiest(items: CardInteraction[]) {
  const local = items.map((i) => new Date(Date.parse(i.createdAt) + OFFSET));
  const weekday = top(local.map((d) => d.getUTCDay()));
  const hour = top(local.map((d) => d.getUTCHours()));
  const clock = (h: number) => `${h % 12 || 12}${h < 12 ? "am" : "pm"}`;
  return {
    day: weekday === null ? null : WEEKDAYS[weekday],
    time: hour === null ? null : `${clock(hour)} – ${clock((hour + 1) % 24)}`,
  };
}

/** How far up or down on the period before; null when there is nothing to compare. */
export function change(now: number, before: number | null): number | null {
  if (before === null || before === 0) return null;
  return Math.round(((now - before) / before) * 100);
}
