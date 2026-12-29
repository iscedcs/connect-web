import {
  BarChart3, Bell, Contact, Crown, Gift, HelpCircle, Home, Layers, Link as LinkIcon,
  Nfc, QrCode, Settings, ShoppingBag, Users, Wallet, Wrench,
} from "lucide-react";

export interface NavItem {
  label: string;
  href: string;
  icon: React.ElementType;
  exact?: boolean;
  external?: boolean;
}

export interface NavGroup {
  label?: string;
  items: NavItem[];
}

export const STORE_URL = "https://isce.tech/store";

/** The signed-in menu, shared by the desktop sidebar and the mobile "More" sheet. */
export function navGroups(slug?: string | null): NavGroup[] {
  return [
    { items: [{ label: "Dashboard", href: "/dashboard", icon: Home, exact: true }] },
    {
      label: "My card",
      items: [
        { label: "My cards", href: "/profiles", icon: Contact, exact: true },
        { label: "Card content", href: "/connect/links", icon: LinkIcon },
        { label: "Look & layout", href: "/settings/connect-config", icon: Layers },
        ...(slug
          ? [{ label: "Share & QR", href: `/profiles/${slug}/preview`, icon: QrCode }]
          : []),
      ],
    },
    {
      label: "People",
      items: [
        { label: "Contacts", href: "/contacts", icon: Users },
        { label: "Analytics", href: "/analytics", icon: BarChart3 },
        { label: "Notifications", href: "/notifications", icon: Bell },
      ],
    },
    {
      label: "Earn & pay",
      items: [
        { label: "Wallet", href: "/wallet", icon: Wallet },
        { label: "Artisan", href: "/connect/artisan", icon: Wrench },
        { label: "Referrals", href: "/referral", icon: Gift },
      ],
    },
    {
      label: "Devices",
      items: [
        { label: "Devices", href: "/wearables", icon: Nfc },
        { label: "Buy a device", href: STORE_URL, icon: ShoppingBag, external: true },
      ],
    },
    { label: "Business", items: [{ label: "LYNCON Plus", href: "/cp", icon: Crown }] },
    {
      label: "Account",
      items: [
        { label: "Plan", href: "/settings/subscription", icon: Crown },
        { label: "Settings", href: "/settings", icon: Settings, exact: true },
        { label: "Help", href: "/support", icon: HelpCircle },
      ],
    },
  ];
}

export function isActive(pathname: string, item: NavItem): boolean {
  if (item.external) return false;
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(item.href + "/");
}
