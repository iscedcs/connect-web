import { getAuthInfo } from '@/actions/auth';
import { getConnectProfile } from '@/lib/services/profile';
import { getMySubscription } from '@/lib/services/subscription';
import { planSummary } from '@/lib/types/subscription';
import { generateMetadata } from '@/lib/metadata';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import SubpageHeader from '@/components/shared/subpage-header';
import { aiConnectorUrl } from '@/lib/ai/config';
import {
  User,
  Bell,
  BarChart3,
  Settings2,
  LifeBuoy,
  FileText,
  Shield,
  ChevronRight,
  Smartphone,
  Wallet,
  AtSign,
  UserX,
  Crown,
  Sparkles,
} from "lucide-react";

export const metadata = generateMetadata({
	title: 'Settings',
	description:
		'Manage your LYNCON account settings, profile, and preferences.',
	keywords: ['settings', 'account', 'preferences'],
});

const SETTINGS_SECTIONS = [
	{
		heading: 'Profile',
		items: [
			{
				href: '/profiles',
				label: 'Profiles',
				description:
					'Manage your profiles, create new ones, or set a default',
				Icon: User,
			},
			{
				href: '/devices',
				label: 'Devices',
				description:
					'Manage NFC cards, wristbands, and link them to profiles',
				Icon: Smartphone,
			},
			{
				href: '/settings/connect-config',
				label: 'Profile Configuration',
				description: 'Module ordering, visibility, and theme settings',
				Icon: Settings2,
			},
		],
	},
	{
		heading: 'Activity',
		items: [
			{
				href: '/notifications',
				label: 'Notifications',
				description:
					'View card interactions and contact sharing alerts',
				Icon: Bell,
			},
			{
				href: '/analytics',
				label: 'Card Analytics',
				description: 'NFC tap and QR scan statistics',
				Icon: BarChart3,
			},
		],
	},
	{
		heading: 'Payments & Wallet',
		items: [
			{
				href: '/bvn',
				label: 'Activate Wallet Payments',
				description:
					'Verify your BVN to receive money on your LYNCON profile',
				Icon: Wallet,
			},
			{
				href: '/settings/account/tag',
				label: 'ISCE Tag (@handle)',
				description:
					'Set your unique @tag so others can find and pay you',
				Icon: AtSign,
			},
		],
	},
	{
		heading: 'Plan & Billing',
		items: [
			{
				href: '/settings/subscription',
				label: 'Subscription',
				description:
					'View your plan, compare upgrades, and manage billing',
				Icon: Crown,
			},
		],
	},
	{
		heading: 'Help & Legal',
		items: [
			{
				href: '/support',
				label: 'Contact Support',
				description: 'Submit a ticket or view previous requests',
				Icon: LifeBuoy,
			},
			{
				href: '/terms',
				label: 'Terms of Service',
				description: 'Our terms and conditions',
				Icon: FileText,
			},
			{
				href: '/privacy',
				label: 'Privacy Policy',
				description: 'How we handle your data',
				Icon: Shield,
			},
			{
				href: '/manage-account',
				label: 'Manage Account',
				description: 'Delete your account and all associated data',
				Icon: UserX,
			},
		],
	},
];

/** Shown only where AI assistants are switched on (AI_CONNECTOR_URL is set). */
const AI_SECTION = {
	heading: 'AI assistants',
	items: [
		{
			href: '/settings/ai-assistants',
			label: 'AI assistants',
			description: 'Let Claude or ChatGPT help with your cards, and see what they did',
			Icon: Sparkles,
		},
	],
};

export default async function SettingsPage() {
	const authInfo = await getAuthInfo();
	const isAuthed = !('error' in authInfo) && !authInfo.isExpired;
	if (!isAuthed) redirect('/');

	const [connectProfile, subscription] = await Promise.all([
		getConnectProfile(),
		getMySubscription(authInfo.accessToken),
	]);
	const hasProfile = Boolean(connectProfile?.id);
	const sections = aiConnectorUrl()
		? [...SETTINGS_SECTIONS.slice(0, -1), AI_SECTION, SETTINGS_SECTIONS[SETTINGS_SECTIONS.length - 1]]
		: SETTINGS_SECTIONS;
	// The Subscription row names the plan the user is on, so it's visible
	// without opening the plan page.
	const planLine = subscription ? planSummary(subscription) : null;

	return (
		<main className='min-h-screen bg-black text-white'>
			<SubpageHeader
				title='Settings'
				backHref='/dashboard'
			/>
			<div className='max-w-md mx-auto p-4 space-y-6'>
				{!hasProfile && (
					<Link
						href='/settings/account/create'
						className='flex items-center justify-between rounded-xl border border-sky-500/30 bg-sky-500/10 p-4 hover:bg-sky-500/20 transition'
					>
						<div>
							<p className='text-sm font-semibold text-sky-400'>
								Get started
							</p>
							<p className='text-xs text-white/50 mt-0.5'>
								Create your first LYNCON profile
							</p>
						</div>
						<ChevronRight className='h-4 w-4 text-sky-400' />
					</Link>
				)}

				{sections.map((section) => (
					<section key={section.heading}>
						<h2 className='text-xs font-semibold uppercase tracking-wider text-white/40 mb-2 px-1'>
							{section.heading}
						</h2>
						<div className='rounded-xl border border-white/5 overflow-hidden divide-y divide-white/5'>
							{section.items.map((item) => (
								<Link
									key={item.href}
									href={item.href}
									className='flex items-center gap-3 px-4 py-3.5 hover:bg-white/5 transition'
								>
									<div className='h-9 w-9 rounded-full bg-white/6 flex items-center justify-center shrink-0'>
										<item.Icon className='h-4 w-4 text-white/60' />
									</div>
									<div className='flex-1 min-w-0'>
										<p className='text-sm font-medium'>
											{item.label}
										</p>
										<p className='text-xs text-white/40 truncate'>
											{item.href === '/settings/subscription' && planLine
												? planLine
												: item.description}
										</p>
									</div>
									<ChevronRight className='h-4 w-4 text-white/20 shrink-0' />
								</Link>
							))}
						</div>
					</section>
				))}

			</div>
		</main>
	);
}
