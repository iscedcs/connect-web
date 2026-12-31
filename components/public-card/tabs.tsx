"use client";

import { useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import {
  Calendar,
  ChevronRight,
  ExternalLink,
  FileText,
  Link2,
  Music,
  ShoppingBag,
  X,
} from "lucide-react";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import { EventCard } from "@/components/customer/event-card";
import { InlineRenderer } from "@/components/customer/inline-renderers/inline-renderer";
import { getFaviconFromUrl, getFileType } from "@/lib/connect-links/get-favicon";
import { SOCIAL_PLATFORMS } from "@/lib/connect-social/detect-platform";
import { URLS } from "@/lib/const";

type Tab = "connect" | "store" | "events";

type Props = {
  variant: "classic" | "spotlight";
  themeVars: CSSProperties;
  connectItems: any[];
  events: any[];
  shop: any[];
  shopStore: { name: string; logoUrl: string | null; url: string } | null;
  /** card code or slug, used for sub-pages */
  id: string;
  basePath: "/p" | "/customer";
  preview?: boolean;
};

const isYouTubeUrl = (url?: string) => Boolean(url && /youtube\.com|youtu\.be/i.test(url));

function formatNaira(v: string | null) {
  if (!v) return "";
  const n = Number(v);
  return Number.isFinite(n) ? `₦${n.toLocaleString("en-NG")}` : "";
}

function SectionHead({ title, href }: { title: string; href?: string }) {
  return (
    <div className="mb-2.5 flex items-baseline justify-between">
      <h2 className="font-[family-name:var(--font-card-display)] text-xl font-bold">{title}</h2>
      {href && (
        <Link href={href} className="text-[13px] font-medium text-[var(--c-fa)] hover:text-[var(--c-tx)]">
          View all
        </Link>
      )}
    </div>
  );
}

const rowBase =
  "flex min-h-16 w-full items-center gap-3.5 rounded-[18px] border border-[var(--c-bd)] bg-[var(--c-surf)] px-3.5 py-2.5 text-left text-[var(--c-tx)]";

function IconBox({ children }: { children: React.ReactNode }) {
  return (
    <span aria-hidden className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-[14px] bg-[var(--c-surf2)] text-[var(--c-ac)]">
      {children}
    </span>
  );
}

export default function CardTabs({ variant, themeVars, connectItems, events, shop, shopStore, id, basePath, preview }: Props) {
  const spot = variant === "spotlight";
  const [active, setActive] = useState<Tab>("connect");
  const [openId, setOpenId] = useState<string | null>(null);
  const [multi, setMulti] = useState<{ platform: string; items: any[] } | null>(null);

  const tabs: { key: Tab; label: string }[] = [{ key: "connect", label: "Connect" }];
  if (shop.length > 0) tabs.push({ key: "store", label: "Store" });
  if (events.length > 0) tabs.push({ key: "events", label: "Events" });

  const counted = useRef(new Set<string>());
  /** Tells the owner a link was tapped, once per visit, without making the visitor wait. */
  const countTap = (linkId?: string) => {
    if (preview || !linkId || counted.current.has(linkId)) return;
    counted.current.add(linkId);
    navigator.sendBeacon?.(`${process.env.NEXT_PUBLIC_CONNECT_API_URL}${URLS.links.click.replace("{id}", linkId)}`);
  };

  const toggle = (itemId: string) => setOpenId((cur) => (cur === itemId ? null : itemId));

  // ---- sort connect items (same rules as before) ----
  const socialItems = connectItems.filter((i) => {
    const p = i.platform?.toLowerCase();
    return p && p !== "youtube" && SOCIAL_PLATFORMS.includes(p);
  });
  const youtubeItems = connectItems.filter((i) => i.platform?.toLowerCase() === "youtube" || isYouTubeUrl(i.url));
  const spotifyItems = connectItems.filter((i) => i.url?.includes("open.spotify.com") || i.title?.toLowerCase() === "spotify");
  const fileItems = connectItems.filter((i) => i.url && /\.(pdf|doc|docx|png|jpg|jpeg|webp)$/i.test(i.url));
  const bookItems = connectItems.filter((i) => i.type === "appointment" || i.title === "Calendly");
  const keyOf = (i: any) => `${i?.id ?? ""}::${i?.url ?? ""}`;
  const used = new Set([...socialItems, ...youtubeItems, ...spotifyItems, ...fileItems, ...bookItems].map(keyOf));
  const otherItems = connectItems.filter((i) => !used.has(keyOf(i)));

  // one tile per platform; several accounts open a list
  const groups: { platform: string; items: any[] }[] = [];
  socialItems.forEach((i) => {
    const p = i.platform.toLowerCase();
    const g = groups.find((x) => x.platform === p);
    if (g) g.items.push(i);
    else groups.push({ platform: p, items: [i] });
  });

  const resolveUrl = (url: string) => (url?.startsWith("/forms/") ? `${basePath}/${id}${url}` : url || "#");

  const Row = ({ item, icon }: { item: any; icon?: React.ReactNode }) => (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={() => {
          if (openId !== item.id) countTap(item.linkId);
          toggle(item.id);
        }}
        aria-expanded={openId === item.id}
        className={`${rowBase} cursor-pointer`}
      >
        <IconBox>
          {item.picture ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={item.picture} alt="" className="h-full w-full rounded-[14px] object-cover" />
          ) : (
            icon ?? <Link2 className="h-5 w-5" />
          )}
        </IconBox>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-semibold">{item.title || item.label}</span>
          <span className="mt-0.5 block truncate text-[13px] text-[var(--c-fa)]">{item.username || resolveUrl(item.url)}</span>
        </span>
        <ChevronRight className={`h-4 w-4 text-[var(--c-fa)] transition-transform ${openId === item.id ? "rotate-90" : ""}`} />
      </button>
      {openId === item.id && <InlineRenderer item={item} id={id} />}
    </div>
  );

  const SocialTile = ({ g }: { g: { platform: string; items: any[] } }) => {
    const first = g.items[0];
    const many = g.items.length > 1;
    const icon = first.icon || getFaviconFromUrl(first.url, 64);
    const open = many ? () => setMulti(g) : undefined;
    const badge = many && (
      <span className="absolute -right-1.5 -top-1.5 flex h-[22px] min-w-[22px] items-center justify-center rounded-full bg-[var(--c-ac)] px-1 text-xs font-bold text-[var(--c-on)]">
        {g.items.length}
      </span>
    );
    const common = {
      "aria-label": many ? `${first.title}, ${g.items.length} accounts` : first.title,
    } as const;
    if (spot) {
      const body = (
        <>
          <span className="relative flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-xl bg-[var(--c-surf2)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={icon} alt="" className="h-5 w-5 object-contain" />
            {badge}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold">{first.title}</span>
            <span className="block truncate text-xs text-[var(--c-fa)]">{many ? `${g.items.length} accounts` : first.username}</span>
          </span>
        </>
      );
      const cls = "flex h-16 items-center gap-3 rounded-[18px] border border-[var(--c-bd)] bg-[var(--c-surf)] px-3.5 text-left text-[var(--c-tx)]";
      return many ? (
        <button type="button" onClick={open} {...common} className={`${cls} cursor-pointer`}>{body}</button>
      ) : (
        <a href={first.url} target="_blank" rel="noopener noreferrer" {...common} className={cls}>{body}</a>
      );
    }
    const body = (
      <>
        <span className="relative flex h-14 w-14 items-center justify-center rounded-[18px] border border-[var(--c-bd)] bg-[var(--c-surf)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={icon} alt="" className="h-7 w-7 object-contain" />
          {badge}
        </span>
        <span className="max-w-[64px] truncate text-xs text-[var(--c-mu)]">{first.title}</span>
      </>
    );
    const cls = "flex w-16 flex-col items-center gap-1.5 text-[var(--c-tx)]";
    return many ? (
      <button type="button" onClick={open} {...common} className={`${cls} cursor-pointer`}>{body}</button>
    ) : (
      <a href={first.url} target="_blank" rel="noopener noreferrer" {...common} className={cls}>{body}</a>
    );
  };

  const empty = connectItems.length === 0;

  return (
    <div style={themeVars}>
      {tabs.length > 1 && (
        <div
          role="tablist"
          aria-label="Card sections"
          className={
            spot
              ? "mx-5 mt-6 flex rounded-full border border-[var(--c-bd)] bg-[var(--c-surf)] p-1"
              : "mx-5 mt-6 flex gap-1 rounded-2xl border border-[var(--c-bd)] bg-[var(--c-surf)] p-1"
          }
        >
          {tabs.map((t) => {
            const on = active === t.key;
            return (
              <button
                key={t.key}
                role="tab"
                aria-selected={on}
                onClick={() => setActive(t.key)}
                className={`h-11 flex-1 cursor-pointer text-sm transition ${spot ? "rounded-full" : "rounded-xl"} ${
                  spot
                    ? on ? "bg-[var(--c-ac)] font-bold text-[var(--c-on)]" : "font-bold text-[var(--c-mu)]"
                    : on ? "bg-[var(--c-surf2)] font-bold text-[var(--c-tx)]" : "font-medium text-[var(--c-mu)]"
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      )}

      {active === "connect" && (
        <section className="flex flex-col gap-7 px-5 pb-28 pt-6">
          {empty && (
            <div className="rounded-3xl border border-[var(--c-bd)] bg-[var(--c-surf)] p-8 text-center">
              <h2 className="font-[family-name:var(--font-card-display)] text-xl font-bold">Nothing here yet</h2>
              <p className="mt-2 text-sm text-[var(--c-mu)]">This card has nothing to show yet. You can still save the contact.</p>
            </div>
          )}

          {bookItems.slice(0, 1).map((b) => (
            <a
              key={b.id}
              href={b.url}
              onClick={() => countTap(b.linkId)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3.5 rounded-3xl border border-[color-mix(in_srgb,var(--c-ac)_40%,transparent)] bg-[linear-gradient(135deg,color-mix(in_srgb,var(--c-ac)_25%,transparent),color-mix(in_srgb,var(--c-ac)_5%,transparent))] p-4 text-[var(--c-tx)]"
            >
              <span aria-hidden className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--c-ac)] text-[var(--c-on)]">
                <Calendar className="h-[22px] w-[22px]" />
              </span>
              <span className="flex-1">
                <span className="block font-[family-name:var(--font-card-display)] text-[17px] font-bold">{b.title}</span>
                <span className="mt-0.5 block text-[13px] text-[var(--c-mu)]">Pick a time that suits you</span>
              </span>
              <ChevronRight className="h-[18px] w-[18px]" />
            </a>
          ))}

          {groups.length > 0 && (
            <div>
              <SectionHead title={spot ? "Find me on" : "Socials"} href={spot ? undefined : `${basePath}/${id}/socials`} />
              <div className={spot ? "grid grid-cols-2 gap-2.5" : "flex flex-wrap gap-3"}>
                {groups.map((g) => <SocialTile key={g.platform} g={g} />)}
              </div>
            </div>
          )}

          {otherItems.length > 0 && (
            <div>
              <SectionHead title="Links" />
              <div className="flex flex-col gap-2.5">
                {otherItems.map((i) => (
                  <Row key={keyOf(i)} item={i} icon={i.icon ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={i.icon} alt="" className="h-5 w-5 object-contain" />
                  ) : undefined} />
                ))}
              </div>
            </div>
          )}

          {youtubeItems.length > 0 && (
            <div>
              <SectionHead title="Video" href={`${basePath}/${id}/youtube`} />
              <div className="flex flex-col gap-2.5">
                {youtubeItems.slice(0, 3).map((i) => <Row key={keyOf(i)} item={i} />)}
              </div>
            </div>
          )}

          {spotifyItems.length > 0 && (
            <div>
              <SectionHead title="Music" href={`${basePath}/${id}/spotify`} />
              <div className="flex flex-col gap-2.5">
                {spotifyItems.slice(0, 3).map((i) => <Row key={keyOf(i)} item={i} icon={<Music className="h-5 w-5" />} />)}
              </div>
            </div>
          )}

          {fileItems.length > 0 && (
            <div>
              <SectionHead title="Files" href={`${basePath}/${id}/files`} />
              <div className="flex flex-col gap-2.5">
                {fileItems.slice(0, 6).map((f) => (
                  <Row key={keyOf(f)} item={{ ...f, username: getFileType(f.url)?.toString().toUpperCase() }} icon={<FileText className="h-5 w-5" />} />
                ))}
              </div>
            </div>
          )}

          <p className="text-center text-xs text-[var(--c-fa)]">
            Made with <b className="text-[var(--c-mu)]">LYNCON</b> ·{" "}
            <a href="/" className="underline">Get your own card</a>
          </p>
        </section>
      )}

      {active === "store" && (
        <section className="px-5 pb-28 pt-6">
          {shopStore && (
            <div className="flex items-center gap-3 rounded-[22px] border border-[var(--c-bd)] bg-[var(--c-surf)] p-3.5">
              {shopStore.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={shopStore.logoUrl} alt="" className="h-11 w-11 shrink-0 rounded-[14px] object-cover" />
              ) : (
                <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[var(--c-ac)] text-lg font-extrabold text-[var(--c-on)]">
                  {shopStore.name[0]}
                </span>
              )}
              <div className="min-w-0 flex-1">
                <div className="truncate text-base font-bold">{shopStore.name}</div>
                <div className="text-[13px] text-[var(--c-mu)]">{shop.length} product{shop.length === 1 ? "" : "s"} on LYDYA</div>
              </div>
              <a
                href={shopStore.url}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex h-10 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold ${spot ? "bg-[var(--c-ac)] text-[var(--c-on)]" : "border border-[var(--c-bd)] text-[var(--c-tx)]"}`}
              >
                {spot ? "Open store" : "Visit"} <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          )}
          <div className="mt-5 grid grid-cols-2 gap-3">
            {shop.map((p) => (
              <a
                key={p.productId}
                href={p.url}
                target="_blank"
                rel="noopener noreferrer"
                className="block rounded-[20px] text-[var(--c-tx)]"
              >
                <span className="relative block aspect-[1/1.1] overflow-hidden rounded-[20px] border border-[var(--c-bd)] bg-[var(--c-surf2)]">
                  {p.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.imageUrl} alt="" loading="lazy" className="h-full w-full object-cover" />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center text-[var(--c-fa)]"><ShoppingBag className="h-8 w-8" /></span>
                  )}
                  {spot && p.price && (
                    <span className="absolute bottom-2 left-2 inline-flex h-7 items-center rounded-full bg-[var(--c-ac)] px-2.5 text-[13px] font-bold text-[var(--c-on)]">
                      {formatNaira(p.price)}
                    </span>
                  )}
                </span>
                <span className="mt-2 block px-0.5 text-sm font-medium leading-snug">{p.name}</span>
                {!spot && p.price && <span className="block px-0.5 text-base font-bold">{formatNaira(p.price)}</span>}
              </a>
            ))}
          </div>
          <p className="mt-4 text-center text-xs text-[var(--c-fa)]">Tap a product to buy it safely on LYDYA.</p>
        </section>
      )}

      {active === "events" && (
        <section className="px-5 pb-28 pt-6">
          <div className="flex flex-col gap-2 rounded-[22px] border border-[var(--c-bd)] bg-[var(--c-surf)] p-3 text-[var(--c-tx)]">
            {events.map((e: any) => <EventCard key={e.id} event={e} />)}
          </div>
          <p className="mt-3.5 text-center text-xs text-[var(--c-fa)]">Events by this person on GADA.</p>
        </section>
      )}

      {/* two or more accounts for one platform */}
      <Drawer open={Boolean(multi)} onOpenChange={(o) => !o && setMulti(null)}>
        <DrawerContent style={themeVars} className="border-[var(--c-bd)] bg-[var(--c-sheet)] text-[var(--c-tx)]">
          <div className="px-5 pb-6">
            <div className="mb-1 flex items-center justify-between">
              <DrawerTitle className="font-[family-name:var(--font-card-display)] text-[22px] font-bold capitalize">{multi?.items[0]?.title}</DrawerTitle>
              <button aria-label="Close" onClick={() => setMulti(null)} className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--c-bd)]">
                <X className="h-[18px] w-[18px]" />
              </button>
            </div>
            <p className="mb-4 text-sm text-[var(--c-mu)]">{multi?.items.length} accounts. Which one would you like to open?</p>
            <div className="flex flex-col gap-2.5">
              {multi?.items.map((a, idx) => (
                <a key={a.id} href={a.url} target="_blank" rel="noopener noreferrer" className={`${rowBase} no-underline`}>
                  <IconBox>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={a.icon || getFaviconFromUrl(a.url, 64)} alt="" className="h-5 w-5 object-contain" />
                  </IconBox>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-semibold">{a.label || `Account ${idx + 1}`}</span>
                    <span className="mt-0.5 block truncate text-[13px] text-[var(--c-fa)]">{a.username}</span>
                  </span>
                  <ExternalLink className="h-4 w-4 text-[var(--c-fa)]" />
                </a>
              ))}
            </div>
          </div>
        </DrawerContent>
      </Drawer>
    </div>
  );
}
