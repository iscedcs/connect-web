import { getAuthInfo } from '@/actions/auth';
import NotificationsScreen from '@/components/cardholder/notifications/notifications-screen';
import { generateMetadata } from '@/lib/metadata';
import { redirect } from 'next/navigation';

export const metadata = generateMetadata({
	title: 'Notifications',
	description: 'Taps, shared contacts, bookings and payments on your LYNCON cards.',
	keywords: ['notifications', 'alerts', 'activity'],
});

export default async function NotificationsPage() {
	const authInfo = await getAuthInfo();
	if ('error' in authInfo || authInfo.isExpired) redirect('/');

	return <NotificationsScreen accessToken={authInfo.accessToken} />;
}
