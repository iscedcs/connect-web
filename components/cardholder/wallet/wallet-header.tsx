'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowDownToLine, Check, Copy, Eye, EyeOff, Plus, Send } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

/** The balance panel at the top of the wallet: balance, account number and the main actions. */
export default function WalletHeader({
	accountLabel = 'Account details',
	accountNumber,
	balance = '₦0.00',
	className,
}: {
	accountLabel?: string;
	accountNumber?: string;
	balance?: string;
	className?: string;
}) {
	const [hidden, setHidden] = useState(false);
	const [copied, setCopied] = useState(false);
	const [showTopUp, setShowTopUp] = useState(false);
	const hasAccount = Boolean(accountNumber && accountNumber !== 'No account');

	async function copy() {
		if (!accountNumber) return;
		try {
			await navigator.clipboard.writeText(accountNumber);
			setCopied(true);
			setTimeout(() => setCopied(false), 2000);
		} catch {
			toast.error('We couldn’t copy that. Select it and copy instead.');
		}
	}

	const action =
		'flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold';

	return (
		<section
			className={cn(
				'flex flex-col gap-6 rounded-[20px] border border-cp-primary/35 bg-[linear-gradient(135deg,#0C2A3D,#131313_60%)] p-5 lg:p-7',
				className,
			)}
		>
			<div className='flex flex-wrap items-end justify-between gap-6'>
				<div className='flex flex-col gap-2'>
					<span className='flex items-center gap-2 text-sm text-[#B8B5AE]'>
						Available balance
						<button
							onClick={() => setHidden((h) => !h)}
							aria-label={hidden ? 'Show balance' : 'Hide balance'}
							className='flex h-8 w-8 items-center justify-center rounded-full text-[#9A9A9A] hover:bg-white/8 hover:text-white'
						>
							{hidden ? <Eye className='h-4 w-4' /> : <EyeOff className='h-4 w-4' />}
						</button>
					</span>
					<span className={cn('font-mono text-4xl font-bold tracking-[-0.03em] lg:text-5xl', hidden && 'select-none blur-md')}>
						{balance}
					</span>
					<span className='text-xs uppercase tracking-[0.12em] text-[#9A9A9A]'>{accountLabel}</span>
					{hasAccount ? (
						<button onClick={copy} className='flex items-center gap-2 text-left text-sm text-[#C9C6BF] hover:text-white'>
							{accountNumber}
							{copied ? <Check className='h-4 w-4 text-cp-success' /> : <Copy className='h-4 w-4' />}
						</button>
					) : (
						<span className='text-sm text-[#9A9A9A]'>No account number yet</span>
					)}
				</div>
				<div className='flex flex-wrap gap-2.5'>
					<button
						onClick={() => setShowTopUp((s) => !s)}
						aria-expanded={showTopUp}
						className={cn(action, 'bg-cp-primary text-cp-on-primary hover:bg-cp-primary-hover')}
					>
						<Plus className='h-4 w-4' />
						Top up
					</button>
					<Link href='/wallet/send' className={cn(action, 'border border-white/28 hover:bg-white/5')}>
						<Send className='h-4 w-4' />
						Send
					</Link>
					<Link href='/wallet/withdraw' className={cn(action, 'border border-white/28 hover:bg-white/5')}>
						<ArrowDownToLine className='h-4 w-4' />
						Withdraw
					</Link>
				</div>
			</div>
			{showTopUp && (
				<p className='rounded-xl bg-black/30 px-4 py-3 text-sm text-[#C9C6BF]'>
					{hasAccount
						? `To top up, send money by bank transfer to ${accountNumber}. A 3% fee (up to ₦500) applies to bank transfers.`
						: 'You can top up by bank transfer once your account number is ready.'}
				</p>
			)}
		</section>
	);
}
