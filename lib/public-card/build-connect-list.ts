import { getPlatformInfo } from "@/lib/connect-social/detect-platform";
import { ICONS } from "@/lib/const";
import { linkIcon, linkPicture } from "@/lib/connect-links/get-favicon";

/** One flat list of everything the owner put on the card (same for card taps and QR/links). */
export function buildConnectList(data: any) {
  const list: any[] = [];

  data.spotify?.forEach((item: any) =>
    list.push({ id: item.id, title: item.title, url: item.url, icon: ICONS.spotify }),
  );
  data.meetings?.forEach((m: any) =>
    list.push({ id: m.id, title: "Calendly", url: m.url, icon: ICONS.calendly }),
  );
  data.videos?.forEach((v: any) =>
    list.push({ id: v.id, title: v.title, url: v.url, icon: ICONS.youtube }),
  );
  data.files?.forEach((f: any) =>
    list.push({ id: f.id, title: f.title, url: f.url, icon: ICONS.file }),
  );
  data.socials?.forEach((s: any) => {
    if (s.platform?.toLowerCase() === "email" || s.icon === "email") return;
    const platformInfo = getPlatformInfo(s);
    list.push({
      id: s.id,
      title: platformInfo.displayName,
      url: platformInfo.actionUrl,
      icon: platformInfo.icon,
      platform: platformInfo.platform,
      username: s.username,
      label: s.label,
      originalPlatform: s.platform,
    });
  });
  data.links?.forEach((l: any) =>
    list.push({ id: l.id, linkId: l.id, title: l.title, url: l.url, icon: linkIcon(l.url), picture: linkPicture(l.image) }),
  );
  data.forms?.forEach((f: any) =>
    list.push({ id: f.id, title: f.title, url: f.url, icon: ICONS.google_forms }),
  );
  data.appointments?.forEach((a: any) =>
    list.push({
      id: a.id,
      type: "appointment",
      title: a.label || "Book An Appointment With me",
      url: a.url,
      icon: ICONS.appointments,
    }),
  );
  data.wallets?.forEach((w: any) =>
    list.push({
      id: w.id,
      title: w.network || "Crypto Wallet",
      url: w.address,
      icon: ICONS.bitcoin,
    }),
  );

  return list;
}
