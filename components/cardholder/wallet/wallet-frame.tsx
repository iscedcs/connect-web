'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import PageTitle, { Screen } from '@/components/cardholder/page-title';
import { cn } from '@/lib/utils';

const TABS = [
	{ label: 'Overview', href: '/wallet' },
	{ label: 'Send', href: '/wallet/send' },
	{ label: 'Withdraw', href: '/wallet/withdraw' },
	{ label: 'Transactions', href: '/wallet/transactions' },
];

/** Title and tabs shared by the wallet screens. */
export default function WalletFrame({
	title,
	text,
	actions,
	children,
	narrow = false,
}: {
	title: string;
	text?: string;
	actions?: React.ReactNode;
	children: React.ReactNode;
	narrow?: boolean;
}) {
	const pathname = usePathname();
	return (
		<Screen narrow={narrow}>
			<PageTitle eyebrow='Fiscus wallet' title={title} text={text} actions={actions} />
			<nav aria-label='Wallet' className='-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 lg:mx-0 lg:px-0'>
				{TABS.map((tab) => (
					<Link
						key={tab.href}
						href={tab.href}
						aria-current={pathname === tab.href ? 'page' : undefined}
						className='flex min-h-10 shrink-0 items-center rounded-full border border-white/12 px-4 text-sm font-medium text-[#C9C6BF] hover:bg-white/5 aria-[current=page]:border-transparent aria-[current=page]:bg-cp-primary/15 aria-[current=page]:text-cp-primary'
					>
						{tab.label}
					</Link>
				))}
			</nav>
			{children}
		</Screen>
	);
}

export interface TxRow {
	id: string;
	title: string;
	when: string;
	amount: string;
	credit: boolean;
	href?: string;
}

/** One payment in or out. Money in is green, money out stays plain. */
export function TxList({ rows }: { rows: TxRow[] }) {
	return (
		<ul className='divide-y divide-white/8 overflow-hidden rounded-[20px] border border-white/10 bg-[#131313]'>
			{rows.map((t) => {
				const Icon = t.credit ? ArrowDownLeft : ArrowUpRight;
				const body = (
					<>
						<span
							className={cn(
								'flex h-10 w-10 shrink-0 items-center justify-center rounded-full',
								t.credit ? 'bg-cp-success/12 text-cp-success' : 'bg-white/8 text-[#C9C6BF]',
							)}
						>
							<Icon className='h-[18px] w-[18px]' />
						</span>
						<span className='min-w-0 flex-1'>
							<span className='block truncate text-[15px] font-medium'>{t.title}</span>
							<span className='block text-sm text-[#9A9A9A]'>{t.when}</span>
						</span>
						<span className={cn('shrink-0 whitespace-nowrap font-mono text-[15px] font-semibold', t.credit ? 'text-cp-success' : '')}>
							{t.amount}
						</span>
					</>
				);
				return (
					<li key={t.id}>
						{t.href ? (
							<Link href={t.href} className='flex min-h-16 items-center gap-4 px-5 py-3.5 hover:bg-white/4'>
								{body}
							</Link>
						) : (
							<div className='flex min-h-16 items-center gap-4 px-5 py-3.5'>{body}</div>
						)}
					</li>
				);
			})}
		</ul>
	);
}

/** "22 Dec, 18:40" in Lagos time. */
export function txWhen(iso: string): string {
	const d = new Date(iso);
	const day = d.toLocaleDateString('en-NG', { day: 'numeric', month: 'short', timeZone: 'Africa/Lagos' });
	const time = d.toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Africa/Lagos' });
	return `${day}, ${time}`;
}
