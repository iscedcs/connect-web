import { getAuthInfo } from '@/actions/auth';
import { redirect } from 'next/navigation';
import CloneProfileButton from '@/components/settings/account/clone-profile-button';
import PageTitle, { PANEL, Screen } from '@/components/cardholder/page-title';
import { BASE_URLS, URLS } from '@/lib/const';

export default async function CloneProfilePage({
	params,
}: {
	params: Promise<{ profileId: string }>;
}) {
	const auth = await getAuthInfo();
	if ('error' in auth || auth.isExpired) redirect('/');
	const { profileId } = await params;

	// Fetch the profile we want to copy
	const res = await fetch(
		`${BASE_URLS.CONNECT_API}${URLS.multi_profile.one.replace('{profileId}', profileId)}`,
		{
			headers: { Authorization: `Bearer ${auth.accessToken}` },
			cache: 'no-store',
		},
	);
	const json = await res.json().catch(() => null);
	const profile = json?.data?.profile;

	return (
		<Screen narrow>
			<PageTitle
				eyebrow='My cards'
				title='Copy a card'
				text='Make a new card that starts with everything on this one.'
			/>
			{!profile ? (
				<p className={`${PANEL} p-5 text-sm text-[#9A9A9A]`}>We couldn’t find that card.</p>
			) : (
				<section className={`${PANEL} flex flex-col gap-5 p-5`}>
					<div className='flex items-center gap-4'>
						<span className='flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white/8 text-lg font-semibold text-[#C9C6BF]'>
							{profile.profilePhoto ? (
								// eslint-disable-next-line @next/next/no-img-element
								<img src={profile.profilePhoto} alt='' className='h-full w-full object-cover' />
							) : (
								String(profile.name ?? '?').charAt(0).toUpperCase()
							)}
						</span>
						<div className='min-w-0'>
							<p className='truncate text-lg font-semibold'>{profile.name}</p>
							{profile.position && <p className='truncate text-sm text-[#9A9A9A]'>{profile.position}</p>}
						</div>
					</div>
					<CloneProfileButton profileId={profileId} accessToken={auth.accessToken} />
				</section>
			)}
		</Screen>
	);
}
