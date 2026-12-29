"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { PRIMARY } from "@/components/cardholder/page-title";
import { URLS } from "@/lib/const";

export default function CloneProfileButton({
  profileId,
  accessToken,
}: {
  profileId: string;
  accessToken: string;
}) {
  const [busy, setBusy] = useState(false);

  const handleClone = async () => {
    setBusy(true);
    const url = `${
      process.env.NEXT_PUBLIC_CONNECT_API_URL
    }${URLS.multi_profile.clone_a_profile.replace("{profileId}", profileId)}`;

    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        toast.success("Card copied");
        window.location.href = "/profiles";
      } else {
        toast.error(json.message || "We couldn’t copy that card.");
        setBusy(false);
      }
    } catch {
      toast.error("We couldn’t copy that card.");
      setBusy(false);
    }
  };

  return (
    <button className={PRIMARY} onClick={handleClone} disabled={busy}>
      {busy && <Loader2 className="h-4 w-4 animate-spin" />}
      {busy ? "Copying" : "Copy this card"}
    </button>
  );
}
