import Link from "next/link";
import { ChevronRight, Gift, Nfc, Wrench } from "lucide-react";
import type { WalletStatusInfo } from "@/lib/services/wallet";
import { STORE_URL } from "@/components/shared/layout/nav-config";

const tile = "rounded-[20px] border border-white/10 bg-[#131313] p-6 transition-colors hover:border-white/20";

export function WalletTile({ wallet }: { wallet: WalletStatusInfo | null }) {
  const ready = wallet?.kycStatus === "BVN_VERIFIED" && !!wallet.virtualAccountNumber;
  const pending = wallet?.kycStatus === "BVN_SUBMITTED";
  return (
    <Link href={ready ? "/wallet" : "/bvn"} className={`${tile} flex flex-col gap-2`}>
      <span className="flex items-center justify-between">
        <span className="font-mono text-[11px] uppercase tracking-widest text-[#9A9A9A]">Fiscus wallet</span>
        <ChevronRight className="size-4" />
      </span>
      {ready ? (
        <>
          <span className="break-words text-[28px] font-bold tracking-tight tabular-nums">
            ₦{(wallet.balance ?? 0).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
          <span className="text-[13px] text-[#9A9A9A]">
            Account {wallet.virtualAccountNumber}
            {wallet.virtualAccountBank ? ` · ${wallet.virtualAccountBank}` : ""}
          </span>
        </>
      ) : (
        <span className="text-sm text-[#B8B5AE]">
          {!wallet
            ? "We couldn't load your wallet just now."
            : pending
              ? "BVN verification in progress."
              : "Verify your BVN to receive payments."}
        </span>
      )}
    </Link>
  );
}

export function PromoTiles({ isArtisan, referralCode, joined }: { isArtisan: boolean; referralCode?: string | null; joined?: number }) {
  const tiles = [
    { href: STORE_URL, external: true, icon: Nfc, title: "Get a card, sticker or wristband", text: "Share with one tap instead of a QR code." },
    isArtisan
      ? { href: "/connect/artisan", icon: Wrench, title: "Your artisan profile", text: "See your bookings, services and reviews." }
      : { href: "/connect/artisan/setup", icon: Wrench, title: "Offer your services", text: "Get booked and paid through your card." },
    {
      href: "/referral",
      icon: Gift,
      title: "Invite friends, earn ₦500 a card",
      text: referralCode
        ? `Your code: ${referralCode} · ${joined ?? 0} joined so far`
        : "You earn when someone you invite buys a card.",
    },
  ];
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {tiles.map((t) => (
        <Link
          key={t.title}
          href={t.href}
          target={t.external ? "_blank" : undefined}
          rel={t.external ? "noopener noreferrer" : undefined}
          className={`${tile} flex flex-col gap-2.5`}
        >
          <t.icon className="size-5 text-cp-primary" />
          <span className="text-[17px] font-semibold">{t.title}</span>
          <span className="break-words text-sm text-[#9A9A9A]">{t.text}</span>
        </Link>
      ))}
    </div>
  );
}
