'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { GHOST, PANEL } from '@/components/cardholder/page-title';
import type { WalletTransaction } from '@/lib/services/wallet';
import WalletFrame, { TxList, txWhen } from './wallet-frame';

/** Format a Decimal string as ₦X,XXX.XX */
function formatNaira(value: number | string | null): string {
	const num = typeof value === 'string' ? parseFloat(value) : (value ?? 0);
	return `₦${num.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export default function AllTransactionsClient({
	transactions,
	pagination,
}: {
	transactions: WalletTransaction[];
	pagination: { page: number; perPage: number; total: number; pages: number };
}) {
	const router = useRouter();
	const searchParams = useSearchParams();

	function goToPage(p: number) {
		const params = new URLSearchParams(searchParams.toString());
		params.set('page', String(p));
		router.push(`/wallet/transactions?${params.toString()}`);
	}

	const rows = transactions.map((tx) => {
		const credit = tx.flow === 'CREDIT';
		return {
			id: tx.id,
			title: tx.description || tx.type.replace(/_/g, ' '),
			when: txWhen(tx.createdAt),
			amount: `${credit ? '+' : '−'}${formatNaira(parseFloat(tx.amount))}`,
			credit,
			href: `/wallet/tx/${tx.reference}`,
		};
	});

	return (
		<WalletFrame title='Transactions' text='Every payment in and out of your wallet.'>
			{rows.length === 0 ? (
				<div className={`${PANEL} px-6 py-12 text-center text-sm text-[#9A9A9A]`}>No transactions yet.</div>
			) : (
				<TxList rows={rows} />
			)}

			{pagination.pages > 1 && (
				<div className='flex items-center justify-center gap-3'>
					<button onClick={() => goToPage(pagination.page - 1)} disabled={pagination.page <= 1} className={GHOST}>
						Previous
					</button>
					<span className='text-sm text-[#9A9A9A]'>
						Page {pagination.page} of {pagination.pages}
					</span>
					<button onClick={() => goToPage(pagination.page + 1)} disabled={pagination.page >= pagination.pages} className={GHOST}>
						Next
					</button>
				</div>
			)}
		</WalletFrame>
	);
}
