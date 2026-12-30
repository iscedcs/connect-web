import { LynconHome } from '@/components/home/lyncon-home';
import { getPlans } from '@/lib/services/subscription';
import type { Plan } from '@/lib/types/subscription';
import { Metadata, Viewport } from 'next';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { headers } from 'next/headers';
import { visitorCountry } from '@/lib/visitor-country';
import { verifyToken } from '@/lib/verify-jwt';

export const metadata: Metadata = {
	title: 'LYNCON | Digital business cards you share with a tap',
	description:
		'Your contact, links, shop and events behind one tap. Share by NFC card, sticker, wristband, QR code or link, and people save your number in one tap.',
	keywords: [
		'digital business card',
		'NFC networking',
		'QR code profile',
		'ISCE',
		'LYNCON',
		'professional networking',
	],
};

export const viewport: Viewport = {
	themeColor: '#000000',
	width: 'device-width',
	initialScale: 1,
};
type SearchParams = Promise<{ id?: string; type?: string; scan?: string }>;

export default async function HomePage({
	searchParams,
}: {
	children: React.ReactNode;
	searchParams: SearchParams;
}) {
	const { id, type, scan } = await searchParams;

	if (id) {
		// Record card interaction before redirecting
		try {
			const headersList = await headers();
			const referrer = headersList.get('referer') || null;
			const connectApi =
				process.env.CONNECT_API_URL ||
				process.env.NEXT_PUBLIC_CONNECT_API_URL;

			if (connectApi) {
				fetch(`${connectApi}/api/card-interactions/record`, {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({
						deviceId: id,
						deviceType: type || null,
						referrer: referrer,
						country: visitorCountry(headersList),
						method: scan === '1' ? 'SCAN' : 'TAP',
					}),
				}).catch(() => {});
			}
		} catch {}

		redirect(`/customer/${id}`);
	}

	// Check if user has a valid session
	const cookieStore = await cookies();
	const accessToken = cookieStore.get('accessToken')?.value;
	let isLoggedIn = false;
	if (accessToken) {
		const { valid } = await verifyToken(accessToken);
		if (valid) {
			isLoggedIn = true;
		}
	}

	// Real plan prices for the Plans section. The plans list is public, but a
	// slow API must not hold the homepage up, so give it three seconds.
	const plans = await Promise.race<Plan[]>([
		getPlans(),
		new Promise<Plan[]>((resolve) => setTimeout(() => resolve([]), 3000)),
	]);

	return <LynconHome isLoggedIn={isLoggedIn} plans={plans} />;
}
