'use client';

import { useCallback, useEffect, useRef, useState, useTransition } from 'react';
import { toast } from 'sonner';
import { ArrowDown, ArrowRight, Check, ChevronDown, Clock, Nfc, Phone, X } from 'lucide-react';
import { decide, waitingApprovals } from '@/actions/ai-assistants';
import type { CardBrief, HeldAction } from '@/lib/services/ai-assistants';
import { clock, minutesAgo, shortDay } from '@/lib/ai/when';
import { cn } from '@/lib/utils';
import { AppTile, CardPhoto, CopyButton } from './parts';

const CHECK_EVERY_MS = 10_000;
const CARRY_ON = 'I’ve approved it, carry on';

interface Props {
	initial: HeldAction[];
	cards: Record<string, CardBrief>;
	/** App names by connection id. */
	apps: Record<string, string>;
	/** The server's time, so a phone with a wrong clock doesn't hide a request. */
	serverNow: number;
}

/** What one request looks like, whichever kind it is. */
interface View {
	item: HeldAction;
	app: string;
	card?: CardBrief;
	now: number;
}

const endsAt = (item: HeldAction) => Date.parse(item.expiresAt);

/** "+234 803 000 0404" is easier to check than "+2348030000404". */
const spaced = (phone: string) => phone.replace(/^\+234(\d{3})(\d{3})(\d{4})$/, '+234 $1 $2 $3');

/**
 * What assistants are waiting to do. One request shows in full. With several,
 * the most urgent is open and the rest are short rows. There is no "approve
 * all": each of these is a change worth reading first.
 */
export function Approvals({ initial, cards, apps, serverNow }: Props) {
	const [items, setItems] = useState(initial);
	const [answers, setAnswers] = useState<Record<string, boolean>>({});
	const [openId, setOpenId] = useState<string | null>(null);
	const [now, setNow] = useState(serverNow);
	const [several, setSeveral] = useState(initial.length > 1);
	// Answered here, or being answered: the server stops listing these at once.
	const answering = useRef(new Set<string>());
	const top = useRef<HTMLElement>(null);

	useEffect(() => {
		const ahead = serverNow - Date.now();
		async function check() {
			if (document.visibilityState !== 'visible') return;
			const fresh = await waitingApprovals();
			const at = Date.now() + ahead;
			setNow(at);
			if (!fresh) return;
			const listed = new Set(fresh.map((i) => i.id));
			setItems((known) => [
				// Keep what was answered here and what ran out, so the page can say so.
				...known.filter((i) => !listed.has(i.id) && (answering.current.has(i.id) || endsAt(i) <= at)),
				...fresh,
			]);
			if (fresh.length > 1) setSeveral(true);
		}
		const timer = setInterval(check, CHECK_EVERY_MS);
		// Coming back from the assistant's app on a phone: look straight away.
		document.addEventListener('visibilitychange', check);
		return () => {
			clearInterval(timer);
			document.removeEventListener('visibilitychange', check);
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps -- the clock is set once
	}, []);

	const answer = useCallback(async (item: HeldAction, approve: boolean) => {
		answering.current.add(item.id);
		const result = await decide(item.id, approve);
		if (!result.success) {
			answering.current.delete(item.id);
			toast.error(result.error);
			return;
		}
		setAnswers((all) => ({ ...all, [item.id]: approve }));
		setOpenId(null);
		top.current?.focus({ preventScroll: true });
	}, []);

	const byTime = [...items].sort((a, b) => endsAt(a) - endsAt(b));
	const waiting = byTime.filter((i) => !(i.id in answers) && endsAt(i) > now);
	const settled = byTime.filter((i) => i.id in answers || endsAt(i) <= now);
	if (!waiting.length && !settled.length) return null;

	const view = (item: HeldAction): View => ({
		item,
		now,
		app: apps[item.connectionId] ?? 'An assistant',
		card: item.profileId ? cards[item.profileId] : undefined,
	});
	const open = waiting.find((i) => i.id === openId) ?? waiting[0];
	const heading = waiting.length
		? `${waiting.length} ${waiting.length === 1 ? 'request' : 'requests'} waiting for you`
		: 'Nothing else is waiting';
	const approvedOne = settled.some((i) => answers[i.id] && endsAt(i) > now);

	return (
		<section ref={top} tabIndex={-1} aria-label='Requests from your assistants' className='flex flex-col gap-4 outline-none'>
			<div role='status' className={several ? 'flex flex-col gap-1' : 'sr-only'}>
				<h2 className='text-xl font-bold tracking-[-0.025em] lg:text-[22px]'>{heading}</h2>
				<p className='text-[15px] text-[#9A9A9A]'>
					{waiting.length > 1
						? 'Answer each one. The most urgent is first.'
						: waiting.length
							? 'Read it, then approve or refuse.'
							: approvedOne
								? 'Go back to your assistant and tell it to carry on with what you approved.'
								: 'New requests appear here by themselves.'}
				</p>
			</div>
			<div className='flex flex-col gap-3'>
				{waiting.map((item) =>
					item === open ? (
						<Request key={item.id} {...view(item)} onAnswer={(yes) => answer(item, yes)} />
					) : (
						<ClosedRequest key={item.id} {...view(item)} onOpen={() => setOpenId(item.id)} />
					),
				)}
				{settled.map((item) => (
					<Outcome key={item.id} {...view(item)} approved={answers[item.id]} small={several} />
				))}
			</div>
		</section>
	);
}

/** The question, in the words of the change itself. */
function question({ item, card }: View): string {
	const on = card ? ` on ${card.name}` : '';
	switch (item.details?.kind) {
		case 'main_phone':
			return `Change the main phone number${on}?`;
		case 'delete_card':
			return 'Delete this card?';
		case 'remove_device':
			return `Remove this ${deviceKind(item.details.device)}?`;
		default:
			return `${item.action}${on}?`;
	}
}

function shortName({ item }: Pick<View, 'item'>): string {
	switch (item.details?.kind) {
		case 'main_phone':
			return 'Change the main phone number';
		case 'delete_card':
			return 'Delete a card';
		case 'remove_device':
			return `Remove a ${deviceKind(item.details.device)}`;
		default:
			return item.action;
	}
}

const deviceKind = (device: 'card' | 'wristband' | 'sticker' | null) =>
	device === 'card' ? 'tap card' : (device ?? 'paired device');

function Request(props: View & { onAnswer: (approve: boolean) => Promise<void> }) {
	const { item, app, card, now, onAnswer } = props;
	const [pending, start] = useTransition();
	const { details } = item;
	const deleting = details?.kind === 'delete_card';
	const choose = (approve: boolean) => start(() => onAnswer(approve));

	return (
		<article
			className={cn(
				'flex overflow-hidden rounded-3xl border bg-[#151515]',
				deleting ? 'border-red-400/40' : 'border-amber-400/40',
			)}
		>
			<div className='flex min-w-0 flex-1 flex-col gap-4 p-4.5 lg:gap-5.5 lg:px-8 lg:pb-7.5 lg:pt-7'>
				<div className='flex items-center justify-between gap-4'>
					<div className='flex min-w-0 items-center gap-3'>
						<AppTile app={app} />
						<div className='min-w-0'>
							<p className='truncate text-[15px] font-semibold'>{app} is asking</p>
							<p className='text-[13px] text-[#9A9A9A]'>{minutesAgo(item.createdAt, now)}</p>
						</div>
					</div>
					<Deadline item={item} className='hidden min-h-8 rounded-full bg-amber-400/12 px-3 text-[13px] sm:inline-flex' />
				</div>
				<h3 className='text-balance text-2xl font-bold leading-[1.15] tracking-[-0.03em] lg:text-[30px]'>{question(props)}</h3>
				{details?.kind === 'main_phone' && <Numbers from={details.from} to={details.to} />}
				{details?.kind === 'delete_card' && (
					<Subject danger icon={<CardPhoto card={card ?? { name: 'Card', profilePhoto: null }} />} title={card?.name ?? 'This card'}>
						{contents(details)}
					</Subject>
				)}
				{details?.kind === 'remove_device' && (
					<Subject
						icon={
							<span className='flex h-11 w-17 shrink-0 items-center justify-center rounded-lg border border-white/18 bg-[#2A2A2A]'>
								<Nfc className='size-5.5' />
							</span>
						}
						title={details.name || `Your ${deviceKind(details.device)}`}
					>
						{`Paired${card ? ` with ${card.name}` : ''} on ${shortDay(details.pairedAt)}`}
					</Subject>
				)}
				<Effects {...props} />
				<div className='mt-auto flex flex-col gap-4 lg:flex-row lg:flex-wrap lg:items-center lg:gap-5'>
					<div className='flex gap-2.5'>
						<button
							type='button'
							onClick={() => choose(true)}
							disabled={pending}
							className={cn(
								'inline-flex min-h-13 flex-1 items-center justify-center gap-2 rounded-full px-3 text-base font-semibold disabled:opacity-50 lg:flex-none lg:px-7',
								deleting
									? 'bg-red-400 text-[#1F0A0A] hover:bg-red-300'
									: 'bg-cp-primary text-cp-on-primary hover:bg-cp-primary-hover',
							)}
						>
							<Check className='size-4.5' strokeWidth={2.4} />
							{deleting ? 'Delete card' : 'Approve'}
						</button>
						<button
							type='button'
							onClick={() => choose(false)}
							disabled={pending}
							className='inline-flex min-h-13 flex-1 items-center justify-center rounded-full border border-white/28 px-3 text-base font-medium hover:bg-white/5 disabled:opacity-50 lg:flex-none lg:px-7'
						>
							{deleting ? 'Keep it' : 'Refuse'}
						</button>
					</div>
					<Deadline item={item} className='text-sm sm:hidden' />
					<p className='text-sm text-[#9A9A9A]'>
						Didn’t ask for this? {deleting ? 'Keep it' : 'Refuse it'}, and nothing changes.
					</p>
				</div>
			</div>
			{details?.kind === 'main_phone' && card && <CardAfter card={card} from={details.from} to={details.to} />}
		</article>
	);
}

function Deadline({ item, className }: { item: HeldAction; className?: string }) {
	return (
		<span className={cn('inline-flex items-center gap-2 whitespace-nowrap font-semibold text-amber-300', className)}>
			<Clock className='size-4' />
			Answer before {clock(item.expiresAt)}
		</span>
	);
}

/** The number in use and the new one, side by side, or one above the other on a phone. */
function Numbers({ from, to }: { from: string | null; to: string }) {
	return (
		<div className='flex flex-col max-lg:overflow-hidden max-lg:rounded-2xl max-lg:border max-lg:border-white/10 lg:flex-row'>
			<div className='flex flex-1 flex-col gap-1 bg-[#0B0B0B] px-4 py-3.5 lg:rounded-2xl lg:border lg:border-white/10 lg:px-5.5 lg:py-5'>
				<span className='text-[13px] text-[#9A9A9A] lg:text-sm'>Main number now</span>
				<span className='text-lg font-medium tabular-nums text-[#B8B5AE] lg:text-[22px]'>{from ? spaced(from) : 'None'}</span>
			</div>
			<span className='relative z-10 -my-4.5 mr-4 flex size-9 shrink-0 items-center justify-center self-end rounded-full bg-cp-primary text-cp-on-primary lg:-mx-2.5 lg:my-0 lg:size-11 lg:self-center lg:border-4 lg:border-[#151515]'>
				<ArrowDown className='size-4.5 lg:hidden' strokeWidth={2.2} />
				<ArrowRight className='hidden size-5 lg:block' strokeWidth={2.2} />
			</span>
			<div className='flex flex-1 flex-col gap-1 border-white/10 bg-cp-primary/8 px-4 py-3.5 max-lg:border-t lg:rounded-2xl lg:border lg:border-cp-primary/45 lg:py-5 lg:pl-6.5 lg:pr-5.5'>
				<span className='text-[13px] font-semibold text-cp-primary lg:text-sm'>New main number</span>
				<span className='text-[22px] font-bold tabular-nums'>{spaced(to)}</span>
			</div>
		</div>
	);
}

function Subject({
	icon,
	title,
	danger = false,
	children,
}: {
	icon: React.ReactNode;
	title: string;
	danger?: boolean;
	children: React.ReactNode;
}) {
	return (
		<div
			className={cn(
				'flex items-center gap-3.5 rounded-2xl border bg-[#0B0B0B] p-4',
				danger ? 'border-red-400/35' : 'border-white/12',
			)}
		>
			{icon}
			<div className='min-w-0'>
				<p className='truncate text-[17px] font-semibold'>{title}</p>
				<p className='text-sm text-[#9A9A9A]'>{children}</p>
			</div>
		</div>
	);
}

function contents(d: { links: number; socials: number; videos: number; phones: number }): string {
	const parts = [
		[d.links, 'link'],
		[d.socials, 'social'],
		[d.videos, 'video'],
		[d.phones, 'phone number'],
	] as const;
	const text = parts.filter(([n]) => n > 0).map(([n, word]) => `${n} ${word}${n === 1 ? '' : 's'}`);
	return text.length ? text.join(' · ') : 'Nothing on it yet';
}

/** What happens if the answer is yes. */
function Effects({ item, card }: View) {
	const { details } = item;
	if (!details) return null;
	const lines =
		details.kind === 'main_phone'
			? [
					'Visitors who tap Save contact get the new number.',
					...(details.from ? ['The old number stays on the card. You can hide it later.'] : []),
				]
			: details.kind === 'delete_card'
				? ['The card’s link and QR code stop working for everyone.']
				: [`Tapping it no longer opens ${card?.name ?? 'your card'}.`];
	const Icon = details.kind === 'main_phone' ? Check : X;
	return (
		<ul className='flex flex-col gap-2'>
			{lines.map((line) => (
				<li key={line} className='flex items-start gap-2.5 text-sm text-[#B8B5AE]'>
					<Icon
						className={cn(
							'mt-0.5 size-4.5 shrink-0',
							details.kind === 'main_phone' ? 'text-[#9A9A9A]' : details.kind === 'delete_card' ? 'text-red-300' : 'text-amber-300',
						)}
					/>
					{line}
				</li>
			))}
		</ul>
	);
}

/** The card with the new number on it. Desktop only: a phone has no room beside the question. */
function CardAfter({ card, from, to }: { card: CardBrief; from: string | null; to: string }) {
	const about = [card.position, card.location].filter(Boolean).join(' · ');
	return (
		<div className='hidden w-[340px] shrink-0 flex-col gap-4 border-l border-white/8 bg-[#0E0E0E] p-7 xl:flex'>
			<p className='text-sm font-semibold text-[#B8B5AE]'>Your card, if you approve</p>
			<div className='flex-1 overflow-hidden rounded-[22px] border border-white/12 bg-[#181818]'>
				<div className='h-16 bg-cp-primary/25' />
				<div className='flex flex-col gap-3.5 px-4.5 pb-4.5'>
					<CardPhoto card={card} className='-mt-8 size-16 border-4 border-[#181818] text-lg' />
					<div>
						<p className='truncate text-lg font-bold tracking-[-0.02em]'>{card.name}</p>
						{about && <p className='truncate text-sm text-[#B8B5AE]'>{about}</p>}
					</div>
					<div className='flex flex-col gap-2'>
						<NumberRow phone={to} note='Main · in Save contact' main />
						{from && <NumberRow phone={from} note='Still on the card' />}
					</div>
				</div>
			</div>
		</div>
	);
}

function NumberRow({ phone, note, main = false }: { phone: string; note: string; main?: boolean }) {
	return (
		<div
			className={cn(
				'flex items-center gap-3 rounded-[14px] px-3.5 py-3',
				main ? 'bg-cp-primary/12 ring-1 ring-inset ring-cp-primary/50' : 'bg-white/4',
			)}
		>
			<Phone className={cn('size-4.5 shrink-0', main ? 'text-cp-primary' : 'text-[#9A9A9A]')} />
			<div className='min-w-0'>
				<p className={cn('truncate text-[15px] tabular-nums', main ? 'font-semibold' : 'font-medium text-[#B8B5AE]')}>
					{spaced(phone)}
				</p>
				<p className={cn('text-xs', main ? 'text-cp-primary' : 'text-[#9A9A9A]')}>{note}</p>
			</div>
		</div>
	);
}

function ClosedRequest({ onOpen, ...view }: View & { onOpen: () => void }) {
	const { item, app, card } = view;
	return (
		<button
			type='button'
			onClick={onOpen}
			aria-expanded={false}
			className='flex w-full items-center gap-3.5 rounded-[20px] border border-amber-400/28 bg-[#151515] px-4.5 py-4 text-left hover:bg-[#191919] lg:py-4.5 lg:pl-8 lg:pr-6'
		>
			<AppTile app={app} />
			<span className='min-w-0 flex-1'>
				<span className='block font-semibold leading-snug'>{shortName(view)}</span>
				<span className='block text-sm text-[#9A9A9A]'>
					{card && `${card.name} · `}
					<span className='max-sm:sr-only'>{app} · </span>
					<span className='whitespace-nowrap font-medium text-amber-300'>before {clock(item.expiresAt)}</span>
				</span>
			</span>
			<span className='flex shrink-0 items-center gap-1.5 text-sm font-semibold text-cp-primary'>
				<span className='max-sm:sr-only'>Review</span>
				<ChevronDown className='size-4.5' />
			</span>
		</button>
	);
}

/** After an answer, or after ten minutes without one. */
function Outcome({ approved, small, ...view }: View & { approved?: boolean; small: boolean }) {
	const { item, app, card, now } = view;
	const late = endsAt(item) <= now;
	// An approval is good until the same deadline; after it, asking again is the only way.
	const state = approved === false ? 'refused' : late ? 'late' : 'approved';
	const before = clock(item.expiresAt);
	const Icon = state === 'approved' ? Check : state === 'refused' ? X : Clock;
	const what = shortName(view);
	const task = what.charAt(0).toLowerCase() + what.slice(1);

	const title = small
		? { approved: `Approved: ${task}`, refused: `Refused: ${task}`, late: `Out of time: ${task}` }[state]
		: { approved: 'Approved. One more step.', refused: 'Refused. Nothing changed.', late: 'This request ran out of time' }[state];
	const text = {
		approved: small
			? `Now tell ${app} “${CARRY_ON}” before ${before}.`
			: `Go back to ${app} and send it this message before ${before}. Then it makes the change.`,
		refused: small
			? `${card ? `${card.name} · ` : ''}Nothing changed.`
			: `If you didn’t ask ${app} for this, you can disconnect it below.`,
		late: approved
			? `If ${app} hasn’t made the change yet, ask it again.`
			: `Nothing changed. If you still want it, ask ${app} again and answer within 10 minutes.`,
	}[state];

	return (
		<div
			className={cn(
				'flex border bg-[#131313]',
				small ? 'items-center gap-3.5 rounded-[20px] px-4.5 py-3.5 lg:pl-8 lg:pr-6' : 'flex-col gap-4 rounded-3xl px-4.5 py-5 lg:flex-row lg:gap-6 lg:p-8',
				state === 'approved' ? 'border-cp-primary/40' : 'border-white/14',
			)}
		>
			<span
				className={cn(
					'flex shrink-0 items-center justify-center rounded-full',
					small ? 'size-10' : 'size-14',
					state === 'approved' ? 'bg-cp-primary text-cp-on-primary' : 'bg-[#2A2A2A]',
				)}
			>
				<Icon className={small ? 'size-5' : 'size-7'} strokeWidth={2.4} />
			</span>
			<div className={cn('flex min-w-0 flex-1 flex-col', small ? 'gap-0.5' : 'gap-3.5')}>
				<div className={small ? undefined : 'flex flex-col gap-1.5'}>
					<p className={small ? 'text-[15px] font-semibold leading-snug' : 'text-2xl font-bold leading-tight tracking-[-0.03em] lg:text-[28px]'}>
						{title}
					</p>
					<p className={cn('text-[#B8B5AE]', small ? 'text-sm' : 'max-w-[620px]')}>{text}</p>
				</div>
				{state === 'approved' && !small && (
					<div className='flex max-w-[520px] items-center gap-3 rounded-2xl border border-white/12 bg-[#0B0B0B] py-2 pl-4.5 pr-2'>
						<span className='flex-1'>{CARRY_ON}</span>
						<CopyButton text={CARRY_ON} label='Copy the message' />
					</div>
				)}
			</div>
			{state === 'approved' && small && (
				<CopyButton text={CARRY_ON} label={`Copy the message for ${app}`} iconOnlyOnPhone>
					Copy message
				</CopyButton>
			)}
		</div>
	);
}
