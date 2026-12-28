import React, { cache } from 'react';
import type { Metadata } from 'next';
import { BASE_URLS } from '@/lib/const';
import { fetchPublicProfileBySlug } from '@/lib/services/public-profile';
import ReferralInviteClient from '@/components/referral/referral-invite-client';

/** The tag from the address: decoded first (/r/@rex arrives as %40rex), then without its @. */
function cleanTag(slug: string): string {
	let tag = slug;
	try {
		tag = decodeURIComponent(slug);
	} catch {
		// Malformed escapes: use it as it came.
	}
	return tag.trim().replace(/^@+/, '');
}

type Inviter = { name?: string | null; profilePhoto?: string | null; bio?: string | null };

/** Their LYNCON profile, or their ISCE account when no profile uses this tag as its address. */
const getInviter = cache(async (tag: string): Promise<Inviter | null> => {
	const profile = (await fetchPublicProfileBySlug(encodeURIComponent(tag)))?.data?.profile;
	if (profile) return profile;
	try {
		const res = await fetch(`${BASE_URLS.AUTH_API}/user/tag/${encodeURIComponent(tag)}`, {
			next: { revalidate: 60 },
			signal: AbortSignal.timeout(5000),
		});
		const user = res.ok ? (await res.json())?.data : null;
		if (!user) return null;
		// Old sign-ups saved a DiceBear picture with their email in its address: never show that.
		const photo: string | null = user.displayPicture || null;
		const hasEmail = !!photo && photo.includes('api.dicebear.com') && /@|%40/i.test(photo);
		return {
			name: [user.firstName, user.lastName].filter(Boolean).join(' ') || null,
			profilePhoto: hasEmail ? null : photo,
		};
	} catch {
		return null;
	}
});

export async function generateMetadata({
	params,
}: {
	params: Promise<{ slug: string }>;
}): Promise<Metadata> {
	const { slug } = await params;
	const cleanUsername = cleanTag(slug);
	const profile = await getInviter(cleanUsername);

	const title = profile?.name
		? `Join ${profile.name} (@${cleanUsername}) on LYNCON`
		: `Join @${cleanUsername} on LYNCON`;

	const description =
		profile?.bio ||
		`You've been invited by @${cleanUsername} to join LYNCON. Claim your digital business card, NFC identity, and smart Naira wallet today!`;

	return {
		title,
		description,
		openGraph: {
			title,
			description,
			images:
				profile?.profilePhoto ?
					[{ url: profile.profilePhoto, width: 800, height: 800 }]
				:	undefined,
		},
	};
}

export default async function ReferralInvitePage({
	params,
}: {
	params: Promise<{ slug: string }>;
}) {
	const { slug } = await params;
	const cleanUsername = cleanTag(slug);

	const profile = await getInviter(cleanUsername);

	return (
		<ReferralInviteClient
			slug={cleanUsername}
			inviterName={profile?.name ?? null}
			inviterPhoto={profile?.profilePhoto ?? null}
			inviterBio={profile?.bio ?? null}
		/>
	);
}
