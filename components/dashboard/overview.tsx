import Link from "next/link";
import { Bell, CalendarDays, Check, ChevronRight, MessageSquare, Nfc, Users, Wallet, Wrench } from "lucide-react";
import type { Notification } from "@/lib/services/notification";

function activityIcon(type: string) {
  if (type === "CARD_INTERACTION") return Nfc;
  if (type.startsWith("CONTACT")) return Users;
  if (type.startsWith("WALLET") || type.startsWith("PAYMENT")) return Wallet;
  if (type.startsWith("BOOKING") || type.startsWith("APPOINTMENT") || type.startsWith("MEETING")) return CalendarDays;
  if (type.startsWith("THREAD")) return MessageSquare;
  if (type.startsWith("ARTISAN") || type.startsWith("REVIEW") || type.startsWith("PROMOTION")) return Wrench;
  return Bell;
}

const panel = "rounded-[20px] border border-white/10 bg-[#131313]";

export function StatTiles({ stats }: { stats: { label: string; value: number; note?: string }[] }) {
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {stats.map((s) => (
        <div key={s.label} className={`${panel} flex flex-col gap-2 p-5`}>
          <span className="text-[13px] text-[#9A9A9A]">{s.label}</span>
          <span className="text-[26px] font-bold tracking-tight tabular-nums lg:text-[30px]">{s.value.toLocaleString("en-NG")}</span>
          {s.note && <span className="text-[13px] text-cp-primary">{s.note}</span>}
        </div>
      ))}
    </div>
  );
}

export function WeekChart({ days, note }: { days: { label: string; count: number }[]; note?: string }) {
  const max = Math.max(1, ...days.map((d) => d.count));
  return (
    <section className={`${panel} flex flex-col gap-5 p-6`}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Taps and scans, last 7 days</h2>
        <Link href="/analytics" className="shrink-0 text-sm font-semibold text-cp-primary">View analytics</Link>
      </div>
      <ol className="flex gap-2.5">
        {days.map((d, i) => (
          <li key={d.label} title={`${d.count}`} className="flex flex-1 flex-col items-center gap-2" aria-label={`${d.label}: ${d.count}`}>
            <span className="flex h-[140px] w-full items-end">
              <span
                className={`w-full rounded-t-md rounded-b-sm ${i === days.length - 1 ? "bg-cp-primary" : "bg-cp-primary/35"}`}
                style={{ height: `${Math.max(2, (d.count / max) * 100)}%` }}
              />
            </span>
            <span className="text-xs text-[#9A9A9A]">{d.label}</span>
          </li>
        ))}
      </ol>
      {note && <p className="text-xs text-[#9A9A9A]">{note}</p>}
    </section>
  );
}

export function LatestActivity({ items }: { items: Notification[] }) {
  return (
    <section className={`${panel} min-w-0 p-6`}>
      <div className="mb-1.5 flex items-center justify-between">
        <h2 className="text-lg font-semibold">Latest activity</h2>
        <Link href="/notifications" className="text-sm font-semibold text-cp-primary">See all</Link>
      </div>
      {items.length === 0 && (
        <p className="border-t border-white/8 py-4 text-sm text-[#9A9A9A]">Nothing yet. Share your card and new taps and contacts show here.</p>
      )}
      {items.map((n) => {
        const Icon = activityIcon(n.type);
        return (
        <Link key={n.id} href="/notifications" className="flex items-center justify-between gap-4 border-t border-white/8 py-3.5">
          <span className="flex min-w-0 items-center gap-3.5">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/6">
              <Icon className="size-4 text-cp-primary" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-[15px] font-medium">{n.title}</span>
              <span className="block truncate text-[13px] text-[#9A9A9A]">{n.message}</span>
            </span>
          </span>
          <ChevronRight className="size-4 shrink-0 text-[#9A9A9A]" />
        </Link>
        );
      })}
    </section>
  );
}

export function Checklist({ steps }: { steps: { label: string; href: string; done: boolean }[] }) {
  const done = steps.filter((s) => s.done).length;
  if (done === steps.length) return null;
  return (
    <section className={`${panel} p-6`}>
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Finish your card</h2>
        <span className="text-sm font-semibold text-cp-primary">{done} of {steps.length}</span>
      </div>
      <div className="mt-3.5 mb-1.5 h-1.5 rounded-full bg-[#222]">
        <div className="h-full rounded-full bg-cp-primary" style={{ width: `${(done / steps.length) * 100}%` }} />
      </div>
      {steps.map((s) => (
        <Link key={s.label} href={s.href} className={`flex items-center gap-3 py-2.5 text-[15px] ${s.done ? "text-[#9A9A9A]" : "text-[#F5F3EE]"}`}>
          <span className={`flex size-[22px] shrink-0 items-center justify-center rounded-full ${s.done ? "bg-cp-primary text-cp-on-primary" : "border-[1.5px] border-white/30"}`}>
            {s.done && <Check className="size-3" />}
          </span>
          <span className={s.done ? "line-through" : ""}>{s.label}</span>
        </Link>
      ))}
    </section>
  );
}
