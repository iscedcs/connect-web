"use client";

import { useEffect, useState } from "react";
import ContactCard from "./contact-card";
import ContactViewModal from "./contact-modal";
import {
  fetchReceivedContactStats,
  fetchRecentReceivedContacts,
  searchReceivedContacts,
} from "@/lib/services/contact";
import { Input } from "@/components/ui/input";

export default function ContactsClient({
  data,
  profileId,
  accessToken,
  contactExport,
}: {
  data: any;
  profileId: string;
  accessToken: string;
  contactExport: boolean;
}) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [contacts, setContacts] = useState(data.contacts);
  const [query, setQuery] = useState("");
  const [stats, setStats] = useState<any>(null);
  const [tab, setTab] = useState<"all" | "recent">("all");
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  /**  📊 Load stats once */
  useEffect(() => {
    fetchReceivedContactStats({ profileId, accessToken })
      .then(setStats)
      .catch(() => {});
  }, []);

  /**  🔍 Search */
  useEffect(() => {
    if (!query.trim()) {
      setContacts(data.contacts);
      return;
    }

    const timeout = setTimeout(async () => {
      const res = await searchReceivedContacts({
        profileId,
        accessToken,
        query,
      });
      setContacts(res.contacts);
    }, 300);

    return () => clearTimeout(timeout);
  }, [query]);

  /**🕘 Recent */
  async function loadRecent() {
    const recent = await fetchRecentReceivedContacts({
      profileId,
      accessToken,
    });
    setContacts(recent);
  }

  async function handleExport() {
    if (!contactExport) return;

    setExporting(true);
    setExportError(null);
    try {
      const res = await fetch(
        `/api/profiles/${encodeURIComponent(profileId)}/contact/export`,
        {
          credentials: "include",
          cache: "no-store",
        }
      );

      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.message || "Could not export contacts");
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "contacts.csv";
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (error) {
      setExportError(
        error instanceof Error ? error.message : "Could not export contacts"
      );
      console.error(error);
    } finally {
      setExporting(false);
    }
  }

  return (
    <>
      {stats && (
        <div className="grid grid-cols-2 gap-3 mb-4">
          <Stat label="Total" value={stats.totalContacts} />
          <Stat label="Today" value={stats.todayContacts} />
          <Stat label="This Week" value={stats.thisWeekContacts} />
          <Stat label="With Notes" value={stats.contactsWithNotes} />
        </div>
      )}

      <Input
        placeholder="Search contacts…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="bg-neutral-900 text-white border-white/10 mb-3"
      />

      <div className="flex gap-3 mb-4">
        <button
          onClick={() => {
            setTab("all");
            setContacts(data.contacts);
          }}
          className={tab === "all" ? "font-bold" : "opacity-50"}
        >
          All
        </button>

        <button
          onClick={() => {
            setTab("recent");
            loadRecent();
          }}
          className={tab === "recent" ? "font-bold" : "opacity-50"}
        >
          Recent
        </button>
      </div>

      <div className="space-y-3">
        {contacts.length === 0 ? (
          <p className="text-white/40">No contacts found</p>
        ) : (
          contacts.map((contact: any) => (
            <ContactCard
              key={contact.id}
              contact={contact}
              onClick={() => setActiveId(contact.id)}
            />
          ))
        )}
      </div>

      {activeId && (
        <ContactViewModal
          open
          contactId={activeId}
          profileId={profileId}
          accessToken={accessToken}
          onClose={() => setActiveId(null)}
          onDeleted={() => setActiveId(null)}
        />
      )}

      <div className="mb-3">
        {contactExport ? (
          <button
            type="button"
            onClick={handleExport}
            disabled={exporting}
            className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm font-medium text-white hover:bg-white/10 disabled:opacity-50"
          >
            {exporting ? "Preparing export…" : "Export contacts"}
          </button>
        ) : (
          <div className="rounded-xl border border-amber-400/20 bg-amber-500/10 p-3 text-sm text-amber-200">
            <p className="font-medium">Contact export requires Pro Lite or higher.</p>
            <a
              href="/settings/subscription"
              className="mt-1 inline-block text-xs font-semibold text-amber-300 underline underline-offset-4"
            >
              Upgrade plan
            </a>
          </div>
        )}
        {exportError && (
          <p className="mt-2 text-xs text-red-400">{exportError}</p>
        )}
      </div>
    </>
  );
}
/* Small stat card */
function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="bg-neutral-900 border border-white/10 rounded-xl p-3">
      <p className="text-xs text-white/40">{label}</p>
      <p className="text-lg font-bold text-white">{value}</p>
    </div>
  );
}
