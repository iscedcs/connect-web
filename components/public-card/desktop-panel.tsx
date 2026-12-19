"use client";

import { useEffect, useState, type CSSProperties } from "react";
import QRCode from "qrcode";
import { Download } from "lucide-react";

/** Wide screens only: scan to open the card on a phone, or save the contact here. */
export default function DesktopPanel({
  themeVars,
  path,
}: {
  themeVars: CSSProperties;
  /** "/p/ada" or "/customer/CODE" */
  path: string;
}) {
  const [qr, setQr] = useState<string | null>(null);

  useEffect(() => {
    const base = process.env.NEXT_PUBLIC_URL || window.location.origin;
    QRCode.toDataURL(`${base}${path}?scan=1`, { margin: 1, width: 360 })
      .then(setQr)
      .catch(() => setQr(null));
  }, [path]);

  return (
    <aside
      style={themeVars}
      aria-label="Open on your phone"
      className="sticky top-10 hidden w-[300px] shrink-0 self-start rounded-3xl border border-[var(--c-bd)] bg-[var(--c-surf)] p-6 text-center text-[var(--c-tx)] lg:block"
    >
      <div className="mx-auto w-[200px] rounded-[20px] bg-white p-3.5">
        {qr ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={qr} alt="QR code that opens this card" className="h-full w-full" />
        ) : (
          <div className="aspect-square animate-pulse rounded-lg bg-neutral-200" />
        )}
      </div>
      <h2 className="mb-1.5 mt-[18px] font-[family-name:var(--font-card-display)] text-xl font-bold">
        Scan to save on your phone
      </h2>
      <p className="mb-[18px] text-sm leading-relaxed text-[var(--c-mu)]">
        Or save the contact here, straight to your computer.
      </p>
      <button
        onClick={() => window.dispatchEvent(new Event("lyncon:save-contact"))}
        className="flex h-[52px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-2xl bg-[var(--c-ac)] text-base font-bold text-[var(--c-on)]"
      >
        <Download className="h-5 w-5" strokeWidth={2.2} />
        Save contact
      </button>
    </aside>
  );
}
