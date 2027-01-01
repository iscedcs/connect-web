"use client";

import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import { Check, Copy, Download, Share2, WifiOff, Link2 } from "lucide-react";
import { buildVCard, type ShareLink } from "@/components/customer/share-qr-dialog";
import { GHOST, PANEL, PRIMARY } from "@/components/cardholder/page-title";

type Kind = "link" | "offline";

/**
 * Share & QR: the card's link and two QR codes. The link QR opens the public
 * card (and counts as a scan); the offline QR holds the contact itself, so it
 * works with no internet.
 */
export default function ShareScreen({
  slug,
  profile,
  contact,
  links,
  socials,
}: {
  slug: string;
  profile: { name?: string; position?: string; company?: string; bio?: string };
  contact?: { primary?: { email?: string; phone_number?: string } };
  links: ShareLink[];
  socials: ShareLink[];
}) {
  const [origin, setOrigin] = useState(process.env.NEXT_PUBLIC_URL || "");
  const [kind, setKind] = useState<Kind>("link");
  const [qr, setQr] = useState<Record<Kind, string | null>>({ link: null, offline: null });
  const [copied, setCopied] = useState(false);
  const [canShare, setCanShare] = useState(false);

  useEffect(() => {
    if (!origin) setOrigin(window.location.origin);
    setCanShare(typeof navigator !== "undefined" && typeof navigator.share === "function");
  }, [origin]);

  const cardUrl = origin ? `${origin}/p/${slug}` : "";

  const vcard = useMemo(
    () =>
      buildVCard({
        name: profile.name,
        title: profile.position,
        company: profile.company,
        bio: profile.bio,
        email: contact?.primary?.email,
        phone: contact?.primary?.phone_number,
        profileUrl: cardUrl,
        links: links.filter((l) => l?.url).slice(0, 1),
        socials: socials.filter((s) => s?.url).slice(0, 1),
      }),
    [cardUrl, contact?.primary?.email, contact?.primary?.phone_number, links, profile, socials],
  );

  useEffect(() => {
    if (!cardUrl) return;
    let cancelled = false;
    Promise.all([
      QRCode.toDataURL(`${cardUrl}?scan=1`, { width: 520, margin: 1 }),
      QRCode.toDataURL(vcard, { width: 520, margin: 1 }),
    ])
      .then(([link, offline]) => !cancelled && setQr({ link, offline }))
      .catch(() => !cancelled && setQr({ link: "", offline: "" }));
    return () => {
      cancelled = true;
    };
  }, [cardUrl, vcard]);

  async function downloadSvg() {
    const svg = await QRCode.toString(kind === "link" ? `${cardUrl}?scan=1` : vcard, { type: "svg", margin: 1 });
    const href = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    const a = document.createElement("a");
    a.href = href;
    a.download = fileName.replace(/png$/, "svg");
    a.click();
    URL.revokeObjectURL(href);
  }

  const url = encodeURIComponent(cardUrl);
  const message = encodeURIComponent(`${profile.name || "My"} LYNCON card`);
  const shareTargets = [
    ["WhatsApp", `https://wa.me/?text=${message}%20${url}`],
    ["LinkedIn", `https://www.linkedin.com/sharing/share-offsite/?url=${url}`],
    ["X", `https://twitter.com/intent/tweet?text=${message}&url=${url}`],
    ["Email", `mailto:?subject=${message}&body=${url}`],
  ];

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(cardUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  async function shareLink() {
    try {
      await navigator.share({ title: profile.name || "My LYNCON card", url: cardUrl });
    } catch {
      /* closed */
    }
  }

  const image = qr[kind];
  const fileName = `${slug}-${kind === "link" ? "qr" : "offline-qr"}.png`;

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <section className={`${PANEL} flex flex-col items-center gap-4 p-6`}>
        <div role="tablist" aria-label="QR code" className="flex rounded-full border border-white/12 p-1">
          {(
            [
              ["link", "Link", Link2],
              ["offline", "Works offline", WifiOff],
            ] as const
          ).map(([value, label, Icon]) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={kind === value}
              onClick={() => setKind(value)}
              className={`flex min-h-10 items-center gap-1.5 rounded-full px-4 text-sm font-medium ${
                kind === value ? "bg-cp-primary text-cp-on-primary" : "text-[#C9C6BF] hover:bg-white/8"
              }`}
            >
              <Icon className="h-4 w-4" /> {label}
            </button>
          ))}
        </div>

        <div className="flex aspect-square w-full max-w-[280px] items-center justify-center rounded-[20px] bg-white p-4">
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={image} alt={kind === "link" ? "QR code for your card" : "QR code with your contact details"} className="h-full w-full" />
          ) : image === "" ? (
            <span className="text-center text-sm text-black/60">We couldn’t make the QR code.</span>
          ) : (
            <span className="h-full w-full animate-pulse rounded-xl bg-black/5" />
          )}
        </div>

        <p className="max-w-[320px] text-center text-sm text-[#9A9A9A]">
          {kind === "link"
            ? "Opens your card. Each scan shows in your analytics."
            : "Saves your name, phone and email straight to their phone, even with no internet."}
        </p>

        {image && (
          <div className="flex flex-wrap justify-center gap-2">
            <a href={image} download={fileName} className={GHOST}>
              <Download className="h-4 w-4" /> Download PNG
            </a>
            <button type="button" onClick={downloadSvg} className={GHOST}>
              <Download className="h-4 w-4" /> Download SVG
            </button>
          </div>
        )}
      </section>

      <div className="flex flex-col gap-5">
        <section className={`${PANEL} flex flex-col gap-3 p-5`}>
          <h2 className="text-[17px] font-semibold">Your card’s link</h2>
          <p className="break-all rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 font-mono text-sm">
            {cardUrl || `/p/${slug}`}
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={copyLink} disabled={!cardUrl} className={PRIMARY}>
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? "Copied" : "Copy link"}
            </button>
            {canShare && (
              <button type="button" onClick={shareLink} disabled={!cardUrl} className={GHOST}>
                <Share2 className="h-4 w-4" /> Share
              </button>
            )}
          </div>
          {cardUrl && (
            <div className="flex flex-wrap gap-2">
              {shareTargets.map(([label, href]) => (
                <a key={label} href={href} target="_blank" rel="noopener noreferrer" className={GHOST}>
                  {label}
                </a>
              ))}
            </div>
          )}
        </section>

        <section className={`${PANEL} flex flex-col gap-3 p-5`}>
          <h2 className="text-[17px] font-semibold">Contact file</h2>
          <p className="text-sm text-[#9A9A9A]">The same details people get when they tap Save contact on your card.</p>
          <a href={`/p/${slug}/save-contact?download=1`} className={`${GHOST} w-fit`}>
            <Download className="h-4 w-4" /> Download contact file
          </a>
        </section>
      </div>
    </div>
  );
}
