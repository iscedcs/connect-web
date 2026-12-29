"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AtSign, CheckCircle2, Loader2, Lock, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { csrfFetch } from "@/lib/csrf-client";
import PageTitle, { GHOST, PANEL, PRIMARY, Screen } from "@/components/cardholder/page-title";

interface TagHistoryEntry {
  previousTag: string;
  changedAt: string;
}

interface TagChangeStatus {
  tag?: string;
  changeUsed?: boolean;
  changeUsedAt?: string | null;
  /** null when Fiscus couldn't be asked. */
  verified?: boolean | null;
  canChange?: boolean;
}

interface IsceTagSettingsProps {
  currentTag: string | null;
  tagHistory: TagHistoryEntry[];
  /** null when the status couldn't be loaded; isce-auth still decides on save. */
  tagChangeStatus: TagChangeStatus | null;
}

const TAG_REGEX = /^[a-z0-9_-]{3,30}$/;

const day = (iso: string) =>
  new Date(iso).toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Africa/Lagos",
  });

/**
 * The ISCE tag rule (isce-auth): one change ever, and only once the BVN is
 * verified on Fiscus. isce-auth enforces it; this screen only explains it.
 */
export default function IsceTagSettings({ currentTag, tagHistory, tagChangeStatus }: IsceTagSettingsProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [input, setInput] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);

  const status = tagChangeStatus ?? {};
  const used = status.changeUsed === true;
  const needsBvn = !used && status.verified === false;
  const unknown = !used && !needsBvn && (tagChangeStatus === null || status.verified == null);
  const locked = used || needsBvn;

  function validateInput(value: string) {
    const raw = value.startsWith("@") ? value.slice(1) : value;
    if (raw.length === 0) {
      setValidationError(null);
      return null;
    }
    if (raw.length < 3) {
      setValidationError("Use at least 3 characters");
      return null;
    }
    if (raw.length > 30) {
      setValidationError("Use 30 characters or fewer");
      return null;
    }
    if (!TAG_REGEX.test(raw)) {
      setValidationError("Use only lowercase letters, numbers, _ and -");
      return null;
    }
    setValidationError(null);
    return raw;
  }

  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const val = e.target.value.toLowerCase().replace(/\s/g, "");
    setInput(val);
    validateInput(val);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const valid = validateInput(input);
    if (!valid) return;

    startTransition(async () => {
      try {
        const res = await csrfFetch("/api/user/tag", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username: valid }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          toast.error(json?.message ?? "We couldn’t change your ISCE tag.");
          return;
        }
        toast.success("Your ISCE tag is changed");
        router.push("/settings");
        router.refresh();
      } catch {
        toast.error("Something went wrong. Try again.");
      }
    });
  }

  return (
    <Screen narrow>
      <PageTitle
        eyebrow="Account"
        title="ISCE tag"
        text="The @tag people use to find you and pay you across ISCE."
        actions={
          <Link href="/settings" className={GHOST}>
            Back to settings
          </Link>
        }
      />

      <section className={`${PANEL} flex flex-col gap-2 p-5`}>
        <span className="text-sm text-[#9A9A9A]">Your tag</span>
        {currentTag ? (
          <span className="flex flex-wrap items-center gap-2.5">
            <span className="font-mono text-2xl font-bold">{currentTag}</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-cp-success/15 px-2.5 py-0.5 text-xs font-medium text-cp-success">
              <CheckCircle2 className="h-3 w-3" />
              Active
            </span>
          </span>
        ) : (
          <span className="text-sm text-[#9A9A9A]">You don’t have an ISCE tag yet.</span>
        )}
      </section>

      {used && (
        <section className={`${PANEL} flex items-start gap-3 p-5`}>
          <Lock className="mt-0.5 h-5 w-5 shrink-0 text-[#9A9A9A]" />
          <div>
            <p className="text-[15px] font-semibold">Your tag is now fixed</p>
            <p className="mt-1 text-sm text-[#B8B5AE]">
              An ISCE tag can be changed once, and you used that change
              {status.changeUsedAt ? ` on ${day(status.changeUsedAt)}` : ""}.
            </p>
          </div>
        </section>
      )}

      {needsBvn && (
        <section className={`${PANEL} flex flex-wrap items-center justify-between gap-4 p-5`}>
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-cp-primary" />
            <div>
              <p className="text-[15px] font-semibold">Verify your identity first</p>
              <p className="mt-1 text-sm text-[#B8B5AE]">
                You can change your ISCE tag once your BVN is verified.
              </p>
            </div>
          </div>
          <Link href="/bvn" className={PRIMARY}>
            Verify my BVN
          </Link>
        </section>
      )}

      {!locked && (
        <form onSubmit={handleSubmit} className={`${PANEL} flex flex-col gap-3 p-5`}>
          <p className="rounded-xl bg-amber-300/8 px-4 py-3 text-sm text-[#C9C6BF]">
            You can change your ISCE tag only once, so choose carefully.
            {unknown && " We couldn’t check your BVN just now, so we’ll check it when you save."}
          </p>
          <label htmlFor="isce-tag" className="text-sm font-medium">
            New ISCE tag
          </label>
          <div className="relative">
            <AtSign className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
            <input
              id="isce-tag"
              value={input}
              onChange={handleInputChange}
              placeholder="yourtag"
              disabled={isPending}
              maxLength={31}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              className="min-h-11 w-full rounded-xl border border-white/12 bg-white/4 pl-10 pr-4 text-sm placeholder:text-white/30 focus:border-cp-primary/60 focus:outline-none disabled:opacity-50"
            />
          </div>
          {validationError ? (
            <p className="text-sm text-red-300">{validationError}</p>
          ) : (
            <p className="text-sm text-[#9A9A9A]">3 to 30 characters: lowercase letters, numbers, _ and -.</p>
          )}
          <button type="submit" disabled={isPending || !input || !!validationError} className={`${PRIMARY} mt-1`}>
            {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            {isPending ? "Saving" : "Save my ISCE tag"}
          </button>
        </form>
      )}

      {tagHistory.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#9A9A9A]">Earlier tags</h2>
          <ul className={`${PANEL} divide-y divide-white/8 overflow-hidden`}>
            {tagHistory.slice(0, 5).map((entry, i) => (
              <li key={i} className="flex items-center justify-between px-5 py-3.5">
                <span className="font-mono text-sm">@{entry.previousTag}</span>
                <span className="text-sm text-[#9A9A9A]">{day(entry.changedAt)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </Screen>
  );
}
