import Image from "next/image";
import { BadgeCheck, MapPin } from "lucide-react";
import type { ThemedStyle } from "@/lib/public-card/theme";
import { roleLine } from "@/lib/public-card/role-line";

const isUrl = (v?: string) => Boolean(v && (v.startsWith("http") || v.startsWith("/")));

const initials = (name: string) =>
  (name || "?").split(" ").map((n) => n[0]).filter(Boolean).slice(0, 2).join("").toUpperCase() || "?";

/** What fills the top of the card when the owner has no cover photo. */
const COVERS: Record<ThemedStyle, string> = {
  clean: "linear-gradient(135deg,#C7D6FB,#E8EEFC)",
  bold: "#0A0A0A",
  midnight: "linear-gradient(135deg,#1B2858,#0B1020)",
  naija:
    "radial-gradient(circle at 20px 20px,#F28C28 0 14px,transparent 15px) 0 0/80px 80px,radial-gradient(circle at 60px 60px,#FFC93C 0 14px,transparent 15px) 0 0/80px 80px,repeating-conic-gradient(from 45deg,#C2185B 0 25%,#0E4D34 0 50%) 0 0/40px 40px",
  studio: "linear-gradient(160deg,#3B4A5A 0%,#B98B73 55%,#E9C9A8 100%)",
  warm: "linear-gradient(135deg,#F0D9C0,#E7BF98)",
  corporate: "#0F2A4A",
  craft: "linear-gradient(135deg,#D9BE92,#C9A875)",
};

const CENTRED: ThemedStyle[] = ["midnight", "naija", "warm", "craft"];

const PHOTO: Record<ThemedStyle, string> = {
  clean: "h-[84px] w-[84px] rounded-[20px]",
  bold: "h-20 w-20 rounded-full border-4 border-[#0A0A0A]",
  midnight: "h-[104px] w-[104px] rounded-full border-2 border-[var(--c-ac)]",
  naija: "h-24 w-24 rounded-full border-[5px] border-[var(--c-bg)]",
  studio: "h-0 w-0",
  warm: "h-32 w-28 rounded-[56px_56px_20px_20px]",
  corporate: "h-16 w-16 rounded-md",
  craft: "h-24 w-24 rounded-full border-[3px] border-double border-[var(--c-ac)]",
};

/** The header of the eight themed looks: each has its own cover, picture and name. */
export default function ThemedHero({ profile, style }: { profile: any; style: ThemedStyle }) {
  const cover = isUrl(profile.coverPhoto) ? profile.coverPhoto : null;
  const photo = isUrl(profile.profilePhoto) ? profile.profilePhoto : null;
  const centred = CENTRED.includes(style);

  const picture = (
    <span
      className={`relative flex shrink-0 items-center justify-center overflow-hidden bg-[var(--c-surf2)] font-[family-name:var(--font-card-display)] text-2xl text-[var(--c-tx)] ${PHOTO[style]}`}
    >
      {photo ? (
        <Image src={photo} alt={profile.name} fill unoptimized sizes="128px" className="object-cover" />
      ) : (
        initials(profile.name)
      )}
    </span>
  );

  const name = (
    <h1
      className={`font-[family-name:var(--font-card-display)] leading-[1.08] tracking-tight ${
        style === "bold" ? "text-[46px] uppercase" : style === "studio" ? "text-[42px]" : "text-[32px]"
      }`}
    >
      {profile.name}
      {profile.verifiedBadge && (
        <BadgeCheck role="img" aria-label="Verified" className="ml-1.5 inline-block h-5 w-5 align-middle" />
      )}
    </h1>
  );

  const details = (
    <>
      {profile.location && (
        <p className="flex items-center gap-1.5 text-[13px] text-[var(--c-fa)]">
          <MapPin className="h-3.5 w-3.5" aria-hidden />
          {profile.location}
        </p>
      )}
      {profile.bio && <p className="max-w-[340px] text-[15px] leading-relaxed text-[var(--c-mu)]">{profile.bio}</p>}
    </>
  );

  // Studio: the picture is the header, with the name over it.
  if (style === "studio") {
    const art = photo || cover;
    return (
      <header>
        <div className="relative h-[380px] w-full overflow-hidden" style={{ background: COVERS.studio }}>
          {art && <Image src={art} alt={profile.name} fill unoptimized priority sizes="480px" className="object-cover object-top" />}
          <div aria-hidden className="absolute inset-x-0 bottom-0 h-48 bg-[linear-gradient(0deg,rgba(20,19,17,.85),transparent)]" />
          <div className="absolute inset-x-7 bottom-6 text-white">
            {name}
            {roleLine(profile) && <p className="mt-2 text-[14px] uppercase tracking-[0.15em]">{roleLine(profile)}</p>}
          </div>
        </div>
        <div className="flex flex-col gap-2 px-5 pt-5">{details}</div>
      </header>
    );
  }

  // Corporate: a solid band carries the name, like letterhead.
  if (style === "corporate") {
    return (
      <header>
        <div className="flex items-center gap-4 bg-[var(--c-ac)] px-6 py-9 text-[var(--c-on)]">
          {picture}
          <div className="min-w-0">
            {name}
            {roleLine(profile) && <p className="mt-1.5 text-[15px] opacity-80">{roleLine(profile)}</p>}
          </div>
        </div>
        <div className="flex flex-col gap-2 px-5 pt-5">{details}</div>
      </header>
    );
  }

  return (
    <header>
      <div className="relative h-36 w-full overflow-hidden" style={{ background: COVERS[style] }}>
        {cover && <Image src={cover} alt="" fill unoptimized priority sizes="480px" className="object-cover" />}
        {style === "clean" && <span aria-hidden className="absolute inset-x-0 top-0 h-1.5 bg-[var(--c-ac)]" />}
      </div>
      <div className={`relative -mt-12 flex flex-col gap-2.5 px-6 ${centred ? "items-center text-center" : "items-start"}`}>
        {picture}
        {name}
        {roleLine(profile) && (
          <p
            className={`text-base font-semibold text-[var(--c-ac)] ${style === "craft" ? "uppercase tracking-wider" : ""}`}
          >
            {roleLine(profile)}
          </p>
        )}
        {details}
      </div>
    </header>
  );
}
