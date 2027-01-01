import "server-only";
import sharp from "sharp";

const BUCKETS = ["isce-image", "isce-connect-files", process.env.DO_SPACES_BUCKET].filter(Boolean) as string[];

const BUCKET_HOSTS = new Set([
  ...BUCKETS.flatMap((b) => [`${b}.fra1.digitaloceanspaces.com`, `${b}.fra1.cdn.digitaloceanspaces.com`]),
  "isce-image-uploader.s3.us-east-1.amazonaws.com",
]);

/** Our server does the fetching, so only our own picture storage is allowed. */
export function isOurPicture(address: string) {
  let url: URL;
  try {
    url = new URL(address);
  } catch {
    return false;
  }
  if (url.protocol !== "https:" || url.port || url.username || url.password) return false;
  if (BUCKET_HOSTS.has(url.hostname)) return true;
  // The same storage, addressed with the bucket in the path.
  return url.hostname === "fra1.digitaloceanspaces.com" && BUCKETS.includes(url.pathname.split("/")[1]);
}

const MAX_BYTES = 10 * 1024 * 1024;

/** The card's photo, shrunk to fit inside a contact file. Null if it can't be had quickly. */
export async function contactPhoto(address?: string | null): Promise<string | null> {
  if (!address || !isOurPicture(address)) return null;
  try {
    const res = await fetch(address, { redirect: "error", signal: AbortSignal.timeout(3000) });
    if (!res.ok || Number(res.headers.get("content-length") ?? 0) > MAX_BYTES) return null;
    const original = Buffer.from(await res.arrayBuffer());
    if (original.length > MAX_BYTES) return null;
    const small = await sharp(original)
      .rotate()
      .resize(320, 320, { fit: "cover" })
      .flatten({ background: "#ffffff" })
      .jpeg({ quality: 78 })
      .toBuffer();
    return small.toString("base64");
  } catch {
    return null;
  }
}
