import type { ShellData } from "@/lib/services/shell-data";
import { Geist_Mono, Inter_Tight } from "next/font/google";
import DesktopNavbar from "./desktop-navbar";
import DesktopSidebar from "./desktop-sidebar";

const sans = Inter_Tight({ subsets: ["latin"] });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" });

/**
 * Shell for the signed-in pages.
 *   - lg+: 260px menu and the page together in one centred block (up to 1440px);
 *          the whole window scrolls, with the menu and header held in place
 *   - <lg: just the page (the mobile bar is added by the layout)
 */
export default function ConnectDesktopShell({
  children,
  shell,
}: {
  children: React.ReactNode;
  shell: ShellData;
}) {
  return (
    <div className={`${sans.className} ${mono.variable} h-svh w-full overflow-y-auto overflow-x-hidden bg-[#0B0B0B] [color-scheme:dark]`}>
      <div className="mx-auto flex min-h-full w-full max-w-[1440px] min-[1441px]:border-x min-[1441px]:border-white/8">
        <DesktopSidebar shell={shell} />
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="sticky top-0 z-30 hidden lg:block">
            <DesktopNavbar shell={shell} />
          </div>
          <main className="relative w-full flex-1">{children}</main>
        </div>
      </div>
    </div>
  );
}
