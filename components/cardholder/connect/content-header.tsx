"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { label: "Links", href: "/content/links" },
  { label: "Contact details", href: "/content/contact" },
  { label: "Socials", href: "/content/socials" },
  { label: "Videos", href: "/content/videos" },
  { label: "Meetings", href: "/content/meetings" },
  { label: "Appointments", href: "/content/appointments" },
  { label: "Files", href: "/content/files" },
  { label: "Forms", href: "/content/forms" },
  { label: "Music", href: "/content/spotify" },
  { label: "Shop", href: "/content/shop" },
];

/** Title block shared by the card content screens. */
export default function ContentHeader({
  title,
  text,
  actions,
  tabs = true,
}: {
  title: string;
  text: string;
  actions?: React.ReactNode;
  tabs?: boolean;
}) {
  const pathname = usePathname();

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div className="flex min-w-0 flex-col gap-2.5">
          <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#9A9A9A]">Card content</span>
          <h1 className="text-[28px] font-bold leading-[1.05] tracking-[-0.035em] lg:text-4xl">{title}</h1>
          <p className="max-w-[640px] text-base leading-normal text-[#B8B5AE]">{text}</p>
        </div>
        {actions && <div className="flex flex-wrap gap-2.5">{actions}</div>}
      </div>
      {tabs && (
        <nav aria-label="Card content" className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-wrap lg:overflow-visible lg:px-0">
          {TABS.map((tab) => (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={pathname === tab.href ? "page" : undefined}
              className="flex min-h-10 shrink-0 items-center rounded-full border border-white/12 px-4 text-sm font-medium text-[#C9C6BF] hover:bg-white/5 aria-[current=page]:border-transparent aria-[current=page]:bg-cp-primary/15 aria-[current=page]:text-cp-primary"
            >
              {tab.label}
            </Link>
          ))}
        </nav>
      )}
    </>
  );
}
