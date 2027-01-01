import PublicCard from "@/components/public-card/public-card";
import { CardNotAvailable } from "@/components/public-card/states";
import { fetchPublicProfileUnified } from "@/lib/services/public-profile";
import { COVER_PHOTOS } from "@/lib/const";
import type { Metadata } from "next";
import { roleLine } from "@/lib/public-card/role-line";

/** Profile visibility - will be fetched from user settings in future */
const profileIsPublic = false;

/** Deterministic hash from string - same input always gives same output */
function hashCode(str: string): number {
	let hash = 0;
	for (let i = 0; i < str.length; i++) {
		hash = (hash << 5) - hash + str.charCodeAt(i);
		hash |= 0;
	}
	return Math.abs(hash);
}

/** ---------------------------------------
 * DYNAMIC METADATA
 -----------------------------------------*/
export async function generateMetadata({
	params,
}: {
	params: Promise<{ id: string }>;
}): Promise<Metadata> {
	const { id } = await params;
	const profileLookup = await fetchPublicProfileUnified(id);
	const profileData = profileLookup.data;

	if (!profileData) {
		return {
			title:
				profileLookup.reason === "profile_not_set_up" ?
					"Profile Not Set Up | LYNCON"
				:	"Device Not Found | LYNCON",
			robots: { index: false, follow: false },
		};
	}

	const { profile } = profileData;
	const title = `${profile.name} | LYNCON`;
	const description =
		profile.bio ||
		`${profile.name}${roleLine(profile) ? ` - ${roleLine(profile)}` : ""}. Connect with me on LYNCON.`;
	const fallbackCover = COVER_PHOTOS[hashCode(id) % COVER_PHOTOS.length];
	const ogImage =
		profile.coverPhoto?.startsWith("http") ? profile.coverPhoto
		: profile.profilePhoto?.startsWith("http") ? profile.profilePhoto
		: fallbackCover;

	return {
		title,
		description,
		robots:
			profileIsPublic ?
				{ index: true, follow: true }
			:	{ index: false, follow: false },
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

/** MAIN PAGE: the card people see after tapping a physical card */
export default async function CustomerProfilePage({
	params,
	searchParams,
}: {
	params: Promise<{ id: string }>;
	searchParams: Promise<{ scan?: string }>;
}) {
	const { id } = await params;
	const { scan } = await searchParams;
	const profileLookup = await fetchPublicProfileUnified(id);
	if (!profileLookup.data) return <CardNotAvailable reason={profileLookup.reason} />;
	return <PublicCard profileData={profileLookup.data} mode="device" id={id} isScan={scan === "1"} />;
}
