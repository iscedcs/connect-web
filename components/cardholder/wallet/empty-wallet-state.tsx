'use client';

import Link from 'next/link';
import { GHOST, PANEL } from '@/components/cardholder/page-title';
import WalletHeader from './wallet-header';
import WalletFrame from './wallet-frame';

export default function WalletEmptyState({
	notice,
	...headerProps
}: React.ComponentProps<typeof WalletHeader> & { notice?: React.ReactNode }) {
	return (
		<WalletFrame title='Wallet' text='Get paid on your card, pay for your plan and send money to anyone on ISCE.'>
			{notice}
			<WalletHeader {...headerProps} />
			<section className={`${PANEL} flex flex-col items-center gap-3 px-6 py-12 text-center`}>
				<p className='text-base font-medium'>Nothing here yet</p>
				<p className='max-w-[420px] text-sm text-[#9A9A9A]'>
					Top up by bank transfer to your account number, or share your card so people can pay you.
				</p>
				<Link href='/profiles' className={GHOST}>
					Share my card
				</Link>
				<p className='mt-2 max-w-[420px] text-xs text-[#9A9A9A]'>
					A 3% fee (up to ₦500) applies to bank transfers in.
				</p>
			</section>
		</WalletFrame>
	);
}
