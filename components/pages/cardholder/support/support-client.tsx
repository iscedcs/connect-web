'use client';

import { useEffect, useState, useCallback } from 'react';
import {
	submitSupportRequest,
	fetchSupportRequests,
	deleteSupportRequest,
	searchSupportRequests,
	fetchSupportRequestStats,
	type SupportRequest,
	type SupportRequestStats,
} from '@/lib/services/support-request';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
	MessageSquarePlus,
	Search,
	Trash2,
	ChevronDown,
	ChevronUp,
	LifeBuoy,
} from 'lucide-react';
import { toast } from 'sonner';
import { formatDistanceToNow } from 'date-fns';
import Link from 'next/link';
import { GHOST, PANEL, PRIMARY } from '@/components/cardholder/page-title';

export default function SupportClient({
	accessToken,
	prioritySupport,
}: {
	accessToken: string;
	prioritySupport: boolean;
}) {
	const [requests, setRequests] = useState<SupportRequest[]>([]);
	const [stats, setStats] = useState<SupportRequestStats | null>(null);
	const [page, setPage] = useState(1);
	const [totalPages, setTotalPages] = useState(1);
	const [loading, setLoading] = useState(true);
	const [searchQuery, setSearchQuery] = useState('');

	// New request form
	const [showForm, setShowForm] = useState(false);
	const [subject, setSubject] = useState('');
	const [message, setMessage] = useState('');
	const [submitting, setSubmitting] = useState(false);

	// Expanded detail
	const [expandedId, setExpandedId] = useState<string | null>(null);

	const loadRequests = useCallback(async () => {
		setLoading(true);
		try {
			const data =
				searchQuery.trim() ?
					await searchSupportRequests({
						accessToken,
						query: searchQuery,
						page,
					})
				:	await fetchSupportRequests({ accessToken, page });
			setRequests(data.supportRequests);
			setTotalPages(data.pagination.pages);
		} catch {
			toast.error('We couldn’t load your questions. Try again.');
		} finally {
			setLoading(false);
		}
	}, [accessToken, page, searchQuery]);

	const loadStats = useCallback(async () => {
		try {
			const s = await fetchSupportRequestStats({ accessToken });
			setStats(s);
		} catch {
			/* optional */
		}
	}, [accessToken]);

	useEffect(() => {
		loadRequests();
	}, [loadRequests]);

	useEffect(() => {
		loadStats();
	}, [loadStats]);

	// Debounced search
	useEffect(() => {
		const timeout = setTimeout(() => {
			setPage(1);
			loadRequests();
		}, 400);
		return () => clearTimeout(timeout);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [searchQuery]);

	async function handleSubmit() {
		if (!subject.trim() || !message.trim()) return;
		setSubmitting(true);
		try {
			await submitSupportRequest({
				accessToken,
				subject: subject.trim(),
				message: message.trim(),
			});
			toast.success('We have your question');
			setSubject('');
			setMessage('');
			setShowForm(false);
			loadRequests();
			loadStats();
		} catch {
			toast.error('We couldn’t send your question. Try again.');
		} finally {
			setSubmitting(false);
		}
	}

	async function handleDelete(id: string) {
		try {
			await deleteSupportRequest({ accessToken, id });
			setRequests((prev) => prev.filter((r) => r.id !== id));
			toast.success('Question removed');
			loadStats();
		} catch {
			toast.error('We couldn’t remove it. Try again.');
		}
	}

	return (
		<div className='flex flex-col gap-5'>
			{prioritySupport ?
				<p className='inline-flex w-fit items-center gap-2 rounded-full bg-cp-primary/12 px-3 py-1 text-sm font-medium text-cp-primary'>
					<LifeBuoy className='h-4 w-4' /> Your plan gets priority support
				</p>
			:	<div className={`${PANEL} flex flex-wrap items-center justify-between gap-3 p-4`}>
					<p className='text-sm text-[#C9C6BF]'>Pro Plus puts your questions first in line.</p>
					<Link href='/settings/subscription' className={GHOST}>See plans</Link>
				</div>
			}

			{stats && stats.totalRequests > 0 && (
				<div className='grid grid-cols-2 gap-3 sm:grid-cols-4'>
					<StatCard label='All' value={stats.totalRequests} />
					<StatCard label='Today' value={stats.todayRequests} />
					<StatCard label='This week' value={stats.thisWeekRequests} />
					<StatCard label='This month' value={stats.thisMonthRequests} />
				</div>
			)}

			{showForm ?
				<div className={`${PANEL} flex flex-col gap-3 p-5`}>
					<h2 className='text-[17px] font-semibold'>Ask a question</h2>
					<label htmlFor='support-subject' className='text-sm font-medium'>What’s it about?</label>
					<Input
						id='support-subject'
						placeholder='For example, my card won’t pair'
						value={subject}
						onChange={(e) => setSubject(e.target.value)}
						className='min-h-11 rounded-xl border-white/12 bg-white/4 text-white'
					/>
					<label htmlFor='support-message' className='text-sm font-medium'>Tell us more</label>
					<Textarea
						id='support-message'
						placeholder='What happened, and what did you expect?'
						value={message}
						onChange={(e) => setMessage(e.target.value)}
						rows={5}
						className='resize-none rounded-xl border-white/12 bg-white/4 text-white'
					/>
					<div className='mt-1 flex flex-wrap gap-2'>
						<button
							type='button'
							onClick={handleSubmit}
							disabled={submitting || !subject.trim() || !message.trim()}
							className={PRIMARY}
						>
							{submitting ? 'Sending' : 'Send my question'}
						</button>
						<button type='button' onClick={() => setShowForm(false)} className={GHOST}>
							Cancel
						</button>
					</div>
				</div>
			:	<button type='button' onClick={() => setShowForm(true)} className={`${PRIMARY} w-fit`}>
					<MessageSquarePlus className='h-4 w-4' />
					Ask a question
				</button>
			}

			<section className='flex flex-col gap-3'>
				<div className='flex flex-wrap items-center justify-between gap-3'>
					<h2 className='font-mono text-[11px] uppercase tracking-[0.14em] text-[#9A9A9A]'>Your questions</h2>
					<div className='relative w-full sm:w-64'>
						<Search className='absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40' />
						<Input
							aria-label='Search your questions'
							placeholder='Search'
							value={searchQuery}
							onChange={(e) => setSearchQuery(e.target.value)}
							className='min-h-11 rounded-full border-white/12 bg-white/4 pl-10 text-white'
						/>
					</div>
				</div>

				{loading ?
					<div className='flex flex-col gap-2'>
						{[...Array(3)].map((_, i) => (
							<div key={i} className='h-20 animate-pulse rounded-[20px] bg-white/5' />
						))}
					</div>
				: requests.length === 0 ?
					<div className={`${PANEL} flex flex-col items-center gap-2 px-6 py-12 text-center`}>
						<LifeBuoy className='h-9 w-9 text-white/25' />
						<p className='text-[15px] font-medium'>
							{searchQuery.trim() ? 'Nothing matches that search' : 'You haven’t asked anything yet'}
						</p>
					</div>
				:	<ul className={`${PANEL} divide-y divide-white/8 overflow-hidden`}>
						{requests.map((r) => {
							const open = expandedId === r.id;
							return (
								<li key={r.id}>
									<button
										type='button'
										aria-expanded={open}
										onClick={() => setExpandedId(open ? null : r.id)}
										className='flex w-full items-start justify-between gap-3 px-5 py-4 text-left hover:bg-white/[0.03]'
									>
										<span className='min-w-0 flex-1'>
											<span className='flex flex-wrap items-center gap-2'>
												<span className='text-[15px] font-medium'>{r.subject}</span>
												{(r.isPriority || r.priority === 'HIGH') && (
													<span className='rounded-full bg-cp-primary/12 px-2 py-0.5 text-[11px] font-semibold text-cp-primary'>
														Priority
													</span>
												)}
											</span>
											<span className='mt-1 block text-sm text-[#9A9A9A]'>
												{formatDistanceToNow(new Date(r.createdAt), { addSuffix: true })}
											</span>
										</span>
										{open ?
											<ChevronUp className='h-4 w-4 shrink-0 text-white/40' />
										:	<ChevronDown className='h-4 w-4 shrink-0 text-white/40' />}
									</button>
									{open && (
										<div className='px-5 pb-4'>
											<p className='whitespace-pre-wrap text-sm text-[#C9C6BF]'>{r.message}</p>
											<div className='mt-3 flex justify-end'>
												<button
													type='button'
													onClick={() => handleDelete(r.id)}
													className='flex min-h-9 items-center gap-1.5 rounded-full px-3 text-sm text-red-300/80 hover:bg-red-500/10 hover:text-red-300'
												>
													<Trash2 className='h-3.5 w-3.5' />
													Remove
												</button>
											</div>
										</div>
									)}
								</li>
							);
						})}
					</ul>
				}

				{totalPages > 1 && (
					<div className='flex items-center justify-center gap-3 pt-1'>
						<button type='button' onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1} className={GHOST}>
							Back
						</button>
						<span className='text-sm text-[#9A9A9A]'>
							Page {page} of {totalPages}
						</span>
						<button type='button' onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page >= totalPages} className={GHOST}>
							Next
						</button>
					</div>
				)}
			</section>

			<p className='text-sm text-[#9A9A9A]'>
				You can also email{' '}
				<a href='mailto:support@isce.tech' className='font-medium text-white underline underline-offset-4'>
					support@isce.tech
				</a>
				. We usually answer within 24 to 48 hours.
			</p>
		</div>
	);
}

function StatCard({ label, value }: { label: string; value: number }) {
	return (
		<div className={`${PANEL} px-4 py-3`}>
			<p className='font-mono text-xl font-semibold'>{value}</p>
			<p className='text-sm text-[#9A9A9A]'>{label}</p>
		</div>
	);
}
