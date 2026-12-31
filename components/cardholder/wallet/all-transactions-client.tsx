'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Download } from 'lucide-react';
import { GHOST, PANEL } from '@/components/cardholder/page-title';
import type { WalletTransaction } from '@/lib/services/wallet';
import WalletFrame, { TxList, type TxRow } from './wallet-frame';
import { txWhen } from './tx-when';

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

	const months: { month: string; rows: TxRow[] }[] = [];
	for (const tx of transactions) {
		const credit = tx.flow === 'CREDIT';
		const month = new Date(tx.createdAt).toLocaleDateString('en-NG', { month: 'long', year: 'numeric', timeZone: 'Africa/Lagos' });
		if (months.at(-1)?.month !== month) months.push({ month, rows: [] });
		months.at(-1)!.rows.push({
			id: tx.id,
			title: tx.description || tx.type.replace(/_/g, ' '),
			when: txWhen(tx.createdAt),
			amount: `${credit ? '+' : '−'}${formatNaira(parseFloat(tx.amount))}`,
			credit,
			href: `/wallet/tx/${tx.reference}`,
		});
	}

	return (
		<WalletFrame
			title='Transactions'
			text='Every payment in and out of your wallet.'
			actions={
				months.length > 0 ? (
					<a href='/api/wallet/statement' download className={GHOST}>
						<Download className='h-4 w-4' />
						Download statement
					</a>
				) : undefined
			}
		>
			{months.length === 0 ? (
				<div className={`${PANEL} px-6 py-12 text-center text-sm text-[#9A9A9A]`}>No transactions yet.</div>
			) : (
				months.map((group) => (
					<section key={group.month} className='flex flex-col gap-3'>
						<h2 className='font-mono text-[11px] uppercase tracking-[0.14em] text-[#9A9A9A]'>{group.month}</h2>
						<TxList rows={group.rows} />
					</section>
				))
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
