"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { useState } from "react";
import { navGroups } from "../nav-config";

/** Jumps to a signed-in page by name. It does not search your content. */
export default function PageSearch({ slug }: { slug?: string | null }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const matches = q
    ? navGroups(slug).flatMap((g) => g.items).filter((i) => !i.external && i.label.toLowerCase().includes(q))
    : [];

  return (
    <div className="relative">
      <label className="flex h-10 w-[260px] items-center gap-2 rounded-full border border-white/12 px-3 text-[#9A9A9A] focus-within:border-cp-primary">
        <Search className="size-4 shrink-0" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape") setQuery("");
            if (e.key === "Enter" && matches[0]) {
              setQuery("");
              router.push(matches[0].href);
            }
          }}
          placeholder="Search pages"
          aria-label="Search pages"
          className="w-full bg-transparent text-sm text-[#F5F3EE] outline-none"
        />
      </label>
      {q && (
        <div className="absolute right-0 top-12 z-50 w-[260px] rounded-2xl border border-white/12 bg-[#131313] p-1.5 shadow-2xl">
          {matches.length === 0 && <p className="px-3 py-2 text-sm text-[#9A9A9A]">No page by that name.</p>}
          {matches.map((item) => (
            <Link key={item.label} href={item.href} onClick={() => setQuery("")} className="flex min-h-10 items-center gap-3 rounded-[10px] px-3 text-sm text-[#F5F3EE] hover:bg-white/5">
              <item.icon className="size-4" />
              {item.label}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
