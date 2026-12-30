import { ICONS } from "@/lib/const";

export function getFaviconFromUrl(url: string, size: number = 64) {
  try {
    const hostname = new URL(url).hostname;

    // Google favicon service
    return `https://www.google.com/s2/favicons?sz=${size}&domain=${hostname}`;
  } catch {
    return "/assets/forms_2020q4_48dp.png";
  }
}

export function getFileType(url: string) {
  if (url.match(/\.pdf$/i)) return "pdf";
  if (url.match(/\.(png|jpg|jpeg|webp)$/i)) return "image";
  if (url.match(/\.(doc|docx)$/i)) return "document";
  return "other";
}

/** The owner's own picture for a link, when there is one. */
export function linkPicture(image?: string | null) {
  return image && /^https:\/\//i.test(image) ? image : null;
}

/** The icon visitors see beside a link: the website's own, else a plain link mark. */
export function linkIcon(url: string) {
  return /^https?:\/\//i.test(url) ? getFaviconFromUrl(url) : ICONS.link;
}
