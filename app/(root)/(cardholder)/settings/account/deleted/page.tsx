import { getAuthInfo } from '@/actions/auth';
import { redirect } from 'next/navigation';
import DeletedProfileList from '@/components/settings/account/deleted-profile-list';
import PageTitle, { Screen } from '@/components/cardholder/page-title';
import { BASE_URLS, URLS } from '@/lib/const';

export default async function DeletedProfilesPage() {
	const auth = await getAuthInfo();
	if ('error' in auth || auth.isExpired) redirect('/');

	const res = await fetch(
		`${BASE_URLS.CONNECT_API}${URLS.multi_profile.all}?include_deleted=true`,
		{
			headers: { Authorization: `Bearer ${auth.accessToken}` },
			cache: 'no-store',
		},
	);
	const json = await res.json().catch(() => null);
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	const deletedProfiles = (json?.data?.profiles || []).filter((p: any) => p.deletedAt);

	return (
		<Screen narrow>
			<PageTitle eyebrow='My cards' title='Deleted cards' text='Bring back a card you deleted.' />
			<DeletedProfileList profiles={deletedProfiles} accessToken={auth.accessToken} />
		</Screen>
	);
}
