"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Layers, Plus, Trash2 } from "lucide-react";
import { URLS } from "@/lib/const";
import { isUnlimited, type LimitValue } from "@/lib/types/subscription";
import ProfileCard, { type Profile } from "./profile-card";

const PANEL = "rounded-[20px] border border-white/10 bg-[#131313]";
const PILL =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold";

export default function ProfileList({
  profiles,
  accessToken,
  cardLimit,
  planName,
  tag,
  bindings,
}: {
  profiles: Profile[];
  accessToken: string;
  cardLimit?: LimitValue;
  planName?: string;
  tag: string | null;
  /** Missing when the API call failed; the cards then say nothing about devices. */
  bindings?: { profileId: string }[];
}) {
  const router = useRouter();
  const [list, setList] = useState<Profile[]>(profiles);

  async function refresh() {
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_CONNECT_API_URL}${URLS.multi_profile.all}`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
    );

    const json = await res.json();
    setList(json.data?.profiles || []);
    // The card switcher in the menu reads the same list.
    router.refresh();
  }

  const count = list.length;
  // Without a number from the API, say how many there are and nothing more.
  const limited = cardLimit !== undefined && !isUnlimited(cardLimit);
  const usage = limited
    ? `You are using ${count} of ${cardLimit} ${cardLimit === 1 ? "card" : "cards"}`
    : `You have ${count} ${count === 1 ? "card" : "cards"}`;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div className="flex min-w-0 flex-col gap-2.5">
          <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#9A9A9A]">My cards</span>
          <h1 className="text-[28px] font-bold leading-[1.05] tracking-[-0.035em] lg:text-4xl">Your cards</h1>
          <p className="max-w-[640px] text-base leading-normal text-[#B8B5AE]">
            Keep separate cards for different sides of your work. Each one has its own link.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link href="/settings/account/create" className={`${PILL} bg-cp-primary text-cp-on-primary hover:bg-cp-primary-hover`}>
            <Plus className="size-4" />
            Make a new card
          </Link>
          <Link href="/settings/account/deleted" className={`${PILL} border border-white/28 hover:bg-white/5`}>
            <Trash2 className="size-4" />
            Deleted cards
          </Link>
        </div>
      </div>

      {count > 0 && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {list.map((profile, index) => (
            <ProfileCard
              key={profile.id}
              profile={profile}
              index={index}
              devices={bindings?.filter((b) => b.profileId === profile.id).length}
              accessToken={accessToken}
              onUpdated={refresh}
            />
          ))}
        </div>
      )}

      <div className={`${PANEL} flex flex-wrap items-center justify-between gap-4 px-6 py-5`}>
        <span className="flex items-center gap-3 text-[#C9C6BF]">
          <Layers className="size-5 shrink-0" />
          {usage}
          {planName ? ` on ${planName}` : ""}.
        </span>
        <Link href="/settings/subscription" className="text-sm font-semibold text-cp-primary">
          Compare plans
        </Link>
      </div>

      <div className={`${PANEL} flex flex-wrap items-center justify-between gap-4 px-6 py-5`}>
        <span className="flex min-w-0 flex-col gap-1">
          <span className="break-all font-semibold">{tag ? `Your ISCE tag: @${tag}` : "Your ISCE tag"}</span>
          <span className="text-sm text-[#9A9A9A]">People use it to find you and send money across ISCE apps.</span>
        </span>
        <Link href="/settings/account/tag" className={`${PILL} border border-white/28 hover:bg-white/5`}>
          {tag ? "Change tag" : "Manage tag"}
        </Link>
      </div>
    </>
  );
}
