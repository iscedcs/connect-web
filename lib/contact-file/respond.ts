import "server-only";
import { BASE_URLS } from "@/lib/const";
import { getPlatformInfo } from "@/lib/connect-social/detect-platform";
import { buildContactFile, type ContactFile } from "./build";
import { contactPhoto } from "./photo";

const isEmail = (s: any) => s.platform?.toLowerCase() === "email" || s.icon === "email";

/** What goes in the file, from the public card answer. It only holds what visitors can see. */
export function contactFromCard(data: any, cardUrl: string): ContactFile {
  const profile = data?.profile ?? {};
  const socials: any[] = data?.socials ?? [];
  const numbers = [data?.contact?.primary, ...(data?.contact?.others ?? [])];

  return {
    name: profile.name ?? "",
    title: profile.position,
    company: profile.company,
    phones: numbers
      .filter((p) => p?.phone_number)
      .map((p) => ({ number: String(p.phone_number), label: p.label })),
    emails: socials
      .filter(isEmail)
      .map((s) => String(s.username || s.url || "").replace(/^mailto:/i, ""))
      .filter((e) => e.includes("@")),
    websites: [
      { url: cardUrl, label: "LYNCON card" },
      ...socials
        .filter((s) => !isEmail(s))
        .map((s) => {
          const info = getPlatformInfo(s);
          return { url: info.actionUrl, label: info.displayName };
        }),
      ...(data?.links ?? []).map((l: any) => ({ url: l.url, label: l.title })),
    ].filter((w) => /^https?:\/\//i.test(w.url ?? "")),
  };
}

/** Serves the contact file for the card found at `apiPath`. */
export async function contactFileResponse(apiPath: string, cardPath: string) {
  const base = BASE_URLS.CONNECT_API;
  if (!base) return new Response("API not configured", { status: 503 });

  let data: any = null;
  try {
    const res = await fetch(`${base}${apiPath}`, {
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
    if (!res.ok) return new Response("Profile not found", { status: 404 });
    data = (await res.json())?.data ?? null;
  } catch {
    return new Response("Failed to fetch profile", { status: 502 });
  }
  if (!data) return new Response("Profile not found", { status: 404 });

  const contact = contactFromCard(data, `${process.env.NEXT_PUBLIC_URL ?? ""}${cardPath}`);
  contact.photo = await contactPhoto(data.profile?.profilePhoto);

  // Accents are dropped from the file name only; the contact itself keeps them.
  const fileName =
    contact.name
      .normalize("NFD")
      .replace(/[^a-zA-Z0-9-_ ]/g, "")
      .trim()
      .replace(/\s+/g, "-") || "contact";

  return new Response(buildContactFile(contact), {
    status: 200,
    headers: {
      "Content-Type": "text/vcard; charset=utf-8",
      "Content-Disposition": `attachment; filename="${fileName}.vcf"`,
      "Cache-Control": "no-store",
    },
  });
}
