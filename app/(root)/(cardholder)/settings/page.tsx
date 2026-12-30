import { getAuthInfo } from '@/actions/auth';
import { getConnectProfile } from '@/lib/services/profile';
import { getMySubscription } from '@/lib/services/subscription';
import { getDeviceBindings } from '@/lib/services/device-profile';
import { getMyTag } from '@/lib/services/tag';
import { planSummary } from '@/lib/types/subscription';
import { generateMetadata } from '@/lib/metadata';
import DownloadData from '@/components/cardholder/settings/download-data';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { aiConnectorUrl } from '@/lib/ai/config';
import PageTitle, { GHOST, PANEL, Screen } from '@/components/cardholder/page-title';
import {
	AtSign,
	ChevronRight,
	Contact,
	Crown,
	FileText,
	Layers,
	LifeBuoy,
	LogOut,
	Nfc,
	Shield,
	ShieldCheck,
	Sparkles,
	UserX,
	Wallet,
} from 'lucide-react';

export const metadata = generateMetadata({
	title: 'Settings',
	description: 'Manage your LYNCON account, cards, devices and privacy.',
	keywords: ['settings', 'account', 'preferences'],
});

interface Row {
	href: string;
	label: string;
	text: string;
	Icon: React.ElementType;
	danger?: boolean;
}

export default async function SettingsPage() {
	const authInfo = await getAuthInfo();
	if ('error' in authInfo || authInfo.isExpired) redirect('/');

	const [connectProfile, subscription, tag, bindingsData] = await Promise.all([
		getConnectProfile(),
		getMySubscription(authInfo.accessToken),
		getMyTag(authInfo.accessToken),
		getDeviceBindings(authInfo.accessToken),
	]);
	const paired = bindingsData ? new Set(bindingsData.bindings.map((b) => b.deviceId)).size : null;
	const user = authInfo.user;
	const name =
		connectProfile?.name ||
		[user.firstName, user.lastName].filter(Boolean).join(' ') ||
		'Your account';
	const photo = connectProfile?.profilePhoto || user.displayPicture;

	const groups: { heading: string; rows: Row[] }[] = [
		{
			heading: 'Cards and devices',
			rows: [
				{ href: '/profiles', label: 'My cards', text: 'Make, edit, copy or restore cards', Icon: Contact },
				{ href: '/settings/account/tag', label: 'ISCE tag', text: tag ? `@${tag}` : 'The @tag people use to find and pay you', Icon: AtSign },
				{ href: '/devices', label: 'Devices', text: paired ? `${paired} paired to your cards` : 'NFC cards and wristbands paired to your cards', Icon: Nfc },
				{ href: '/settings/connect-config', label: 'Look and layout', text: 'Style, colour and section order', Icon: Layers },
			],
		},
		{
			heading: 'Money',
			rows: [
				{ href: '/bvn', label: 'Verify your identity (BVN)', text: 'Needed for wallet payments', Icon: ShieldCheck },
				{ href: '/wallet', label: 'Wallet', text: 'Balance, account number and PIN', Icon: Wallet },
				{
					href: '/settings/subscription',
					label: 'Plan',
					text: subscription ? planSummary(subscription) : 'See and change your plan',
					Icon: Crown,
				},
			],
		},
		{
			heading: 'Privacy and apps',
			rows: [
				...(aiConnectorUrl()
					? [{ href: '/settings/ai-assistants', label: 'AI assistants', text: 'Claude and ChatGPT access to your cards', Icon: Sparkles }]
					: []),
				{ href: '/manage-account', label: 'Delete account', text: 'Close your LYNCON account', Icon: UserX, danger: true },
			],
		},
		{
			heading: 'Help',
			rows: [
				{ href: '/support', label: 'Help', text: 'Ask us something or see your requests', Icon: LifeBuoy },
				{ href: '/terms', label: 'Terms of service', text: 'The rules for using LYNCON', Icon: FileText },
				{ href: '/privacy', label: 'Privacy policy', text: 'How we handle your data', Icon: Shield },
			],
		},
	];

	return (
		<Screen narrow>
			<PageTitle eyebrow='Account' title='Settings' text='Your ISCE account, cards, devices and privacy.' />

			<section className={`${PANEL} flex flex-wrap items-center gap-4 p-5`}>
				<span className='flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white/8 text-lg font-semibold text-[#C9C6BF]'>
					{photo ? (
						// eslint-disable-next-line @next/next/no-img-element
						<img src={photo} alt='' className='h-full w-full object-cover' />
					) : (
						name.charAt(0).toUpperCase()
					)}
				</span>
				<div className='min-w-0 flex-1'>
					<p className='truncate text-lg font-semibold'>{name}</p>
					{user.email && <p className='truncate text-sm text-[#9A9A9A]'>{user.email}</p>}
				</div>
				{connectProfile?.id ? (
					<Link href={`/settings/account/edit/${connectProfile.id}`} className={GHOST}>
						Edit card
					</Link>
				) : (
					<Link href='/settings/account/create' className={GHOST}>
						Make your first card
					</Link>
				)}
			</section>

			{groups.map((group) => (
				<section key={group.heading} className='flex flex-col gap-3'>
					<h2 className='font-mono text-[11px] uppercase tracking-[0.14em] text-[#9A9A9A]'>{group.heading}</h2>
					<div className={`${PANEL} divide-y divide-white/8 overflow-hidden`}>
						{group.rows.map((row) => (
							<Link key={row.href} href={row.href} className='flex min-h-16 items-center gap-4 px-5 py-3.5 hover:bg-white/4'>
								<span
									className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${row.danger ? 'bg-red-500/12 text-red-300' : 'bg-white/8 text-[#C9C6BF]'}`}
								>
									<row.Icon className='h-[18px] w-[18px]' />
								</span>
								<span className='min-w-0 flex-1'>
									<span className={`block text-[15px] font-medium ${row.danger ? 'text-red-300' : ''}`}>{row.label}</span>
									<span className='block truncate text-sm text-[#9A9A9A]'>{row.text}</span>
								</span>
								<ChevronRight className='h-4 w-4 shrink-0 text-white/30' />
							</Link>
						))}
					</div>
				</section>
			))}

			<DownloadData />

			<section className={`${PANEL} flex flex-wrap items-center justify-between gap-4 p-5`}>
				<p className='max-w-[460px] text-sm text-[#B8B5AE]'>
					Your password and two-step sign-in are managed in your ISCE account.
				</p>
				<a href='/auth/logout' className={GHOST}>
					<LogOut className='h-4 w-4' />
					Log out
				</a>
			</section>
		</Screen>
	);
}
