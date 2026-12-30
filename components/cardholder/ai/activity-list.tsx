'use client';

import { useState } from 'react';
import { AtSign, Check, ChevronDown, IdCard, Link2, Nfc, Pencil, Phone, Trash2, Video } from 'lucide-react';
import { PANEL } from '@/components/cardholder/page-title';
import type { ActivityEntry, ActivityIcon } from '@/lib/ai/describe-activity';
import { clock, dayName } from '@/lib/ai/when';
import { cn } from '@/lib/utils';

const ICONS: Record<ActivityIcon, typeof Phone> = {
	card: IdCard,
	phone: Phone,
	link: Link2,
	social: AtSign,
	video: Video,
	device: Nfc,
	delete: Trash2,
	other: Pencil,
};

const FIRST = 8;

/** What assistants changed, newest first, under the day it happened. */
export function ActivityList({ entries, now }: { entries: ActivityEntry[]; now: number }) {
	const [shown, setShown] = useState(FIRST);
	const days: Array<{ name: string; entries: ActivityEntry[] }> = [];
	for (const entry of entries.slice(0, shown)) {
		const name = dayName(entry.at, now);
		if (days.at(-1)?.name === name) days.at(-1)!.entries.push(entry);
		else days.push({ name, entries: [entry] });
	}
	const firstWithParts = entries.find((e) => e.parts.length)?.id;

	return (
		<section className={cn(PANEL, 'min-w-0 px-4.5 pb-2 pt-4.5 lg:px-7 lg:pb-3 lg:pt-6')}>
			<h2 className='text-xl font-bold tracking-[-0.02em]'>What they changed</h2>
			{!entries.length && (
				<p className='py-4 text-[15px] text-[#9A9A9A]'>Nothing yet. Each change an assistant makes is listed here.</p>
			)}
			{days.map((day) => (
				<div key={day.name}>
					<h3 className='pb-0.5 pt-3.5 text-[13px] font-semibold text-[#9A9A9A]'>{day.name}</h3>
					<ul className='divide-y divide-white/7'>
						{day.entries.map((entry) => (
							<li key={entry.id} className='py-3.5'>
								{entry.parts.length ? (
									<details className='group' open={entry.id === firstWithParts}>
										<summary className='flex cursor-pointer list-none items-center gap-3.5 rounded-xl [&::-webkit-details-marker]:hidden'>
											<Line entry={entry} />
											<ChevronDown className='size-4.5 shrink-0 text-[#B8B5AE] group-open:rotate-180' />
										</summary>
										<ul className='mt-3 grid gap-x-5 gap-y-2.5 rounded-[14px] bg-[#0E0E0E] px-4 py-3.5 sm:ml-13.5 sm:grid-cols-2'>
											{entry.parts.map((part) => (
												<li key={part} className='flex items-start gap-2.5 text-sm text-[#B8B5AE]'>
													<Check className='mt-0.5 size-4 shrink-0 text-cp-primary' strokeWidth={2.4} />
													{part}
												</li>
											))}
										</ul>
									</details>
								) : (
									<div className='flex items-center gap-3.5'>
										<Line entry={entry} />
										{entry.problem && (
											<span className='shrink-0 text-[13px] font-semibold text-red-300'>{entry.problem}</span>
										)}
									</div>
								)}
							</li>
						))}
					</ul>
				</div>
			))}
			{entries.length > shown && (
				<div className='flex justify-center border-t border-white/7 pt-1.5'>
					<button
						type='button'
						onClick={() => setShown((n) => n + 20)}
						className='inline-flex min-h-11 items-center gap-1.5 px-3 text-sm font-medium text-[#B8B5AE] hover:text-white'
					>
						Show older changes
						<ChevronDown className='size-4' />
					</button>
				</div>
			)}
		</section>
	);
}

function Line({ entry }: { entry: ActivityEntry }) {
	const Icon = ICONS[entry.icon];
	const facts = [
		entry.parts.length ? `${entry.count} changes` : entry.card,
		entry.app ?? 'An assistant',
		clock(entry.at),
	].filter(Boolean);
	return (
		<>
			<span
				aria-hidden='true'
				className={cn(
					'flex size-10 shrink-0 items-center justify-center rounded-xl',
					entry.problem ? 'bg-red-400/12 text-red-300' : 'bg-white/6 text-[#B8B5AE]',
				)}
			>
				<Icon className='size-4.5' />
			</span>
			<span className='min-w-0 flex-1'>
				<span className='block text-[15px] font-semibold leading-snug'>{entry.title}</span>
				<span className='block text-[13px] text-[#9A9A9A]'>{facts.join(' · ')}</span>
			</span>
		</>
	);
}
