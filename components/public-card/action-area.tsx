"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { toast } from "sonner";
import {
  Check,
  Download,
  Mail,
  Phone,
  Share2,
  User,
  Wallet,
  X,
} from "lucide-react";
import { saveContactFlow } from "@/lib/services/save-contact";
import SendMoneyButton from "@/components/customer/send-money-button";
import ShareQrDialog from "@/components/customer/share-qr-dialog";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import type { CardStyle } from "@/lib/public-card/theme";

type Props = {
  variant: CardStyle;
  themeVars: CSSProperties;
  /** Where the contact file is served from, e.g. /api/vcf/p/ada */
  vcfUrl: string;
  ownerName: string;
  profileId: string;
  /** Lookup key for the share/QR dialog */
  shareId: string;
  slugMode: boolean;
  profile: any;
  contact: any;
  links: any[];
  socials: any[];
  emails: string[];
  phone?: string;
  wallet: any | null;
  canPay: boolean;
};

function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(false);
  useEffect(() => {
    const mql = window.matchMedia(query);
    setMatches(mql.matches);
    const handler = (e: MediaQueryListEvent) => setMatches(e.matches);
    mql.addEventListener("change", handler);
    return () => mql.removeEventListener("change", handler);
  }, [query]);
  return matches;
}

const field =
  "h-12 w-full rounded-[14px] border border-[var(--c-bd)] bg-[var(--c-surf)] px-3.5 text-[15px] text-[var(--c-tx)] placeholder:text-[var(--c-fa)] outline-none focus:border-[var(--c-ac)]";

/** The "Share your details too?" part. Entirely optional. */
function ShareBack({
  profileId,
  ownerName,
  fileName,
  downloaded,
  vcfUrl,
  onClose,
}: {
  profileId: string;
  ownerName: string;
  fileName: string;
  downloaded: boolean;
  vcfUrl: string;
  onClose: () => void;
}) {
  const [first, setFirst] = useState("");
  const [last, setLast] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const can = first.trim() && last.trim() && phone.trim() && email.trim() && agree && !busy;

  async function submit() {
    setBusy(true);
    const res = await saveContactFlow({
      profileId,
      firstName: first,
      lastName: last,
      email,
      phone: phone.trim().startsWith("+") ? phone.trim() : `+234${phone.trim().replace(/^0/, "")}`,
    });
    setBusy(false);
    if (!res.success) return toast.error(res.error);
    setDone(true);
  }

  return (
    <div className="px-5 pb-6 pt-1">
      <div
        role="status"
        className="flex items-center gap-3 rounded-2xl border border-[color-mix(in_srgb,var(--c-ac)_35%,transparent)] bg-[color-mix(in_srgb,var(--c-ac)_12%,transparent)] p-3"
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--c-ac)] text-[var(--c-on)]">
          <Check className="h-[18px] w-[18px]" strokeWidth={3} />
        </span>
        <span className="min-w-0 flex-1">
          {downloaded ? (
            <>
              <span className="block text-[15px] font-bold">Contact saved to your phone</span>
              <span className="block truncate text-[13px] text-[var(--c-mu)]">{fileName}</span>
            </>
          ) : (
            <>
              <span className="block text-[15px] font-bold">The file did not download</span>
              <a href={vcfUrl} download className="text-[13px] font-semibold underline">
                Download again
              </a>
            </>
          )}
        </span>
      </div>

      {done ? (
        <div className="px-2 pb-1 pt-8 text-center">
          <div className="mx-auto mb-4 flex h-[72px] w-[72px] items-center justify-center rounded-full bg-[var(--c-ac)] text-[var(--c-on)]">
            <Check className="h-8 w-8" strokeWidth={3} />
          </div>
          <h2 className="font-[family-name:var(--font-card-display)] text-2xl font-bold">
            Shared with {ownerName}
          </h2>
          <p className="mb-6 mt-2 text-sm leading-relaxed text-[var(--c-mu)]">
            Your details are in their contacts. Their contact is already on your phone.
          </p>
          <button
            onClick={onClose}
            className="h-14 w-full rounded-2xl bg-[var(--c-ac)] text-base font-bold text-[var(--c-on)]"
          >
            Done
          </button>
        </div>
      ) : (
        <>
          <h2 className="mb-1 mt-5 font-[family-name:var(--font-card-display)] text-[22px] font-bold">
            Share your details too?
          </h2>
          <p className="mb-4 text-sm leading-relaxed text-[var(--c-mu)]">
            Optional. {ownerName} will see them in their contacts, so you are easy to find later.
          </p>
          <div className="space-y-3">
            <div className="flex gap-2.5">
              <input className={field} placeholder="First name" aria-label="First name" value={first} onChange={(e) => setFirst(e.target.value)} />
              <input className={field} placeholder="Last name" aria-label="Last name" value={last} onChange={(e) => setLast(e.target.value)} />
            </div>
            <input className={field} type="tel" inputMode="tel" placeholder="Phone, e.g. 0801 234 5678" aria-label="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
            <input className={field} type="email" placeholder="Email" aria-label="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <label className="mt-3.5 flex cursor-pointer items-start gap-2.5 text-[13px] leading-relaxed text-[var(--c-mu)]">
            <input
              type="checkbox"
              checked={agree}
              onChange={(e) => setAgree(e.target.checked)}
              className="mt-0.5 h-[22px] w-[22px] shrink-0 accent-[var(--c-ac)]"
            />
            <span>I agree to share these details with {ownerName} and LYNCON.</span>
          </label>
          <div className="mt-4 flex flex-col gap-1.5">
            <button
              disabled={!can}
              onClick={submit}
              className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-[var(--c-ac)] text-base font-bold text-[var(--c-on)] disabled:opacity-45"
            >
              <User className="h-5 w-5" />
              {busy ? "Sharing..." : "Share my details"}
            </button>
            <button onClick={onClose} className="h-12 text-[15px] font-semibold text-[var(--c-mu)]">
              No thanks
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export default function ActionArea(props: Props) {
  const {
    variant,
    themeVars,
    vcfUrl,
    ownerName,
    profileId,
    shareId,
    slugMode,
    profile,
    contact,
    links,
    socials,
    emails,
    phone,
    wallet,
    canPay,
  } = props;
  const [open, setOpen] = useState(false);
  const [downloaded, setDownloaded] = useState(true);
  const [emailOpen, setEmailOpen] = useState(false);
  const [stickyOn, setStickyOn] = useState(false);
  const mainRef = useRef<HTMLButtonElement>(null);
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const fileName = `${ownerName || "contact"}.vcf`;
  const saveRef = useRef<() => void>(() => {});
  const spot = variant === "spotlight";

  useEffect(() => {
    const el = mainRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setStickyOn(!e.isIntersecting && e.boundingClientRect.top < 0), {
      threshold: 0,
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  /** One tap: the contact file downloads and the share sheet opens together. */
  async function saveContact() {
    setOpen(true);
    try {
      const res = await fetch(vcfUrl);
      if (!res.ok) throw new Error("download failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setDownloaded(true);
    } catch {
      setDownloaded(false);
    }
  }

  saveRef.current = saveContact;
  // the wide-screen side panel has its own Save contact button; it asks this one to run
  useEffect(() => {
    const run = () => saveRef.current();
    window.addEventListener("lyncon:save-contact", run);
    return () => window.removeEventListener("lyncon:save-contact", run);
  }, []);

  const tile = spot
    ? "flex h-[84px] flex-col items-center justify-center gap-2 rounded-[20px] border border-[var(--c-bd)] bg-[var(--c-surf)] text-[12.5px] font-semibold text-[var(--c-tx)]"
    : "flex min-w-[64px] flex-col items-center gap-1.5 text-xs font-medium text-[var(--c-mu)]";
  const tileIcon = spot
    ? "text-[var(--c-ac)]"
    : "flex h-[52px] w-[52px] items-center justify-center rounded-2xl border border-[var(--c-bd)] bg-[var(--c-surf)] text-[var(--c-tx)]";

  const Tile = ({ icon, label, onClick, href }: { icon: React.ReactNode; label: string; onClick?: () => void; href?: string }) => {
    const inner = (
      <>
        <span className={tileIcon}>{icon}</span>
        {label}
      </>
    );
    return href ? (
      <a href={href} className={tile}>{inner}</a>
    ) : (
      <button type="button" onClick={onClick} className={`${tile} cursor-pointer`}>{inner}</button>
    );
  };

  const shareTrigger = (
    <button type="button" className={`${tile} cursor-pointer`}>
      <span className={tileIcon}><Share2 className="h-[22px] w-[22px]" /></span>
      Share
    </button>
  );

  const sheetBody = (
    <div style={themeVars} className="bg-[var(--c-sheet)] text-[var(--c-tx)]">
      <ShareBack
        profileId={profileId}
        ownerName={ownerName}
        fileName={fileName}
        downloaded={downloaded}
        vcfUrl={vcfUrl}
        onClose={() => setOpen(false)}
      />
    </div>
  );

  return (
    <div style={themeVars}>
      {/* Save contact: the one button for this job */}
      <div className="px-5 pt-5">
        {spot ? (
          <button
            ref={mainRef}
            onClick={saveContact}
            className="flex w-full cursor-pointer items-center gap-4 rounded-3xl bg-[var(--c-ac)] p-[18px] text-left text-[var(--c-on)]"
          >
            <span aria-hidden className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-2xl bg-black/15">
              <Download className="h-[26px] w-[26px]" strokeWidth={2.2} />
            </span>
            <span className="flex-1">
              <span className="block font-[family-name:var(--font-card-display)] text-[19px] font-bold">Save contact</span>
              <span className="mt-0.5 block text-[13px] opacity-80">Saves to your phone. Sharing yours is optional.</span>
            </span>
          </button>
        ) : (
          <button
            ref={mainRef}
            onClick={saveContact}
            className="flex h-[52px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-2xl bg-[var(--c-ac)] text-base font-bold text-[var(--c-on)]"
          >
            <Download className="h-5 w-5" strokeWidth={2.2} />
            Save contact
          </button>
        )}
      </div>

      <div className={spot ? "grid grid-cols-4 gap-2.5 px-5 pt-2.5" : "flex justify-between px-5 pt-3.5"}>
        {phone ? <Tile icon={<Phone className="h-[22px] w-[22px]" />} label="Call" href={`tel:${phone}`} /> : null}
        {emails.length === 1 ? (
          <Tile icon={<Mail className="h-[22px] w-[22px]" />} label="Email" href={`mailto:${emails[0]}`} />
        ) : emails.length > 1 ? (
          <Tile icon={<Mail className="h-[22px] w-[22px]" />} label="Email" onClick={() => setEmailOpen(true)} />
        ) : null}
        {canPay && wallet ? (
          <SendMoneyButton
            recipientName={profile.name}
            recipientPhoto={profile.profilePhoto}
            recipientPosition={profile.position}
            wallet={wallet}
            renderTrigger={(openIt) => (
              <Tile icon={<Wallet className="h-[22px] w-[22px]" />} label="Pay" onClick={openIt} />
            )}
          />
        ) : null}
        <ShareQrDialog
          profileId={shareId}
          profile={profile}
          contact={contact}
          links={links}
          socials={socials}
          slugMode={slugMode}
          trigger={shareTrigger}
        />
      </div>

      {/* After the big button scrolls away, Save contact stays in reach */}
      {stickyOn && (
        <div className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-[480px] lg:hidden px-4 pb-5 pt-3 [background:linear-gradient(180deg,transparent,var(--c-bg)_40%)]">
          <button
            onClick={saveContact}
            className="flex h-14 w-full items-center justify-center gap-2.5 rounded-2xl bg-[var(--c-ac)] text-base font-bold text-[var(--c-on)] shadow-lg"
          >
            <Download className="h-5 w-5" strokeWidth={2.2} />
            Save contact
          </button>
        </div>
      )}

      {/* the share-your-details sheet */}
      {isDesktop ? (
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent style={themeVars} className="border-[var(--c-bd)] bg-[var(--c-sheet)] p-0 text-[var(--c-tx)] sm:max-w-md">
            <DialogTitle className="sr-only">Share your details with {ownerName}</DialogTitle>
            <div className="pt-6">{sheetBody}</div>
          </DialogContent>
        </Dialog>
      ) : (
        <Drawer open={open} onOpenChange={setOpen}>
          <DrawerContent style={themeVars} className="border-[var(--c-bd)] bg-[var(--c-sheet)] text-[var(--c-tx)]">
            <DrawerTitle className="sr-only">Share your details with {ownerName}</DrawerTitle>
            {sheetBody}
          </DrawerContent>
        </Drawer>
      )}

      {/* several emails */}
      <Drawer open={emailOpen} onOpenChange={setEmailOpen}>
        <DrawerContent style={themeVars} className="border-[var(--c-bd)] bg-[var(--c-sheet)] text-[var(--c-tx)]">
          <div className="px-5 pb-6">
            <div className="mb-3 flex items-center justify-between">
              <DrawerTitle className="font-[family-name:var(--font-card-display)] text-[22px] font-bold">Email</DrawerTitle>
              <button aria-label="Close" onClick={() => setEmailOpen(false)} className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--c-bd)]">
                <X className="h-[18px] w-[18px]" />
              </button>
            </div>
            <div className="flex flex-col gap-2.5">
              {emails.map((e) => (
                <a key={e} href={`mailto:${e}`} className="flex min-h-[56px] items-center gap-3 rounded-2xl border border-[var(--c-bd)] bg-[var(--c-surf)] px-4 text-[15px] font-medium">
                  <Mail className="h-5 w-5 text-[var(--c-ac)]" />
                  <span className="truncate">{e}</span>
                </a>
              ))}
            </div>
          </div>
        </DrawerContent>
      </Drawer>
    </div>
  );
}
