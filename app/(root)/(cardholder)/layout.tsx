import { getShellData } from "@/lib/services/shell-data";
import ConnectDesktopShell from "@/components/shared/layout/desktop/desktop-shell";
import MobileBottomNav from "@/components/shared/layout/mobile/mobile-bottom-nav";

export default async function CardholderLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const shell = await getShellData();

  return (
    <ConnectDesktopShell shell={shell}>
      {/* Mobile: constrain to card width + bottom nav padding */}
      <div className="max-w-md mx-auto lg:max-w-none lg:mx-0 pb-16 lg:pb-0">
        {children}
      </div>
      <MobileBottomNav slug={(shell.profiles.find((p) => p.is_default) ?? shell.profiles[0])?.slug} />
    </ConnectDesktopShell>
  );
}
