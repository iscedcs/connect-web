import { getAuthInfo } from '@/actions/auth';
import SupportClient from '@/components/pages/cardholder/support/support-client';
import { generateMetadata } from '@/lib/metadata';
import PageTitle, { Screen } from '@/components/cardholder/page-title';
import { getMyLimits } from '@/lib/services/subscription';

export const metadata = generateMetadata({
	title: 'Help',
	description: 'Get help with your LYNCON account, profile, or devices.',
	keywords: ['support', 'help', 'contact'],
});

export default async function SupportPage() {
	const authInfo = await getAuthInfo();

	if ('error' in authInfo || authInfo.isExpired) {
		return (
			<Screen narrow>
				<p className='text-[#9A9A9A]'>Taking you to sign in…</p>
			</Screen>
		);
	}

	const limits = await getMyLimits(authInfo.accessToken);

	return (
		<Screen narrow>
			<PageTitle
				eyebrow='Help'
				title='Get help'
				text='Ask us about your account, your cards or your devices. Your questions and our answers stay here.'
			/>
			<SupportClient
				accessToken={authInfo.accessToken}
				prioritySupport={limits?.prioritySupport === true}
			/>
		</Screen>
	);
}
