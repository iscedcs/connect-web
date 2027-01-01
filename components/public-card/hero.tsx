import Image from "next/image";
import { BadgeCheck, MapPin } from "lucide-react";
import { COVER_PHOTOS } from "@/lib/const";
import { roleLine } from "@/lib/public-card/role-line";

function hashCode(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

function initials(name: string) {
  return (
    (name || "?")
      .split(" ")
      .map((n) => n[0])
      .filter(Boolean)
      .slice(0, 2)
      .join("")
      .toUpperCase() || "?"
  );
}

const isUrl = (v?: string) => Boolean(v && (v.startsWith("http") || v.startsWith("/")));

function Verified() {
  return (
    <span
      role="img"
      aria-label="Verified"
      className="ml-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-[var(--c-ac)] align-middle text-[var(--c-on)]"
    >
      <BadgeCheck className="h-3 w-3" strokeWidth={3} />
    </span>
  );
}

/** Classic: cover, round photo, clean header. */
export function ClassicHero({ profile, seed }: { profile: any; seed: string }) {
  const cover = isUrl(profile.coverPhoto)
    ? profile.coverPhoto
    : COVER_PHOTOS[hashCode(seed) % COVER_PHOTOS.length];
  return (
    <header>
      <div className="relative h-48 w-full overflow-hidden md:h-60">
        <Image src={cover} alt="" width={1440} height={240} unoptimized priority className="h-full w-full object-cover" />
        <div aria-hidden className="absolute inset-0 bg-[linear-gradient(150deg,color-mix(in_srgb,var(--c-ac)_55%,transparent),transparent_60%)]" />
        <div aria-hidden className="absolute inset-0 bg-[linear-gradient(180deg,transparent_40%,var(--c-bg)_100%)]" />
      </div>
      <div className="relative -mt-14 px-5">
        <div className="h-24 w-24 rounded-full bg-[linear-gradient(145deg,var(--c-ac),color-mix(in_srgb,var(--c-ac)_20%,transparent))] p-[3px]">
          {isUrl(profile.profilePhoto) ? (
            <Image
              src={profile.profilePhoto}
              alt={profile.name}
              width={96}
              height={96}
              unoptimized
              className="h-full w-full rounded-full border-[3px] border-[var(--c-bg)] object-cover"
            />
          ) : (
            <span className="flex h-full w-full items-center justify-center rounded-full border-[3px] border-[var(--c-bg)] bg-[var(--c-surf2)] text-2xl font-bold">
              {initials(profile.name)}
            </span>
          )}
        </div>
        <h1 className="mt-3.5 font-[family-name:var(--font-card-display)] text-[30px] font-extrabold leading-[1.1] tracking-tight">
          {profile.name}
          {profile.verifiedBadge && <Verified />}
        </h1>
        {roleLine(profile) && (
          <p className="mt-1.5 text-[15px] font-medium text-[var(--c-mu)]">{roleLine(profile)}</p>
        )}
        {profile.location && (
          <p className="mt-1.5 flex items-center gap-1.5 text-[13px] text-[var(--c-fa)]">
            <MapPin className="h-3.5 w-3.5" aria-hidden />
            {profile.location}
          </p>
        )}
        {profile.bio && (
          <p className="mt-3 max-w-[340px] text-sm leading-relaxed text-[var(--c-mu)]">{profile.bio}</p>
        )}
      </div>
    </header>
  );
}

/** Spotlight: the photo fills the top, name over it. */
export function SpotlightHero({ profile, isArtisan }: { profile: any; isArtisan: boolean }) {
  const photo = isUrl(profile.profilePhoto) ? profile.profilePhoto : null;
  const parts = String(profile.name || "").trim().split(/\s+/);
  const firstLine = parts.length > 1 ? parts.slice(0, -1).join(" ") : parts[0];
  const lastLine = parts.length > 1 ? parts[parts.length - 1] : "";
  return (
    <header>
      <div className="relative h-[440px] w-full overflow-hidden bg-[radial-gradient(120%_90%_at_50%_20%,#6a5238_0%,#2b2017_55%,#120d09_100%)]">
        {photo ? (
          <Image src={photo} alt={profile.name} width={900} height={900} unoptimized priority className="absolute inset-0 h-full w-full object-cover object-top" />
        ) : (
          <span aria-hidden className="absolute left-1/2 top-24 -translate-x-1/2 font-[family-name:var(--font-card-display)] text-[120px] font-bold text-white/25">
            {initials(profile.name)}
          </span>
        )}
        <div aria-hidden className="absolute inset-0 bg-[linear-gradient(180deg,rgba(13,11,9,.35)_0%,rgba(13,11,9,0)_30%,rgba(13,11,9,.55)_65%,var(--c-bg)_100%)]" />
        <div className="absolute inset-x-5 top-4 flex items-center justify-between text-white">
          <span className="font-[family-name:var(--font-card-display)] text-[15px] font-bold tracking-wider">LYNCON</span>
          {profile.verifiedBadge && (
            <span className="flex h-8 items-center gap-1.5 rounded-full border border-white/20 bg-black/40 px-3 text-xs font-semibold backdrop-blur">
              <BadgeCheck className="h-3 w-3 text-[var(--c-ac)]" strokeWidth={3} /> Verified
            </span>
          )}
        </div>
        <div className="absolute inset-x-5 bottom-[18px]">
          <h1 className="font-[family-name:var(--font-card-display)] text-[38px] font-bold leading-[1.02] tracking-tight text-[var(--c-tx)]">
            {firstLine}
            {lastLine && (<><br />{lastLine}</>)}
          </h1>
          {roleLine(profile) && <p className="mt-2.5 text-base font-medium text-[var(--c-mu)]">{roleLine(profile)}</p>}
          <div className="mt-2.5 flex flex-wrap gap-2">
            {profile.location && (
              <span className="inline-flex h-[30px] items-center gap-1.5 rounded-full border border-[var(--c-bd)] bg-white/10 px-3 text-[12.5px] font-semibold text-[var(--c-tx)] backdrop-blur">
                <MapPin className="h-3 w-3" aria-hidden /> {profile.location}
              </span>
            )}
            {isArtisan && (
              <span className="inline-flex h-[30px] items-center rounded-full bg-[var(--c-ac)] px-3 text-xs font-bold tracking-wider text-[var(--c-on)]">
                PRO ARTISAN
              </span>
            )}
          </div>
        </div>
      </div>
      {profile.bio && (
        <p className="px-5 pt-1 text-[15px] leading-relaxed text-[var(--c-mu)]">{profile.bio}</p>
      )}
    </header>
  );
}
