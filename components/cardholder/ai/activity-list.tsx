import { describeActivity, describeOutcome } from '@/lib/ai/describe-activity';
import type { AiActivityItem } from '@/lib/services/ai-assistants';

const when = (iso: string) =>
	new Date(iso).toLocaleString('en-GB', {
		day: 'numeric',
		month: 'short',
		hour: 'numeric',
		minute: '2-digit',
		hour12: true,
		timeZone: 'Africa/Lagos',
	});

const OUTCOME = {
	done: null,
	refused: 'Not allowed',
	stopped: 'Too many requests, stopped',
} as const;

export function ActivityList({ items, cards }: { items: AiActivityItem[]; cards: Record<string, string> }) {
	if (!items.length) {
		return <p className='rounded-[20px] border border-white/10 bg-[#131313] p-4 text-sm text-[#9A9A9A]'>Nothing yet.</p>;
	}
	return (
		<ul className='divide-y divide-white/8 overflow-hidden rounded-[20px] border border-white/10 bg-[#131313]'>
			{items.map((item) => {
				const outcome = OUTCOME[describeOutcome(item.status)];
				const card = item.profileId ? cards[item.profileId] : undefined;
				return (
					<li key={item.id} className='flex items-start justify-between gap-3 px-4 py-3'>
						<div className='min-w-0'>
							<p className='text-sm'>
								{describeActivity(item.method, item.route)}
								{card ? <span className='text-[#9A9A9A]'> · {card}</span> : null}
							</p>
							<p className='text-xs text-[#9A9A9A]'>
								{item.app ?? 'An assistant'}
								{outcome ? <span className='text-amber-400'> · {outcome}</span> : null}
							</p>
						</div>
						<time className='shrink-0 text-xs text-[#9A9A9A]' dateTime={item.createdAt}>
							{when(item.createdAt)}
						</time>
					</li>
				);
			})}
		</ul>
	);
}
