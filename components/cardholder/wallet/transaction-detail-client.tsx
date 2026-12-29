'use client';

import { GHOST, PANEL } from '@/components/cardholder/page-title';
import WalletFrame from './wallet-frame';
import { useRouter } from 'next/navigation';
import {
	ArrowLeft,
	CheckCircle2,
	Clock,
	XCircle,
	AlertTriangle,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { WalletTransactionDetail } from '@/lib/services/wallet';

function formatNaira(value: number | string | null): string {
	const num = typeof value === 'string' ? parseFloat(value) : (value ?? 0);
	return `₦${num.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function statusIcon(status: string) {
	switch (status) {
		case 'COMPLETED':
			return (
				<CheckCircle2
					size={40}
					className='text-cp-success'
				/>
			);
		case 'PENDING':
		case 'PROCESSING':
			return (
				<Clock
					size={40}
					className='text-yellow-400'
				/>
			);
		case 'FAILED':
			return (
				<XCircle
					size={40}
					className='text-red-400'
				/>
			);
		case 'REVERSED':
			return (
				<AlertTriangle
					size={40}
					className='text-orange-400'
				/>
			);
		default:
			return (
				<Clock
					size={40}
					className='text-white/50'
				/>
			);
	}
}

function statusColor(status: string) {
	switch (status) {
		case 'COMPLETED':
			return 'text-cp-success';
		case 'PENDING':
		case 'PROCESSING':
			return 'text-yellow-400';
		case 'FAILED':
			return 'text-red-400';
		case 'REVERSED':
			return 'text-orange-400';
		default:
			return 'text-white/50';
	}
}

function formatType(type: string) {
	return type.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatDateTime(iso: string) {
	const d = new Date(iso);
	const date = d.toLocaleDateString('en-NG', {
		weekday: 'short',
		month: 'short',
		day: 'numeric',
		year: 'numeric',
	});
	const time = d.toLocaleTimeString('en-NG', {
		hour: '2-digit',
		minute: '2-digit',
		second: '2-digit',
		hour12: true,
	});
	return `${date} at ${time}`;
}

function DetailRow({
	label,
	value,
	className,
}: {
	label: string;
	value: React.ReactNode;
	className?: string;
}) {
	if (!value) return null;
	return (
		<div className='flex items-start justify-between py-3 border-b border-white/8 last:border-b-0'>
			<span className='text-sm text-[#9A9A9A]'>{label}</span>
			<span
				className={cn(
					'text-sm text-right max-w-[55%] break-all',
					className,
				)}
			>
				{value}
			</span>
		</div>
	);
}

export default function TransactionDetailClient({
	transaction: tx,
}: {
	transaction: WalletTransactionDetail;
}) {
	const router = useRouter();
	const amount = parseFloat(tx.amount);
	const fee = parseFloat(tx.fee);
	const prefix = tx.flow === 'CREDIT' ? '+' : '-';

	return (
		<WalletFrame
			narrow
			title='Payment details'
			actions={
				<button onClick={() => router.back()} className={GHOST}>
					<ArrowLeft className='h-4 w-4' />
					Back
				</button>
			}
		>
			{/* Status + Amount hero */}
			<div className={`${PANEL} flex flex-col items-center px-5 py-8`}>
				{statusIcon(tx.status)}
				<p
					className={cn(
						'mt-3 font-mono text-4xl font-bold tracking-[-0.03em]',
						tx.flow === 'CREDIT' ? 'text-cp-success' : 'text-[#F5F3EE]',
					)}
				>
					{prefix}
					{formatNaira(amount)}
				</p>
				<p
					className={cn(
						'text-sm mt-1 capitalize',
						statusColor(tx.status),
					)}
				>
					{tx.status.toLowerCase()}
				</p>
			</div>

			{/* Details card */}
			<div className={`${PANEL} px-5 py-1`}>
				<DetailRow
					label='Description'
					value={tx.description || formatType(tx.type)}
				/>
				<DetailRow
					label='Type'
					value={formatType(tx.type)}
				/>
				<DetailRow
					label='Flow'
					value={
						tx.flow === 'CREDIT' ?
							'Credit (incoming)'
						:	'Debit (outgoing)'
					}
				/>
				<DetailRow
					label='Fee'
					value={fee > 0 ? formatNaira(fee) : 'Free'}
				/>
				<DetailRow
					label='Reference'
					value={tx.reference}
					className='font-mono text-xs'
				/>
				<DetailRow
					label='Date'
					value={formatDateTime(tx.createdAt)}
				/>
				{tx.sourceModule && tx.sourceModule !== 'WALLET' && (
					<DetailRow
						label='Source'
						value={formatType(tx.sourceModule)}
					/>
				)}
				{tx.sourceReference && (
					<DetailRow
						label='Source reference'
						value={tx.sourceReference}
						className='font-mono text-xs'
					/>
				)}
			</div>

			{/* Balance info */}
			<div className={`${PANEL} px-5 py-1`}>
				<DetailRow
					label='Balance before'
					value={formatNaira(tx.balanceBefore)}
				/>
				<DetailRow
					label='Balance after'
					value={formatNaira(tx.balanceAfter)}
				/>
			</div>

		</WalletFrame>
	);
}
