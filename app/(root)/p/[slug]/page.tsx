import PublicCard from "@/components/public-card/public-card";
import { ProfileNotFound } from "@/components/public-card/states";
import { fetchPublicProfileBySlug } from "@/lib/services/public-profile";
import { COVER_PHOTOS } from "@/lib/const";
import type { Metadata } from "next";
import { roleLine } from "@/lib/public-card/role-line";

/** Deterministic hash from string */
function hashCode(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

/** DYNAMIC METADATA */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const profileLookup = await fetchPublicProfileBySlug(slug);
  const profileData = profileLookup.data;

  if (!profileData) {
    return {
      title: "Profile Not Found | LYNCON",
      robots: { index: false, follow: false },
    };
  }

  const { profile } = profileData;
  const publiclySearchable = profile.publiclySearchable !== false;
  const title = `${profile.name} | LYNCON`;
  const description =
    profile.bio ||
    `${profile.name}${roleLine(profile) ? ` - ${roleLine(profile)}` : ""}. Connect with me on LYNCON.`;
  const fallbackCover = COVER_PHOTOS[hashCode(slug) % COVER_PHOTOS.length];
  const ogImage = profile.coverPhoto?.startsWith("http")
    ? profile.coverPhoto
    : profile.profilePhoto?.startsWith("http")
      ? profile.profilePhoto
      : fallbackCover;

  return {
    title,
    description,
    robots: { index: publiclySearchable, follow: publiclySearchable },
    openGraph: {
      title,
      description,
      type: "profile",
      images: ogImage ? [{ url: ogImage }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ogImage ? [ogImage] : undefined,
    },
  };
}

/** MAIN PAGE: the card people see after a QR scan or a shared link */
export default async function SlugProfilePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ scan?: string }>;
}) {
  const { slug } = await params;
  const { scan } = await searchParams;
  const profileLookup = await fetchPublicProfileBySlug(slug);
  if (!profileLookup.data) return <ProfileNotFound />;
  return <PublicCard profileData={profileLookup.data} mode="slug" id={slug} isScan={scan === "1"} />;
}
