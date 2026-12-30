"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Download, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  deleteCardInteraction,
  fetchCardInteractionsByDateRange,
  type CardInteraction,
  type ScanType,
} from "@/lib/services/card-interactions";
import { fetchReceivedContactStats } from "@/lib/services/contact";
import { csv, download } from "@/components/cardholder/contacts/export";
import {
  DAY,
  buckets,
  busiest,
  change,
  dateTime,
  lagosDayStart,
  shortDate,
} from "./periods";

const PANEL = "rounded-[20px] border border-white/10 bg-[#131313]";
const GHOST =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-white/28 px-5 text-sm font-medium hover:bg-white/5 disabled:opacity-40";
const TAB =
  "min-h-10 shrink-0 rounded-full border border-white/12 px-4 text-sm font-medium text-[#C9C6BF] hover:bg-white/5 aria-pressed:border-transparent aria-pressed:bg-cp-primary/15 aria-pressed:text-cp-primary";
const FETCH_PAGE = 100;
const MAX_PAGES = 30;
const LIST_PAGE = 10;

type Range = "7" | "30" | "90" | "custom";

interface Loaded {
  start: number;
  end: number;
  items: CardInteraction[];
  capped: boolean;
  /** The period just before, when the plan's history reaches that far. */
  previous: CardInteraction[] | null;
}

async function fetchAll(accessToken: string, start: number, end: number) {
  const items: CardInteraction[] = [];
  let pages = 1;
  for (let page = 1; page <= Math.min(pages, MAX_PAGES); page++) {
    const data = await fetchCardInteractionsByDateRange({
      accessToken,
      startDate: new Date(start).toISOString(),
      endDate: new Date(end).toISOString(),
      page,
      limit: FETCH_PAGE,
    });
    if (!data?.cardInteractions) throw new Error("no data");
    items.push(...data.cardInteractions);
    pages = data.pagination.pages;
  }
  return { items, capped: pages > MAX_PAGES };
}

const regions = new Intl.DisplayNames(["en"], { type: "region" });

function countryName(code?: string | null) {
  if (!code) return "Not known";
  try {
    return regions.of(code) ?? code;
  } catch {
    return code;
  }
}

/** `yyyy-mm-dd` in Lagos, for the date inputs. */
const inputDate = (t: number) => new Date(t + 60 * 60 * 1000).toISOString().slice(0, 10);

export default function AnalyticsScreen({
  accessToken,
  profileId,
  historyDays,
}: {
  accessToken: string;
  profileId?: string;
  /** null = the plan keeps everything; undefined = could not be read */
  historyDays: number | null | undefined;
}) {
  const [range, setRange] = useState<Range>("7");
  const [from, setFrom] = useState(() => inputDate(Date.now() - 13 * DAY));
  const [to, setTo] = useState(() => inputDate(Date.now()));
  const [data, setData] = useState<Loaded | null>(null);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [contacts, setContacts] = useState<number | null>(null);
  const [method, setMethod] = useState<"all" | ScanType>("all");
  const [shown, setShown] = useState(LIST_PAGE);
  const [removing, setRemoving] = useState<string | null>(null);
  const request = useRef(0);

  const load = useCallback(async () => {
    const mine = ++request.current;
    let start: number;
    let end = Date.now();
    if (range === "custom") {
      start = Date.parse(`${from}T00:00:00+01:00`);
      end = Math.min(end, Date.parse(`${to}T23:59:59.999+01:00`));
      if (!(start < end)) return;
    } else {
      // Today and the days before it, from midnight.
      start = lagosDayStart(end - (Number(range) - 1) * DAY);
    }
    const cutoff = historyDays == null ? -Infinity : Date.now() - historyDays * DAY;
    const length = end - start;
    // Without the limit, the earlier period could be silently cut short.
    const compare = historyDays !== undefined && start - length >= cutoff;
    start = Math.max(start, cutoff);
    setLoading(true);
    setFailed(false);
    try {
      const [now, before] = await Promise.all([
        start < end ? fetchAll(accessToken, start, end) : { items: [], capped: false },
        compare ? fetchAll(accessToken, start - length, start - 1) : null,
      ]);
      if (mine !== request.current) return;
      setData({
        start: Math.min(start, end),
        end,
        items: now.items,
        capped: now.capped,
        previous: before && !before.capped ? before.items : null,
      });
      setShown(LIST_PAGE);
    } catch {
      if (mine === request.current) setFailed(true);
    } finally {
      if (mine === request.current) setLoading(false);
    }
  }, [accessToken, historyDays, range, from, to]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!profileId) return;
    fetchReceivedContactStats({ profileId, accessToken })
      .then((s) => setContacts(s?.totalContacts ?? null))
      .catch(() => {});
  }, [profileId, accessToken]);

  async function remove(id: string) {
    if (removing !== id) return setRemoving(id);
    try {
      await deleteCardInteraction({ accessToken, id });
      setData((d) => d && { ...d, items: d.items.filter((i) => i.id !== id) });
      toast.success("Removed");
    } catch {
      toast.error("Could not remove it");
    } finally {
      setRemoving(null);
    }
  }

  const items = data?.items ?? [];
  const count = (list: CardInteraction[], m: ScanType) => list.filter((i) => i.method === m).length;
  const taps = count(items, "TAP");
  const scans = count(items, "SCAN");
  const prev = data?.previous ?? null;
  const bars = data ? buckets(items, data.start, data.end) : [];
  const max = Math.max(1, ...bars.map((b) => b.taps + b.scans));
  const peak = busiest(items);
  const listed = method === "all" ? items : items.filter((i) => i.method === method);

  const devices = [...items.reduce((m, i) => {
    const name = i.deviceType?.trim() || "Unknown";
    return m.set(name, (m.get(name) ?? 0) + 1);
  }, new Map<string, number>())]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  // Shown only once some view has a country; the rest are counted as not known.
  const countries = items.some((i) => i.country)
    ? [...items.reduce((m, i) => {
        const name = countryName(i.country);
        return m.set(name, (m.get(name) ?? 0) + 1);
      }, new Map<string, number>())]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
    : [];

  function report() {
    download(
      `lyncon-analytics-${inputDate(data!.start)}-to-${inputDate(data!.end)}.csv`,
      "text/csv;charset=utf-8",
      csv([
        ["Date and time (Lagos)", "How", "Device", "Came from", "Country"],
        ...items.map((i) => [
          dateTime(i.createdAt),
          i.method === "TAP" ? "NFC tap" : "QR scan",
          i.deviceType,
          i.referrer,
          i.country ? countryName(i.country) : "",
        ]),
      ]),
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-[1180px] flex-col gap-7 px-4 py-5 text-[#F5F3EE] lg:px-8 lg:pb-16 lg:pt-9">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div className="flex min-w-0 flex-col gap-2.5">
          <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#9A9A9A]">Analytics</span>
          <h1 className="text-[28px] font-bold leading-[1.05] tracking-[-0.035em] lg:text-4xl">How your card is doing</h1>
          <p className="max-w-[640px] text-base leading-normal text-[#B8B5AE]">
            When people tapped or scanned your card.
          </p>
        </div>
        <button type="button" className={GHOST} onClick={report} disabled={!items.length || loading}>
          <Download className="h-4 w-4" /> Download report
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {(["7", "30", "90", "custom"] as Range[]).map((r) => (
          <button key={r} type="button" className={TAB} aria-pressed={range === r} onClick={() => setRange(r)}>
            {r === "custom" ? "Custom" : `${r} days`}
          </button>
        ))}
        {range === "custom" && (
          <div className="flex flex-wrap items-center gap-2 text-sm text-[#9A9A9A]">
            <input type="date" aria-label="From" value={from} max={to} onChange={(e) => setFrom(e.target.value)}
              className="min-h-10 rounded-full border border-white/12 bg-[#131313] px-4 text-[#F5F3EE] [color-scheme:dark]" />
            to
            <input type="date" aria-label="To" value={to} min={from} max={inputDate(Date.now())} onChange={(e) => setTo(e.target.value)}
              className="min-h-10 rounded-full border border-white/12 bg-[#131313] px-4 text-[#F5F3EE] [color-scheme:dark]" />
          </div>
        )}
      </div>

      {historyDays != null && (
        <p className="text-sm text-[#9A9A9A]">
          Your plan shows the last {historyDays} days of history.{" "}
          <Link href="/settings/subscription" className="text-cp-primary hover:underline">See plans</Link>
        </p>
      )}

      {failed && (
        <p role="alert" className={`${PANEL} flex flex-wrap items-center justify-between gap-3 p-5 text-sm`}>
          Could not load your analytics.
          <button type="button" className={GHOST} onClick={load}>Try again</button>
        </p>
      )}

      <div aria-busy={loading} className={`flex flex-col gap-7 ${loading ? "opacity-60" : ""}`}>
        <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Tile label="Card views" value={data ? items.length : null} delta={change(items.length, prev?.length ?? null)} />
          <Tile label="NFC taps" value={data ? taps : null} delta={change(taps, prev ? count(prev, "TAP") : null)} />
          <Tile label="QR scans" value={data ? scans : null} delta={change(scans, prev ? count(prev, "SCAN") : null)} />
          <Tile label="Contacts" value={contacts} note={<Link href="/contacts" className="text-cp-primary hover:underline">All time, main card</Link>} />
        </dl>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <section className={`${PANEL} flex flex-col gap-5 p-5`}>
            <h2 className="text-lg font-semibold">
              Views {data && <span className="text-sm font-normal text-[#9A9A9A]">{shortDate(data.start)} – {shortDate(data.end)}</span>}
            </h2>
            <div aria-hidden className="flex h-52 items-end gap-1 sm:gap-2">
              {bars.map((b, i) => (
                <div key={i} tabIndex={-1} className="group relative flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2">
                  <span className="pointer-events-none absolute top-0 z-10 hidden whitespace-nowrap rounded-lg border border-white/12 bg-[#0B0B0B] px-2.5 py-1.5 text-xs group-hover:block group-focus:block">
                    {b.label}: {b.taps} taps, {b.scans} scans
                  </span>
                  {bars.length <= 8 && <span className="text-xs text-[#C9C6BF]">{b.taps + b.scans}</span>}
                  <span
                    className="w-full max-w-10 rounded-t bg-cp-primary group-hover:bg-cp-primary-hover"
                    style={{ height: `${((b.taps + b.scans) / max) * 75}%`, minHeight: b.taps + b.scans ? 4 : 1 }}
                  />
                  <span className="h-4 w-full truncate text-center text-[11px] text-[#9A9A9A]">
                    {bars.length <= 8 || i % 2 === (bars.length - 1) % 2 ? b.label : ""}
                  </span>
                </div>
              ))}
            </div>
            <table className="sr-only">
              <caption>Card views over time</caption>
              <thead><tr><th>Starting</th><th>NFC taps</th><th>QR scans</th></tr></thead>
              <tbody>
                {bars.map((b, i) => (
                  <tr key={i}><td>{b.label}</td><td>{b.taps}</td><td>{b.scans}</td></tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className={`${PANEL} flex flex-col gap-5 p-5`}>
            <h2 className="text-lg font-semibold">How people opened your card</h2>
            <Meter label="NFC tap" value={taps} total={items.length} />
            <Meter label="QR scan" value={scans} total={items.length} />
            {devices.length > 0 && (
              <>
                <h3 className="pt-2 text-sm text-[#9A9A9A]">On what</h3>
                {devices.map(([name, n]) => (
                  <Meter key={name} label={name.charAt(0).toUpperCase() + name.slice(1)} value={n} total={items.length} />
                ))}
              </>
            )}
          </section>
        </div>

        {countries.length > 0 && (
          <section className={`${PANEL} flex flex-col gap-4 p-5`}>
            <h2 className="text-lg font-semibold">Where they were</h2>
            {countries.map(([name, n]) => (
              <Meter key={name} label={name} value={n} total={items.length} />
            ))}
          </section>
        )}

        <dl className="grid gap-3 sm:grid-cols-2">
          <Tile label="Busiest day" value={peak.day} />
          <Tile label="Busiest time" value={peak.time} />
        </dl>

        <section className={`${PANEL} overflow-hidden`}>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 p-5">
            <h2 className="text-lg font-semibold">Recent views</h2>
            <div className="flex gap-1.5">
              {(["all", "TAP", "SCAN"] as const).map((m) => (
                <button key={m} type="button" className={TAB} aria-pressed={method === m}
                  onClick={() => { setMethod(m); setShown(LIST_PAGE); }}>
                  {m === "all" ? "All" : m === "TAP" ? "Taps" : "Scans"}
                </button>
              ))}
            </div>
          </div>
          {listed.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-[#9A9A9A]">
              {loading ? "Loading…" : "Nothing in this period."}
            </p>
          ) : (
            <ul className="divide-y divide-white/8">
              {listed.slice(0, shown).map((i) => (
                <li key={i.id} className="flex items-center justify-between gap-3 px-5 py-3">
                  <span className="min-w-0">
                    <span className="block text-sm font-medium">{i.method === "TAP" ? "NFC tap" : "QR scan"}</span>
                    <span className="block truncate text-xs text-[#9A9A9A]">
                      {[dateTime(i.createdAt), i.deviceType, i.country && countryName(i.country)].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                  <button type="button" onClick={() => remove(i.id)} onBlur={() => setRemoving(null)}
                    aria-label={removing === i.id ? "Confirm removal" : "Remove this view"}
                    className="flex min-h-10 min-w-10 items-center justify-center rounded-full px-3 text-xs text-[#9A9A9A] hover:bg-red-500/10 hover:text-red-400">
                    {removing === i.id ? "Remove?" : <Trash2 className="h-4 w-4" />}
                  </button>
                </li>
              ))}
            </ul>
          )}
          {listed.length > shown && (
            <div className="flex justify-center border-t border-white/10 p-4">
              <button type="button" className={GHOST} onClick={() => setShown(shown + LIST_PAGE)}>Show more</button>
            </div>
          )}
        </section>

        {data?.capped && (
          <p className="text-sm text-[#9A9A9A]">
            Figures cover the latest {MAX_PAGES * FETCH_PAGE} views in this period. Pick a shorter one to see it all.
          </p>
        )}
      </div>
    </main>
  );
}

function Tile({
  label,
  value,
  delta,
  note,
}: {
  label: string;
  value: React.ReactNode;
  delta?: number | null;
  note?: React.ReactNode;
}) {
  return (
    <div className={`${PANEL} flex flex-col gap-2 p-5`}>
      <dt className="text-sm text-[#9A9A9A]">{label}</dt>
      <dd className="text-3xl font-bold tracking-[-0.03em]">{value ?? "—"}</dd>
      {delta != null && (
        <dd className={`text-xs ${delta < 0 ? "text-red-400" : "text-emerald-400"}`}>
          {delta < 0 ? "▼" : "▲"} {Math.abs(delta)}% on the period before
        </dd>
      )}
      {note && <dd className="text-xs">{note}</dd>}
    </div>
  );
}

function Meter({ label, value, total }: { label: string; value: number; total: number }) {
  const percent = total ? Math.round((value / total) * 100) : 0;
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex justify-between text-sm">
        <span>{label}</span>
        <span className="text-[#9A9A9A]">{value} · {percent}%</span>
      </div>
      <div className="h-2 rounded-full bg-white/8">
        <div className="h-full rounded-full bg-cp-primary" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
