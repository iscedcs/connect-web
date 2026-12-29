import { getAuthInfo } from '@/actions/auth';
import ContactsScreen from '@/components/cardholder/contacts/contacts-screen';
import { fetchReceivedContacts } from '@/lib/services/contact';
import { getConnectProfile } from '@/lib/services/profile';
import { generateMetadata } from '@/lib/metadata';
import { getMyLimits } from '@/lib/services/subscription';

export const metadata = generateMetadata({
	title: 'Contacts',
	description:
		'View and manage contacts shared with you through your LYNCON profile.',
	keywords: ['contacts', 'received contacts', 'shared contacts'],
});

export default async function ReceivedContactsPage() {
	const authInfo = await getAuthInfo();

	if ('error' in authInfo || authInfo.isExpired) {
		return <div className='text-white p-6'>Redirecting to login...</div>;
	}

	const accessToken = authInfo.accessToken;
	const profile = await getConnectProfile();

	if (!profile?.id) {
		return (
			<div className='p-6 text-white/60'>
				No profile found for this account
			</div>
		);
	}

	// A failure here is retried by the screen itself.
	const data = await fetchReceivedContacts({
		profileId: profile.id,
		accessToken,
		page: 1,
		limit: 20,
	}).catch(() => null);
	const limits = await getMyLimits(accessToken);

	return (
		<ContactsScreen
			initial={data?.contacts ? data : null}
			profileId={profile.id}
			accessToken={accessToken}
			// Unknown limits leave export on; the API still refuses it on Free.
			exportAllowed={limits ? limits.contactExport === true : undefined}
		/>
	);
}
