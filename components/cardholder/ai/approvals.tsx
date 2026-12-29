'use client';

import { useEffect, useState, useTransition } from 'react';
import { toast } from 'sonner';
import { Check, ShieldAlert, X } from 'lucide-react';
import { decide, waitingApprovals } from '@/actions/ai-assistants';
import type { HeldAction } from '@/lib/services/ai-assistants';

const CHECK_EVERY_MS = 10_000;

const clock = (iso: string) =>
	new Date(iso).toLocaleTimeString('en-NG', {
		hour: 'numeric',
		minute: '2-digit',
		hour12: true,
		timeZone: 'Africa/Lagos',
	});

interface Props {
	initial: HeldAction[];
	/** Card names by id, and app names by connection id. */
	cards: Record<string, string>;
	apps: Record<string, string>;
}

/** What assistants are waiting to do, with Approve and Refuse. Shows nothing when there is nothing. */
export function Approvals({ initial, cards, apps }: Props) {
	const [items, setItems] = useState(initial);
	const [decided, setDecided] = useState<{ item: HeldAction; approved: boolean }[]>([]);

	useEffect(() => {
		const timer = setInterval(async () => {
			if (document.visibilityState !== 'visible') return;
			const fresh = await waitingApprovals();
			if (fresh) setItems(fresh);
		}, CHECK_EVERY_MS);
		return () => clearInterval(timer);
	}, []);

	const waiting = items.filter((i) => !decided.some((d) => d.item.id === i.id));
	if (!waiting.length && !decided.length) return null;

	return (
		<section aria-live='polite' className='space-y-3'>
			{waiting.length > 0 && (
				<h2 className='flex items-center gap-2 text-base font-semibold'>
					<ShieldAlert className='h-5 w-5 text-amber-400' />
					Waiting for your yes
				</h2>
			)}
			{waiting.map((item) => (
				<ApprovalCard
					key={item.id}
					item={item}
					app={apps[item.connectionId] ?? 'An assistant'}
					card={item.profileId ? cards[item.profileId] : undefined}
					onDecided={(approved) => setDecided((all) => [...all, { item, approved }])}
				/>
			))}
			{decided.map(({ item, approved }) => (
				<p
					key={item.id}
					className='flex items-start gap-2 rounded-[20px] border border-white/10 bg-[#131313] p-4 text-sm'
				>
					{approved ? (
						<Check className='mt-0.5 h-4 w-4 shrink-0 text-cp-success' />
					) : (
						<X className='mt-0.5 h-4 w-4 shrink-0 text-[#9A9A9A]' />
					)}
					<span>
						{approved
							? `Approved. Now go back to ${apps[item.connectionId] ?? 'the app'} and tell it to carry on.`
							: `Refused. ${apps[item.connectionId] ?? 'The app'} can’t do it.`}
					</span>
				</p>
			))}
		</section>
	);
}

function ApprovalCard({
	item,
	app,
	card,
	onDecided,
}: {
	item: HeldAction;
	app: string;
	card?: string;
	onDecided: (approved: boolean) => void;
}) {
	const [pending, start] = useTransition();

	function choose(approve: boolean) {
		start(async () => {
			const result = await decide(item.id, approve);
			if (result.success) onDecided(approve);
			else toast.error(result.error);
		});
	}

	return (
		<div className='flex flex-col gap-4 rounded-xl border border-amber-400/40 bg-amber-400/5 p-4'>
			<div className='min-w-0'>
				<p className='font-medium text-balance'>
					{app} wants to {item.action.charAt(0).toLowerCase() + item.action.slice(1)}
					{card ? ` on “${card}”` : ''}
				</p>
				<p className='mt-1 text-xs text-[#9A9A9A]'>
					Answer before {clock(item.expiresAt)}. If you didn’t ask for this, refuse it.
				</p>
			</div>
			<div className='flex gap-2'>
				<button
					onClick={() => choose(false)}
					disabled={pending}
					className='flex-1 rounded-lg border border-white/15 px-4 py-2.5 text-sm font-medium hover:bg-white/5 disabled:opacity-50'
				>
					Refuse
				</button>
				<button
					onClick={() => choose(true)}
					disabled={pending}
					className='flex-1 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-black hover:bg-white/90 disabled:opacity-50'
				>
					Approve
				</button>
			</div>
		</div>
	);
}
