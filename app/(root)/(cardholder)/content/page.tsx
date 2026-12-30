import Link from "next/link";
import { redirect } from "next/navigation";
import {
  AtSign, CalendarCheck, CalendarDays, ChevronRight, Eye, FileText, FolderOpen,
  Layers, Link as LinkIcon, Music2, ShoppingBag, Sparkles, Users, Video,
} from "lucide-react";
import { getAuthInfo } from "@/actions/auth";
import ContentHeader from "@/components/cardholder/connect/content-header";
import { aiConnectorUrl } from "@/lib/ai/config";
import { getConnectModules } from "@/lib/services/connect-modules";
import { getDefaultProfile } from "@/lib/services/default-profile";

export const dynamic = "force-dynamic";

/** How many items a section's list call returned. */
function countOf(data: any): number | null {
  if (typeof data?.pagination?.total === "number") return data.pagination.total;
  const list = data && Object.values(data).find(Array.isArray);
  return list ? (list as unknown[]).length : null;
}

export default async function CardContentPage() {
  const auth = await getAuthInfo();
  if ("error" in auth || auth.isExpired) redirect("/");

  const profile = await getDefaultProfile(auth.accessToken);
  const modules = profile ? await getConnectModules(profile.id, auth.accessToken) : null;

  const sections = [
    { title: "Links", text: "Website, menu, anything with a link", href: "links", icon: LinkIcon, count: countOf(modules?.links), one: "link", many: "links" },
    { title: "Contact details", text: "Phone numbers people save", href: "contact", icon: AtSign, count: countOf(modules?.contact), one: "number", many: "numbers" },
    { title: "Socials", text: "WhatsApp, Instagram, TikTok and more", href: "socials", icon: Users, count: countOf(modules?.socials), one: "account", many: "accounts" },
    { title: "Videos", text: "YouTube and Vimeo showreels", href: "videos", icon: Video, count: countOf(modules?.videos), one: "video", many: "videos" },
    { title: "Meetings", text: "Zoom, Meet and Teams links", href: "meetings", icon: CalendarDays, count: countOf(modules?.meetings), one: "meeting link", many: "meeting links" },
    { title: "Appointments", text: "Calendly and booking pages", href: "appointments", icon: CalendarCheck, count: countOf(modules?.appointments), one: "booking link", many: "booking links" },
    { title: "Files", text: "Menus, price lists, PDFs", href: "files", icon: FolderOpen, count: countOf(modules?.files), one: "file", many: "files" },
    { title: "Forms", text: "Enquiry forms that land in your inbox", href: "forms", icon: FileText, count: countOf(modules?.forms), one: "form", many: "forms" },
    { title: "Music", text: "Playlists, albums and podcasts", href: "spotify", icon: Music2, count: countOf(modules?.spotify), one: "item", many: "items" },
    { title: "Shop", text: "Products from your LYDYA store", href: "shop", icon: ShoppingBag, count: null, one: "", many: "" },
  ];

  const pill = "inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold";

  return (
    <main className="mx-auto flex w-full max-w-[1180px] flex-col gap-7 px-4 py-5 text-[#F5F3EE] lg:px-8 lg:pb-16 lg:pt-9">
      <ContentHeader
        tabs={false}
        title="What’s on your card"
        text={profile ? `Everything here shows on ${profile.name}.` : "Make a card first, then add to it."}
        actions={
          <>
            <Link href="/settings/connect-config" className={`${pill} border border-white/28 hover:bg-white/5`}>
              <Layers className="size-4" />
              Look and layout
            </Link>
            {profile?.slug && (
              <Link href={`/profiles/${profile.slug}/preview`} className={`${pill} bg-cp-primary text-cp-on-primary hover:bg-cp-primary-hover`}>
                <Eye className="size-4" />
                Preview card
              </Link>
            )}
          </>
        }
      />
      {profile && aiConnectorUrl() && (
        <Link
          href="/settings/ai-assistants#fill-card"
          className="flex min-h-11 items-center gap-3 rounded-[20px] border border-white/10 bg-[#131313] px-5 py-3.5 text-sm hover:border-white/24"
        >
          <Sparkles className="size-5 shrink-0 text-cp-primary" />
          <span className="flex-1">Already use Claude or ChatGPT? Let it fill in your card.</span>
          <ChevronRight className="size-5 shrink-0 text-[#6B6B6B]" />
        </Link>
      )}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {sections.map((s) => (
          <Link
            key={s.href}
            href={`/content/${s.href}`}
            className="flex flex-col gap-3 rounded-[20px] border border-white/10 bg-[#131313] p-[22px] hover:border-white/24"
          >
            <span className="flex items-start justify-between">
              <span className="flex size-11 items-center justify-center rounded-xl bg-cp-primary/12 text-cp-primary">
                <s.icon className="size-5" />
              </span>
              <ChevronRight className="size-5 text-[#6B6B6B]" />
            </span>
            <span className="text-[17px] font-semibold">{s.title}</span>
            <span className="text-sm leading-[1.45] text-[#9A9A9A]">{s.text}</span>
            {s.count !== null && (
              <span className="text-[13px] font-semibold text-cp-primary">
                {s.count} {s.count === 1 ? s.one : s.many}
              </span>
            )}
          </Link>
        ))}
      </div>
    </main>
  );
}
