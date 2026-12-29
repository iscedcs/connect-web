"use client";

import Link from "next/link";
import Image from "next/image";
import { Copy } from "lucide-react";
import { toast } from "sonner";
import { getAvatarInitials } from "@/lib/utils";

/** A small picture of the owner's card, with its link. */
export default function CardPreview({
  name,
  position,
  photo,
  slug,
  profileId,
}: {
  name: string;
  position?: string | null;
  photo?: string | null;
  slug?: string | null;
  profileId?: string;
}) {
  const host = (process.env.NEXT_PUBLIC_URL || "").replace(/^https?:\/\//, "").replace(/\/$/, "");

  async function copy() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/p/${slug}`);
      toast.success("Card link copied");
    } catch {
      toast.error("Could not copy the link");
    }
  }

  return (
    <section className="flex flex-col items-center gap-4 rounded-[20px] border border-white/10 bg-[#131313] p-6 text-center">
      <div className="w-[220px] overflow-hidden rounded-[20px] bg-white text-[#0B0B0B]">
        <div className="h-16 bg-gradient-to-br from-[#0C4A6E] to-[#38BDF8]" />
        <div className="-mt-7 flex flex-col items-center gap-1 px-3.5 pb-4">
          <span className="flex size-14 items-center justify-center overflow-hidden rounded-full border-[3px] border-white bg-neutral-200 text-lg font-bold">
            {photo?.startsWith("http") ? (
              <Image src={photo} alt="" width={56} height={56} unoptimized className="size-full object-cover" />
            ) : (
              getAvatarInitials(name)
            )}
          </span>
          <span className="max-w-full truncate font-bold">{name}</span>
          {position && <span className="max-w-full truncate text-xs text-[#5C5C5C]">{position}</span>}
          <span className="mt-1.5 flex h-8 w-full items-center justify-center rounded-full bg-[#0B0B0B] text-xs font-semibold text-white">Save contact</span>
        </div>
      </div>
      {slug && (
        <div className="flex w-full items-center gap-2 rounded-xl border border-white/12 py-1.5 pl-3.5 pr-1.5">
          <span className="min-w-0 flex-1 truncate text-left font-mono text-[13px] text-[#C9C6BF]">{host}/p/{slug}</span>
          <button type="button" onClick={copy} className="flex min-h-9 items-center gap-2 rounded-full border border-white/28 px-3 text-sm font-medium hover:bg-white/5">
            <Copy className="size-3.5" />
            Copy
          </button>
        </div>
      )}
      {profileId && (
        <Link href={`/settings/account/edit/${profileId}`} className="text-sm font-semibold text-cp-primary">
          Edit card
        </Link>
      )}
    </section>
  );
}
