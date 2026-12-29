"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import ProfileQuickSwitch from "@/components/pages/cardholder/home/profile-quick-switch";
import { getAvatarInitials, cn } from "@/lib/utils";
import type { ShellData } from "@/lib/services/shell-data";
import { isActive, navGroups } from "../nav-config";

export default function DesktopSidebar({ shell }: { shell: ShellData }) {
  const pathname = usePathname();
  const current = shell.profiles.find((p) => p.is_default) ?? shell.profiles[0];
  const position = current ? shell.profiles.indexOf(current) + 1 : 0;

  return (
    <aside className="sticky top-0 hidden h-svh w-[260px] shrink-0 flex-col border-r border-white/8 lg:flex">
      <div className="flex flex-col gap-4 px-4 pt-5 pb-2">
        <Link href="/dashboard" className="flex px-3" aria-label="LYNCON dashboard">
          {/* White logo: the app is always dark. */}
          <Image src="/assets/logo/white-transparent.png" alt="LYNCON" width={119} height={28} priority className="h-[26px] w-auto" />
        </Link>

        {current && (
          <div className="relative flex items-center gap-3 rounded-[14px] border border-white/10 bg-[#131313] p-3">
            <Link href="/profiles" className="flex min-w-0 flex-1 items-center gap-3 pr-8">
              <span className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white/10 text-xs font-bold">
                {current.profilePhoto?.startsWith("http") ? (
                  <Image src={current.profilePhoto} alt="" width={36} height={36} unoptimized className="size-full object-cover" />
                ) : (
                  getAvatarInitials(current.name || "Card")
                )}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-[#F5F3EE]">{current.name || "Unnamed card"}</span>
                <span className="block text-xs text-[#9A9A9A]">
                  {current.is_default ? "Default card · " : ""}{position} of {shell.profiles.length}
                </span>
              </span>
            </Link>
            <ProfileQuickSwitch
              currentProfileId={current.id}
              profiles={shell.profiles}
              accessToken={shell.accessToken}
              className="!right-3 !bottom-auto !top-1/2 -translate-y-1/2 [&>button]:!border-0 [&>button]:!bg-transparent [&>button]:!shadow-none [&>button:focus:not(:focus-visible)]:!ring-0"
            />
          </div>
        )}
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-4 pt-3 pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <nav aria-label="Main" className="flex flex-col gap-5">
          {navGroups(current?.slug).map((group, i) => (
            <div key={group.label ?? i} className="flex flex-col gap-0.5">
              {group.label && (
                <span className="px-3 pb-1 font-mono text-[11px] uppercase tracking-widest text-[#9A9A9A]">{group.label}</span>
              )}
              {group.items.map((item) => {
                const active = isActive(pathname, item);
                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    target={item.external ? "_blank" : undefined}
                    rel={item.external ? "noopener noreferrer" : undefined}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex min-h-10 items-center gap-3 rounded-[10px] px-3 text-sm font-medium transition-colors",
                      active ? "bg-cp-primary/12 text-[#F5F3EE]" : "text-[#B8B8B8] hover:bg-white/5 hover:text-white",
                    )}
                  >
                    <item.icon className="size-4 shrink-0" />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
      </div>

      {/* Outside the scrolling part, so the plan is always in view. */}
      {shell.plan && (
        <div className="shrink-0 px-4 pt-2 pb-4">
          <Link href="/settings/subscription" className="flex flex-col gap-1.5 rounded-2xl border border-cp-primary/35 bg-cp-primary/6 p-4">
            <span className="text-sm font-semibold text-[#F5F3EE]">{shell.plan.summary}</span>
            <span className="text-[13px] font-semibold text-cp-primary">{shell.plan.free ? "See plans" : "Manage plan"}</span>
          </Link>
        </div>
      )}

    </aside>
  );
}
