"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { GHOST, PANEL } from "@/components/cardholder/page-title";
import { toast } from "sonner";
import { URLS } from "@/lib/const";
import { useRouter } from "next/navigation";

interface Profile {
  id: string;
  name: string;
  position: string;
  profilePhoto?: string | null;
  is_default: boolean;
}

export default function DeletedProfileList({
  profiles,
  accessToken,
}: {
  profiles: Profile[];
  accessToken: string;
}) {
  const router = useRouter();
  const [list, setList] = useState(profiles);

  // Track loading per profile
  const [loadingId, setLoadingId] = useState<string | null>(null);

  async function restoreProfile(id: string) {
    if (loadingId) return;
    setLoadingId(id);

    try {
      const url = `${
        process.env.NEXT_PUBLIC_CONNECT_API_URL
      }${URLS.multi_profile.restore_one.replace("{profileId}", id)}`;

      const res = await fetch(url, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${accessToken}` },
      });

      const json = await res.json();

      if (res.ok) {
        toast.success("Card restored");
        setList(list.filter((p) => p.id !== id));

        router.push("/profiles");
      } else {
        toast.error(json.message);
      }
    } finally {
      setLoadingId(null);
    }
  }

  return list.length === 0 ? (
    <div className={`${PANEL} px-6 py-12 text-center text-sm text-[#9A9A9A]`}>
      You have no deleted cards.
    </div>
  ) : (
    <ul className={`${PANEL} divide-y divide-white/8 overflow-hidden`}>
      {list.map((profile) => (
        <li key={profile.id} className="flex items-center gap-4 px-5 py-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white/8 text-sm font-semibold text-[#C9C6BF]">
            {profile.profilePhoto ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={profile.profilePhoto} alt="" className="h-full w-full object-cover" />
            ) : (
              profile.name.charAt(0).toUpperCase()
            )}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[15px] font-medium">{profile.name}</span>
            {profile.position && <span className="block truncate text-sm text-[#9A9A9A]">{profile.position}</span>}
          </span>
          <button
            onClick={() => restoreProfile(profile.id)}
            disabled={loadingId === profile.id}
            className={GHOST}>
            {loadingId === profile.id ? <Loader2 className="h-4 w-4 animate-spin" /> : "Restore"}
          </button>
        </li>
      ))}
    </ul>
  );
}
