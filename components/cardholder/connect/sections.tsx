"use client";

import { useState } from "react";
import { AtSign, CalendarCheck, CalendarDays, FileText, Link as LinkIcon, Music2, Phone, Video } from "lucide-react";
import ContentSection, { bareUrl, toHttps, type Raw, type SectionConfig } from "@/components/cardholder/connect/content-section";
import FormsModal from "@/components/forms/form-modal";
import { URLS } from "@/lib/const";
import { uploadAsset } from "@/lib/client-upload";
import { generateChecksum } from "@/lib/spaces/checksum";
import { fetchSpotifyMetadata } from "@/lib/autofetch-metadata";
import { getFaviconFromUrl, linkPicture } from "@/lib/connect-links/get-favicon";
import { detectAppointmentProvider } from "@/lib/connect-appointments/detect-provider";
import { detectMeetingProvider, providerLabel } from "@/lib/connect-meetings/providers";
import { autoLabel, detectSocialPlatform } from "@/lib/connect-social/detect-provider";
import { detectSpotifyType } from "@/lib/connect-spotify/detect-type";

/** The website's own icon, or the section's mark when there is none. */
function SiteIcon({ url, fallback }: { url: string; fallback: React.ReactNode }) {
  const [failed, setFailed] = useState(false);
  if (failed || !/^https?:\/\//i.test(url)) return <>{fallback}</>;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={getFaviconFromUrl(url)} alt="" className="size-5 rounded" onError={() => setFailed(true)} />;
}

const URL_FIELD = { name: "url", label: "Link", placeholder: "https://", type: "url" } as const;

const links: SectionConfig = {
  title: "Links",
  text: "Buttons on your card that open a web page.",
  one: "link",
  many: "links",
  addLabel: "Add a link",
  listKey: "links",
  paths: { all: URLS.links.all, add: URLS.links.add, update: URLS.links.update, delete: URLS.links.delete, restore: URLS.links.restore, visible: URLS.links.visible, showAll: URLS.links.all_visible, reorder: URLS.links.reorder },
  row: (i) => {
    const picture = linkPicture(i.image);
    const taps: number | undefined = i.clicksThisMonth;
    return {
      title: i.title,
      sub: bareUrl(i.url),
      href: i.url,
      // eslint-disable-next-line @next/next/no-img-element
      icon: picture ? <img src={picture} alt="" className="size-full object-cover" /> : <SiteIcon url={i.url} fallback={<LinkIcon className="size-4" />} />,
      note: taps === undefined ? undefined : `${taps} ${taps === 1 ? "tap" : "taps"} this month`,
    };
  },
  form: {
    fields: [
      { name: "title", label: "Title", placeholder: "e.g. My website" },
      URL_FIELD,
      { name: "image", label: "Picture (optional)", type: "picture", hint: "Shown on your card instead of the website's icon." },
    ],
    values: (i) => ({ title: i?.title ?? "", url: i?.url ?? "", image: linkPicture(i?.image) ?? "" }),
    body: async (v, { item, count, visible, file }) => {
      if (!v.title.trim() || !v.url.trim()) return "Add a title and a link";
      if (file && !file.type.startsWith("image/")) return "Choose an image for the picture";
      const picture = file ? (await uploadAsset(file, "link-pictures")).url : null;
      const removed = item && linkPicture(item.image) && !v.image;
      return {
        title: v.title.trim(),
        url: toHttps(v.url),
        is_visible: visible,
        ...(item ? {} : { image: "globe", order: count + 1 }),
        ...(picture ? { image: picture } : removed ? { image: "" } : {}),
      };
    },
  },
};

const contacts: SectionConfig = {
  title: "Contact details",
  text: "Phone numbers people can save from your card.",
  one: "number",
  many: "numbers",
  addLabel: "Add a number",
  listKey: "contacts",
  paths: { all: URLS.profile_contact.all, add: URLS.profile_contact.add, update: URLS.profile_contact.update, delete: URLS.profile_contact.delete, restore: URLS.profile_contact.restore, visible: URLS.profile_contact.visible, showAll: URLS.profile_contact.all_visible },
  row: (i) => ({ title: i.phone_number, sub: i.label || "Phone", href: `tel:${i.phone_number}`, icon: <Phone className="size-4" />, badge: i.is_primary ? "Primary" : undefined }),
  star: { path: URLS.profile_contact.primary, active: (i) => Boolean(i.is_primary), label: "Make primary", done: "Primary number changed" },
  // Hiding or deleting the primary number passes the role to the oldest one shown.
  alsoChanged: (data) => data?.new_main && `${data.new_main.phone_number} is now your primary number`,
  form: {
    fields: [
      { name: "label", label: "Label", placeholder: "e.g. Office" },
      { name: "phone", label: "Phone number", placeholder: "+234 803 000 0000", hint: "Start with the country code." },
    ],
    values: (i) => ({ label: i?.label ?? "", phone: i?.phone_number ?? "" }),
    body: (v, { item, visible }) => {
      const phone = v.phone.replace(/[\s()-]/g, "");
      if (!v.label.trim() || !phone) return "Add a label and a phone number";
      if (!/^\+\d{7,15}$/.test(phone)) return "Start the number with the country code, like +234";
      return { label: v.label.trim(), phone_number: phone, is_visible: visible, ...(item ? {} : { is_primary: false }) };
    },
  },
};

const socials: SectionConfig = {
  title: "Socials",
  text: "Where people can follow or message you.",
  one: "account",
  many: "accounts",
  addLabel: "Add an account",
  listKey: "socials",
  paths: { all: URLS.profile_social.all, add: URLS.profile_social.add, update: URLS.profile_social.update, delete: URLS.profile_social.delete, restore: URLS.profile_social.restore, visible: URLS.profile_social.visible, showAll: URLS.profile_social.all_visible },
  row: (i) => ({ title: i.label || i.platform, sub: bareUrl(i.value), href: /^https?:/i.test(i.value) ? i.value : undefined, icon: <SiteIcon url={i.value} fallback={<AtSign className="size-4" />} /> }),
  form: {
    fields: [
      { name: "value", label: "Profile link or email", placeholder: "https://linkedin.com/in/username", type: "url" },
      { name: "platform", label: "Platform", type: "readonly" },
      { name: "label", label: "Label", placeholder: "e.g. Business", hint: "Two accounts on one platform? Label them, such as Personal and Business." },
    ],
    values: (i) => ({ value: i?.value ?? "", platform: i?.platform ?? "Unknown", label: i?.label ?? "" }),
    change: (name, v, touched, item) => {
      if (name !== "value" || item || v.value.trim().length <= 5) return v;
      const platform = detectSocialPlatform(v.value);
      return { ...v, platform, label: touched.has("label") ? v.label : autoLabel(platform) };
    },
    body: (v, { item, count, visible }) => {
      if (!v.value.trim()) return "Add a link or an email";
      const detected = detectSocialPlatform(v.value);
      const email = detected === "Email";
      return {
        platform: email ? "Email" : v.platform,
        label: v.label || (email ? "Email" : autoLabel(detected)),
        value: email ? v.value.trim().replace(/^mailto:/i, "") : v.value.trim(),
        is_visible: visible,
        ...(item ? {} : { order: count + 1 }),
      };
    },
  },
};

const videoPlatform = (url: string) => (/youtu\.?be/i.test(url) ? "youtube" : /vimeo/i.test(url) ? "vimeo" : "others");

const videos: SectionConfig = {
  title: "Videos",
  text: "YouTube and Vimeo showreels on your card.",
  one: "video",
  many: "videos",
  addLabel: "Add a video",
  listKey: "videos",
  paths: { all: URLS.videos.all, add: URLS.videos.add, update: URLS.videos.update, delete: URLS.videos.delete, restore: URLS.videos.restore, visible: URLS.videos.visible, showAll: URLS.videos.all_visible },
  row: (i) => ({ title: i.title || "Video", sub: bareUrl(i.url), href: i.url, icon: <Video className="size-4" />, badge: i.is_featured ? "Featured" : undefined }),
  star: { path: URLS.videos.feature, active: (i) => Boolean(i.is_featured), label: "Feature this video", done: "Featured video changed", toggles: true },
  form: {
    fields: [
      { ...URL_FIELD, placeholder: "https://youtu.be/abc123" },
      { name: "title", label: "Title", placeholder: "Video title" },
      { name: "platform", label: "Platform", type: "select", options: [{ value: "youtube", label: "YouTube" }, { value: "vimeo", label: "Vimeo" }, { value: "others", label: "Other" }] },
    ],
    values: (i) => ({ url: i?.url ?? "", title: i?.title ?? "", platform: i?.platform ?? "youtube" }),
    change: (name, v) => (name === "url" && v.url ? { ...v, platform: videoPlatform(v.url) } : v),
    body: (v, { item, visible }) => {
      if (!v.url.trim()) return "Add the video link";
      return { title: v.title.trim() || "Video", platform: v.platform, is_visible: visible, ...(item && v.url === item.url ? {} : { url: toHttps(v.url) }) };
    },
  },
};

const meetings: SectionConfig = {
  title: "Meetings",
  text: "Zoom, Meet and Teams links people can join.",
  one: "meeting link",
  many: "meeting links",
  addLabel: "Add a meeting link",
  listKey: "meetings",
  paths: { all: URLS.meetings.all, add: URLS.meetings.add, update: URLS.meetings.update, delete: URLS.meetings.delete, restore: URLS.meetings.restore, visible: URLS.meetings.visible, showAll: URLS.meetings.all_visible },
  row: (i) => ({ title: i.label || providerLabel(i.provider), sub: bareUrl(i.url), href: i.url, icon: <CalendarDays className="size-4" />, badge: i.is_default ? "Default" : undefined }),
  star: { path: URLS.meetings.default, active: (i) => Boolean(i.is_default), label: "Make default", done: "Default meeting link changed" },
  form: {
    fields: [{ ...URL_FIELD, placeholder: "https://meet.google.com/xyz-1234" }, { name: "label", label: "Label", placeholder: "Google Meet" }],
    values: (i) => ({ url: i?.url ?? "", label: i?.label ?? "" }),
    change: (name, v, touched, item) =>
      name === "url" && !item && !touched.has("label") ? { ...v, label: providerLabel(detectMeetingProvider(v.url)) } : v,
    body: (v, { visible }) => {
      if (!v.url.trim()) return "Add the meeting link";
      const provider = detectMeetingProvider(v.url);
      return { url: toHttps(v.url), label: v.label.trim() || providerLabel(provider), provider, is_visible: visible };
    },
  },
};

const appointments: SectionConfig = {
  title: "Appointments",
  text: "Calendly and other pages where people book you.",
  one: "booking link",
  many: "booking links",
  addLabel: "Add a booking link",
  listKey: "appointments",
  paths: { all: URLS.appointments.all, add: URLS.appointments.add, update: URLS.appointments.update, delete: URLS.appointments.delete, restore: URLS.appointments.restore, visible: URLS.appointments.visible, showAll: URLS.appointments.all_visible },
  row: (i) => ({ title: i.label || i.provider, sub: bareUrl(i.url), href: i.url, icon: <CalendarCheck className="size-4" />, badge: i.is_default ? "Default" : undefined }),
  star: { path: URLS.appointments.default, active: (i) => Boolean(i.is_default), label: "Make default", done: "Default booking link changed" },
  form: {
    fields: [{ ...URL_FIELD, placeholder: "https://calendly.com/..." }, { name: "label", label: "Label", placeholder: "Intro call" }],
    values: (i) => ({ url: i?.url ?? "", label: i?.label ?? "" }),
    body: (v, { visible }) => {
      if (!v.url.trim()) return "Add the booking link";
      const provider = detectAppointmentProvider(v.url);
      return { provider, url: toHttps(v.url), label: v.label.trim() || provider, is_visible: visible };
    },
  },
};

const MAX_FILE = 10 * 1024 * 1024;
const fileSize = (bytes: number) => (bytes >= 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round((bytes || 0) / 1024))} KB`);

const files: SectionConfig = {
  title: "Files",
  text: "Menus, price lists and other PDFs or pictures.",
  one: "file",
  many: "files",
  addLabel: "Add a file",
  listKey: "files",
  paths: { all: URLS.files.all, add: URLS.files.add, update: URLS.files.update, delete: URLS.files.delete, restore: URLS.files.restore, visible: URLS.files.visible, showAll: URLS.files.bulk_visible, destroy: URLS.files.permanent_delete },
  row: (i) => ({ title: i.filename, sub: `${fileSize(i.size_bytes)} · Open`, href: i.spaces_url, icon: <FileText className="size-4" /> }),
  form: {
    fields: [
      { name: "file", label: "File", type: "file", only: "add", hint: "PDF or picture, up to 10 MB." },
      { name: "filename", label: "Name", only: "edit" },
    ],
    values: (i) => ({ filename: i?.filename ?? "" }),
    body: async (v, { item, visible, file, profileId }) => {
      if (item) return v.filename.trim() ? { filename: v.filename.trim(), is_visible: visible } : "Add a name";
      if (!file) return "Choose a file";
      if (file.size > MAX_FILE) return "That file is larger than 10 MB";
      const upload = await uploadAsset(file, `profiles/${profileId}/files`);
      return { filename: file.name, storage_key: upload.key, media_type: file.type, size_bytes: file.size, checksum: await generateChecksum(file), spaces_url: upload.url, is_visible: visible };
    },
  },
};

const forms: SectionConfig = {
  title: "Forms",
  text: "Enquiry forms that land in your inbox.",
  one: "form",
  many: "forms",
  addLabel: "Create a form",
  listKey: "forms",
  paths: { all: URLS.forms.all, delete: URLS.forms.delete, restore: URLS.forms.restore, visible: URLS.forms.visible, showAll: URLS.forms.bulk_visible },
  row: (i: Raw) => ({ title: i.title, sub: `Made ${new Date(i.createdAt).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" })}`, icon: <FileText className="size-4" />, badge: i.status === "ACTIVE" ? "Published" : "Draft" }),
  filters: [
    { id: "DRAFT", label: "Draft", test: (i) => i.status === "DRAFT" },
    { id: "ACTIVE", label: "Published", test: (i) => i.status === "ACTIVE" },
  ],
  editor: ({ item, profileId, accessToken, onClose, onSaved }) => (
    <FormsModal open onClose={onClose} profileId={profileId} accessToken={accessToken} onUpdated={onSaved} formItem={item} />
  ),
};

const spotify: SectionConfig = {
  title: "Music",
  text: "Spotify playlists, albums and podcasts.",
  one: "item",
  many: "items",
  addLabel: "Add music",
  listKey: "items",
  paths: { all: URLS.spotify.all, add: URLS.spotify.add, update: URLS.spotify.update, delete: URLS.spotify.delete, restore: URLS.spotify.restore, visible: URLS.spotify.visible, showAll: URLS.spotify.bulk_visible },
  row: (i) => ({ title: i.title, sub: bareUrl(i.external_url), href: i.external_url, icon: <Music2 className="size-4" /> }),
  form: {
    fields: [{ ...URL_FIELD, placeholder: "https://open.spotify.com/playlist/..." }, { name: "title", label: "Title", placeholder: "My playlist" }],
    values: (i) => ({ url: i?.external_url ?? "", title: i?.title ?? "" }),
    autofill: async (v): Promise<Record<string, string>> => {
      const meta = await fetchSpotifyMetadata(v.url);
      return meta?.title ? { title: meta.title } : {};
    },
    body: (v, { item, count, visible }) => {
      if (!v.url.trim()) return "Add a Spotify link";
      const type = detectSpotifyType(toHttps(v.url));
      return { type, external_url: toHttps(v.url), title: v.title.trim() || type.toUpperCase(), is_visible: visible, ...(item ? {} : { order: count + 1 }) };
    },
  },
};

const SECTIONS = { links, contact: contacts, socials, videos, meetings, appointments, files, forms, spotify };

export type SectionName = keyof typeof SECTIONS;

export default function Section({ name, accessToken, profileId }: { name: SectionName; accessToken: string; profileId?: string }) {
  return <ContentSection key={name} config={SECTIONS[name]} accessToken={accessToken} profileId={profileId} />;
}
