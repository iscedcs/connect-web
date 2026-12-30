"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronRight, Download, Search } from "lucide-react";
import { toast } from "sonner";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  deleteReceivedContact,
  exportReceivedContacts,
  fetchReceivedContacts,
  fetchReceivedContactStats,
  searchReceivedContacts,
} from "@/lib/services/contact";
import {
  contactName,
  csv,
  download,
  vcard,
  whatsappNumber,
  type ReceivedContact,
} from "./export";
import AddContact from "./add-contact";

const PANEL = "rounded-[20px] border border-white/10 bg-[#131313]";
const PRIMARY =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-cp-primary px-5 text-sm font-semibold text-cp-on-primary hover:bg-cp-primary-hover disabled:opacity-50";
const GHOST =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-white/28 px-5 text-sm font-medium hover:bg-white/5 disabled:opacity-40";
const COLUMNS =
  "lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(0,1.2fr)_minmax(0,1.5fr)_110px_90px_20px] lg:items-center lg:gap-4";
const PAGE_SIZE = 20;

const day = (iso: string) =>
  new Date(iso).toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Africa/Lagos",
  });

interface Stats {
  totalContacts: number;
  thisWeekContacts: number;
  contactsWithEmail: number;
  contactsWithNotes: number;
}

interface Page {
  contacts: ReceivedContact[];
  pagination: { page: number; total: number; pages: number };
}

function Avatar({ contact }: { contact: ReceivedContact }) {
  const photo = contact.contactProfile?.profilePhoto;
  return (
    <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white/8 text-sm font-semibold text-[#C9C6BF]">
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photo} alt="" className="h-full w-full object-cover" />
      ) : (
        contactName(contact).charAt(0).toUpperCase()
      )}
    </span>
  );
}

export default function ContactsScreen({
  initial,
  profileId,
  accessToken,
  exportAllowed,
}: {
  initial: Page | null;
  profileId: string;
  accessToken: string;
  /** false on a plan without contact export; undefined when the plan couldn't be read. */
  exportAllowed?: boolean;
}) {
  const [data, setData] = useState<Page | null>(initial);
  const [stats, setStats] = useState<Stats | null>(null);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState<ReceivedContact | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [locked, setLocked] = useState(exportAllowed === false);
  const request = useRef(0);
  const first = useRef(true);

  const load = useCallback(
    async (p: number, q: string) => {
      const mine = ++request.current;
      setLoading(true);
      try {
        const args = { profileId, accessToken, page: p, limit: PAGE_SIZE };
        const next = q
          ? await searchReceivedContacts({ ...args, query: q })
          : await fetchReceivedContacts(args);
        if (mine !== request.current) return;
        if (!next?.contacts) throw new Error("no data");
        setData(next);
      } catch {
        if (mine === request.current) toast.error("Could not load your contacts");
      } finally {
        if (mine === request.current) setLoading(false);
      }
    },
    [profileId, accessToken],
  );

  const loadStats = useCallback(() => {
    fetchReceivedContactStats({ profileId, accessToken })
      .then(setStats)
      .catch(() => {});
  }, [profileId, accessToken]);

  useEffect(loadStats, [loadStats]);

  useEffect(() => {
    // The server already sent the first page.
    if (first.current) {
      first.current = false;
      if (initial) return;
    }
    const timer = setTimeout(() => load(page, query.trim()), query ? 300 : 0);
    return () => clearTimeout(timer);
  }, [page, query, load, initial]);

  async function exportCsv() {
    setBusy(true);
    try {
      const rows = await exportReceivedContacts({ profileId, accessToken });
      download(
        "lyncon-contacts.csv",
        "text/csv;charset=utf-8",
        csv([
          ["First name", "Last name", "Phone", "Email", "Note", "Shared on"],
          ...rows.map((c) => [
            c.firstName,
            c.lastName,
            c.phone,
            c.email,
            c.note,
            day(c.createdAt),
          ]),
        ]),
      );
    } catch (err: any) {
      if (err?.response?.status === 403) setLocked(true);
      else toast.error("Could not export your contacts");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!open) return;
    setBusy(true);
    try {
      await deleteReceivedContact({ profileId, accessToken, id: open.id });
      toast.success("Contact deleted");
      setOpen(null);
      // Don't leave the person on a page that no longer exists.
      if (data?.contacts.length === 1 && page > 1) setPage(page - 1);
      else load(page, query.trim());
      loadStats();
    } catch {
      toast.error("Could not delete this contact");
    } finally {
      setBusy(false);
    }
  }

  const contacts = data?.contacts ?? [];
  const pages = data?.pagination.pages ?? 1;

  return (
    <main className="mx-auto flex w-full max-w-[1180px] flex-col gap-7 px-4 py-5 text-[#F5F3EE] lg:px-8 lg:pb-16 lg:pt-9">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div className="flex min-w-0 flex-col gap-2.5">
          <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#9A9A9A]">People</span>
          <h1 className="text-[28px] font-bold leading-[1.05] tracking-[-0.035em] lg:text-4xl">Contacts</h1>
          <p className="max-w-[640px] text-base leading-normal text-[#B8B5AE]">
            People who shared their details with you from your card.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <AddContact
            profileId={profileId}
            accessToken={accessToken}
            className={PRIMARY}
            onAdded={() => {
              setQuery("");
              setPage(1);
              load(1, "");
              loadStats();
            }}
          />
          <button type="button" className={GHOST} onClick={exportCsv} disabled={busy || locked || !stats?.totalContacts}>
            <Download className="h-4 w-4" /> Export CSV
          </button>
        </div>
      </div>

      {locked && (
        <p role="status" className={`${PANEL} flex flex-wrap items-center justify-between gap-3 p-5 text-sm text-[#C9C6BF]`}>
          Exporting your contacts needs Pro Lite or higher.
          <Link href="/settings/subscription" className={PRIMARY}>See plans</Link>
        </p>
      )}

      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          ["All contacts", stats?.totalContacts],
          ["Last 7 days", stats?.thisWeekContacts],
          ["With email", stats?.contactsWithEmail],
          ["With notes", stats?.contactsWithNotes],
        ].map(([label, value]) => (
          <div key={label as string} className={`${PANEL} flex flex-col gap-2 p-5`}>
            <dt className="text-sm text-[#9A9A9A]">{label}</dt>
            <dd className="text-3xl font-bold tracking-[-0.03em]">{value ?? "—"}</dd>
          </div>
        ))}
      </dl>

      <label className="flex min-h-12 items-center gap-3 rounded-full border border-white/12 bg-[#131313] px-5 focus-within:border-cp-primary">
        <Search className="h-4 w-4 shrink-0 text-[#9A9A9A]" />
        <span className="sr-only">Search contacts</span>
        <input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setPage(1);
          }}
          placeholder="Search by name, email, phone or note"
          className="w-full bg-transparent text-sm outline-none placeholder:text-[#9A9A9A]"
        />
      </label>

      <section className={`${PANEL} overflow-hidden`} aria-busy={loading}>
        <div className={`hidden border-b border-white/10 px-5 py-3 font-mono text-[11px] uppercase tracking-[0.14em] text-[#9A9A9A] ${COLUMNS}`}>
          <span>Name</span>
          <span>Phone</span>
          <span>Email</span>
          <span>Type</span>
          <span>When</span>
          <span />
        </div>
        {contacts.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-[#9A9A9A]">
            {loading
              ? "Loading…"
              : query
                ? "No contacts match that search."
                : "No contacts yet. When someone shares their details from your card, they show up here."}
          </p>
        ) : (
          <ul className={`divide-y divide-white/8 ${loading ? "opacity-60" : ""}`}>
            {contacts.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => {
                    setConfirming(false);
                    setOpen(c);
                  }}
                  className={`flex w-full items-center gap-3 px-5 py-4 text-left hover:bg-white/4 ${COLUMNS}`}
                >
                  <span className="flex min-w-0 flex-1 items-center gap-3">
                    <Avatar contact={c} />
                    <span className="flex min-w-0 flex-col">
                      <span className="truncate text-sm font-semibold">{contactName(c)}</span>
                      <span className="truncate text-xs text-[#9A9A9A]">
                        <span className="lg:hidden">{c.phone || c.email || c.note}</span>
                        <span className="hidden lg:inline">{c.note || c.contactProfile?.position}</span>
                      </span>
                    </span>
                  </span>
                  <span className="hidden truncate text-sm text-[#C9C6BF] lg:block">{c.phone || "—"}</span>
                  <span className="hidden truncate text-sm text-[#C9C6BF] lg:block">{c.email || "—"}</span>
                  <span className="hidden lg:block">
                    <span className="rounded-full border border-white/12 px-2.5 py-1 text-xs text-[#C9C6BF]">
                      {c.source === "ADDED_BY_OWNER" ? "Added by you" : c.contactProfile ? "On LYNCON" : "Guest"}
                    </span>
                  </span>
                  <span className="hidden text-sm text-[#9A9A9A] lg:block">{day(c.createdAt)}</span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-[#9A9A9A]" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {pages > 1 && (
        <div className="flex items-center justify-between gap-3">
          <button type="button" className={GHOST} disabled={page <= 1 || loading} onClick={() => setPage(page - 1)}>
            Previous
          </button>
          <span className="text-sm text-[#9A9A9A]">Page {page} of {pages}</span>
          <button type="button" className={GHOST} disabled={page >= pages || loading} onClick={() => setPage(page + 1)}>
            Next
          </button>
        </div>
      )}

      <Sheet open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        <SheetContent className="w-full gap-0 overflow-y-auto border-white/10 bg-[#131313] p-6 text-[#F5F3EE] sm:max-w-[400px]">
          {open && (
            <div className="flex flex-col gap-5 pt-6">
              <div className="flex items-center gap-3">
                <Avatar contact={open} />
                <div className="min-w-0">
                  <SheetTitle className="truncate text-xl font-bold text-[#F5F3EE]">{contactName(open)}</SheetTitle>
                  <SheetDescription className="text-sm text-[#9A9A9A]">
                    {open.source === "ADDED_BY_OWNER"
                      ? "Added by you"
                      : `${open.contactProfile ? "On LYNCON" : "Guest"} · shared`}{" "}
                    {day(open.createdAt)}
                  </SheetDescription>
                </div>
              </div>
              <dl className="flex flex-col gap-3 text-sm">
                {[
                  ["Phone", open.phone],
                  ["Email", open.email],
                  ["Role", open.contactProfile?.position],
                  ["Location", open.contactProfile?.location],
                  ["Note", open.note],
                ]
                  .filter(([, v]) => v)
                  .map(([label, v]) => (
                    <div key={label as string}>
                      <dt className="text-[#9A9A9A]">{label}</dt>
                      <dd className="break-words">{v}</dd>
                    </div>
                  ))}
              </dl>
              <div className="flex flex-col gap-2.5">
                {open.phone && (
                  <>
                    <a href={`tel:${open.phone}`} className={PRIMARY}>Call</a>
                    <a href={`https://wa.me/${whatsappNumber(open.phone)}`} target="_blank" rel="noreferrer" className={GHOST}>
                      WhatsApp
                    </a>
                  </>
                )}
                {open.email && <a href={`mailto:${open.email}`} className={GHOST}>Email</a>}
                <button type="button" className={GHOST} onClick={() => download(`${contactName(open)}.vcf`, "text/vcard", vcard(open))}>
                  Save to phone
                </button>
                {open.contactProfile?.slug && (
                  <Link href={`/p/${open.contactProfile.slug}`} className={GHOST}>View their card</Link>
                )}
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => (confirming ? remove() : setConfirming(true))}
                  className="min-h-11 rounded-full text-sm font-medium text-red-400 hover:bg-red-500/10 disabled:opacity-50"
                >
                  {busy ? "Deleting…" : confirming ? "Tap again to delete" : "Delete contact"}
                </button>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </main>
  );
}
