'use client';

import Link from 'next/link';
import WalletHeader from './wallet-header';
import WalletFrame, { TxList, type TxRow } from './wallet-frame';

export type WalletTxn = TxRow;

export default function WalletHistoryList({
	items,
	notice,
	...headerProps
}: {
	items: WalletTxn[];
	notice?: React.ReactNode;
} & React.ComponentProps<typeof WalletHeader>) {
	return (
		<WalletFrame title='Wallet' text='Get paid on your card, pay for your plan and send money to anyone on ISCE.'>
			{notice}
			<WalletHeader {...headerProps} />
			<section className='flex flex-col gap-3'>
				<div className='flex items-baseline justify-between'>
					<h2 className='font-mono text-[11px] uppercase tracking-[0.14em] text-[#9A9A9A]'>Recent</h2>
					<Link href='/wallet/transactions' className='text-sm font-medium text-cp-primary hover:underline'>
						View all
					</Link>
				</div>
				<TxList rows={items} />
			</section>
		</WalletFrame>
	);
}
