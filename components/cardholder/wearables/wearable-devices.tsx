"use client";

import Link from "next/link";
import WearablesCarousel from "./wearable-carousel";
import PageTitle, { GHOST, PANEL, PRIMARY, Screen } from "@/components/cardholder/page-title";
import { STORE_URL } from "@/components/shared/layout/nav-config";

export default function WearablesScreen() {
  return (
    <Screen narrow>
      <PageTitle
        eyebrow="Devices"
        title="Wearables"
        text="NFC cards, wristbands and stickers that open your card with a tap."
        actions={
          <>
            <Link href="/connect" className={PRIMARY}>
              Pair a device
            </Link>
            <Link href="/devices" className={GHOST}>
              My devices
            </Link>
          </>
        }
      />
      <section className={`${PANEL} px-5 py-8`}>
        <WearablesCarousel />
      </section>
      <p className="text-sm text-[#9A9A9A]">
        Need one?{" "}
        <a href={STORE_URL} className="font-medium text-cp-primary hover:underline">
          Buy a card, sticker or wristband
        </a>
        .
      </p>
    </Screen>
  );
}
