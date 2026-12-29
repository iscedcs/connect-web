import { getAuthInfo } from '@/actions/auth';
import { generateMetadata } from '@/lib/metadata';
import { redirect } from 'next/navigation';
import DeleteAccount from '@/components/cardholder/account/delete-account';

export const metadata = generateMetadata({
	title: 'Delete account',
	description: 'Close your LYNCON account and remove everything on it.',
	keywords: ['account', 'delete', 'manage', 'data'],
});

export default async function ManageAccountPage() {
	const authInfo = await getAuthInfo();
	if ('error' in authInfo || authInfo.isExpired) redirect('/');

	return <DeleteAccount />;
}
