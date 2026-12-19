import Link from "next/link";
import { AlertTriangle, UserRound } from "lucide-react";
import { resolveCardTheme } from "@/lib/public-card/theme";
import { classicDisplay } from "./fonts";
import type { PublicProfileLookupReason } from "@/lib/services/public-profile";

function Shell({ icon, title, text, children }: { icon: React.ReactNode; title: string; text: string; children: React.ReactNode }) {
  const { vars } = resolveCardTheme(null, "classic");
  return (
    <main style={vars} className={`${classicDisplay.variable} flex min-h-screen items-center justify-center bg-[var(--c-bg)] px-6 text-[var(--c-tx)]`}>
      <div className="w-full max-w-md text-center">
        <div aria-hidden className="mx-auto mb-5 flex h-[76px] w-[76px] items-center justify-center rounded-full border border-[var(--c-bd)] bg-[var(--c-surf)] text-[var(--c-ac)]">
          {icon}
        </div>
        <h1 className="font-[family-name:var(--font-card-display)] text-2xl font-bold leading-tight">{title}</h1>
        <p className="mb-6 mt-3 text-[15px] leading-relaxed text-[var(--c-mu)]">{text}</p>
        {children}
      </div>
    </main>
  );
}

const solid = "inline-flex h-[52px] items-center justify-center rounded-2xl bg-[var(--c-ac)] px-7 text-base font-bold text-[var(--c-on)]";
const ghost = "inline-flex h-12 items-center justify-center rounded-[14px] border border-[var(--c-bd)] px-6 text-[15px] font-semibold";

export function ProfileNotFound() {
  return (
    <Shell icon={<UserRound className="h-8 w-8" />} title="Profile not found" text="The profile you are looking for does not exist or may have been removed.">
      <Link href="/" className={solid}>Back to home</Link>
    </Shell>
  );
}

export function CardNotAvailable({ reason }: { reason: PublicProfileLookupReason }) {
  const missing = reason === "device_not_found";
  return (
    <Shell
      icon={missing ? <AlertTriangle className="h-8 w-8" /> : <UserRound className="h-8 w-8" />}
      title={missing ? "This card is not registered" : "This card has no profile yet"}
      text={
        missing
          ? "The card you tapped is not on the ISCE system. If it is yours, check the code printed on it."
          : "The owner has not set it up yet. Check again soon."
      }
    >
      <div className="flex flex-col items-center gap-3">
        {missing && (
          <a href="https://isce.tech/store" target="_blank" rel="noopener noreferrer" className={solid}>Get an ISCE card</a>
        )}
        <Link href="/" className={missing ? ghost : solid}>Back to home</Link>
      </div>
    </Shell>
  );
}
