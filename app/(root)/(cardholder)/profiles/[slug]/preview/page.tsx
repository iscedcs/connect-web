import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ExternalLink } from 'lucide-react';
import { getAuthInfo } from '@/actions/auth';
import { fetchPublicProfileBySlug } from '@/lib/services/public-profile';
import { generateMetadata } from '@/lib/metadata';
import PageTitle, { GHOST, PANEL, PRIMARY, Screen } from '@/components/cardholder/page-title';
import ShareScreen from '@/components/cardholder/share/share-screen';
import PublicCard from '@/components/public-card/public-card';

export const metadata = generateMetadata({
	title: 'Share & QR',
	description: 'Share your card by link or QR code, and see how it looks to others.',
	keywords: ['profile', 'share', 'QR code', 'preview'],
	noIndex: true,
});

export default async function ShareAndPreviewPage({
	params,
}: {
	params: Promise<{ slug: string }>;
}) {
	const auth = await getAuthInfo();
	if ('error' in auth || auth.isExpired) redirect('/');

	const { slug } = await params;
	const profileLookup = await fetchPublicProfileBySlug(slug);
	const profileData = profileLookup.data;

	if (!profileData) {
		return (
			<Screen narrow>
				<PageTitle eyebrow='Your card' title='Share & QR' />
				<div className={`${PANEL} flex flex-col items-start gap-4 p-6`}>
					<p className='text-[15px] text-[#B8B5AE]'>
						We couldn’t find this card. It may have been deleted, or it has no link yet.
					</p>
					<Link href='/profiles' className={PRIMARY}>
						Back to my cards
					</Link>
				</div>
			</Screen>
		);
	}

	const { profile, contact } = profileData;

	return (
		<>
			<Screen>
				<PageTitle
					eyebrow='Your card'
					title='Share & QR'
					text='Send your card by link, or let people scan it.'
					actions={
						<>
							<Link href={`/p/${slug}`} target='_blank' className={GHOST}>
								<ExternalLink className='h-4 w-4' /> Open public card
							</Link>
							<Link href='/profiles' className={GHOST}>
								My cards
							</Link>
						</>
					}
				/>
				<ShareScreen
					slug={slug}
					profile={profile}
					contact={contact}
					links={profileData.links ?? []}
					socials={profileData.socials ?? []}
				/>
				<h2 className='mt-4 font-mono text-[11px] uppercase tracking-[0.14em] text-[#9A9A9A]'>
					How people see your card
				</h2>
			</Screen>
			<div className='overflow-hidden border-t border-white/10'>
				<PublicCard profileData={profileData} mode='slug' id={slug} isScan={false} preview />
			</div>
		</>
	);
}
