"use client";

import { Contact2, CreditCard, LayoutDashboard, LogOut, Menu, Wallet } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { isActive, navGroups, type NavItem } from "../nav-config";

const ITEMS: NavItem[] = [
  { label: "Home", href: "/dashboard", icon: LayoutDashboard },
  { label: "My card", href: "/connect/links", icon: CreditCard },
  { label: "Contacts", href: "/contacts", icon: Contact2 },
  { label: "Wallet", href: "/wallet", icon: Wallet },
];

const itemClass = (active: boolean) =>
  cn(
    "flex min-h-11 min-w-14 flex-col items-center justify-center gap-1 rounded-lg px-2 py-2 text-[11px] font-medium",
    active ? "text-cp-primary" : "text-[#9A9A9A] hover:text-white",
  );

/** Bottom bar on phones. "More" holds everything the bar has no room for. */
export default function MobileBottomNav({ slug }: { slug?: string | null }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const inBar = ITEMS.some((item) => isActive(pathname, item));

  return (
    <nav aria-label="Main" className="lg:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-white/8 bg-[#0B0B0B]">
      <div className="max-w-md mx-auto flex items-center justify-around px-2 py-1">
        {ITEMS.map((item) => {
          const active = isActive(pathname, item);
          return (
            <Link key={item.href} href={item.href} className={itemClass(active)} aria-current={active ? "page" : undefined}>
              <item.icon className="size-5" />
              {item.label}
            </Link>
          );
        })}
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger className={itemClass(!inBar || open)}>
            <Menu className="size-5" />
            More
          </SheetTrigger>
          <SheetContent side="bottom" className="max-h-[85svh] overflow-y-auto border-white/10 bg-[#0B0B0B] px-4 pb-8 text-[#F5F3EE]">
            <SheetTitle className="pt-4 text-lg">Menu</SheetTitle>
            {navGroups(slug).map((group, i) => (
              <div key={group.label ?? i} className="flex flex-col">
                {group.label && (
                  <span className="px-2 pb-1 font-mono text-[11px] uppercase tracking-widest text-[#9A9A9A]">{group.label}</span>
                )}
                {group.items.map((item) => (
                  <Link
                    key={item.label}
                    href={item.href}
                    target={item.external ? "_blank" : undefined}
                    rel={item.external ? "noopener noreferrer" : undefined}
                    onClick={() => setOpen(false)}
                    className={cn("flex min-h-11 items-center gap-3 rounded-[10px] px-2 text-sm font-medium", isActive(pathname, item) && "bg-cp-primary/12")}
                  >
                    <item.icon className="size-4" />
                    {item.label}
                  </Link>
                ))}
              </div>
            ))}
            <Link href="/auth/logout" prefetch={false} className="flex min-h-11 items-center gap-3 px-2 text-sm font-medium text-red-300">
              <LogOut className="size-4" />
              Sign out
            </Link>
          </SheetContent>
        </Sheet>
      </div>
    </nav>
  );
}
