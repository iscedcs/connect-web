import type { AiActivityItem } from '@/lib/services/ai-assistants';

/**
 * Turns what an assistant called into plain words (connect-nest records only
 * the method, the route and whether it worked; never what was in it).
 */
export type ActivityIcon = 'card' | 'phone' | 'link' | 'social' | 'video' | 'device' | 'delete' | 'other';

interface Change {
	icon: ActivityIcon;
	one: string;
	many: (n: number) => string;
}

const change = (icon: ActivityIcon, one: string, many: (n: number) => string): Change => ({ icon, one, many });
const times = (icon: ActivityIcon, one: string) => change(icon, one, (n) => `${one}, ${n} times`);

const DETAILS = times('card', 'Changed the card’s details');
const OTHER = change('other', 'Made a change', (n) => `Made ${n} other changes`);

const RULES: Array<[RegExp, Change]> = [
	[/\/profiles\/update\//, DETAILS],
	[/\/profiles\/delete\//, times('delete', 'Deleted a card')],
	[/\/contacts\/add$/, change('phone', 'Added a phone number', (n) => `Added ${n} phone numbers`)],
	[/\/contacts\/set-primary\//, times('phone', 'Changed the main phone number')],
	[/\/contacts\/visibility\//, change('phone', 'Hid a phone number', (n) => `Hid ${n} phone numbers`)],
	[/\/links\/add$/, change('link', 'Added a link', (n) => `Added ${n} links`)],
	[/\/links\/update\//, change('link', 'Changed a link', (n) => `Changed ${n} links`)],
	[/\/links\/visibility\//, change('link', 'Showed or hid a link', (n) => `Showed or hid ${n} links`)],
	[/\/links\/reorder$/, times('link', 'Reordered links')],
	[/\/social\/add$/, change('social', 'Added a social account', (n) => `Added ${n} social accounts`)],
	[/\/social\/update\//, change('social', 'Changed a social account', (n) => `Changed ${n} social accounts`)],
	[
		/\/social\/visibility\//,
		change('social', 'Showed or hid a social account', (n) => `Showed or hid ${n} social accounts`),
	],
	[/\/videos\/add$/, change('video', 'Added a video', (n) => `Added ${n} videos`)],
	[/\/videos\/update\//, change('video', 'Changed a video', (n) => `Changed ${n} videos`)],
	[/\/videos\/visibility\//, change('video', 'Showed or hid a video', (n) => `Showed or hid ${n} videos`)],
	[/\/devices\/unlink\//, change('device', 'Removed a paired device', (n) => `Removed ${n} paired devices`)],
];

const ruleFor = (route: string) => RULES.find(([pattern]) => pattern.test(route))?.[1] ?? OTHER;

const isChange = (item: AiActivityItem) => !['GET', 'HEAD'].includes(item.method.toUpperCase());
const isDone = (item: AiActivityItem) => item.status >= 200 && item.status < 300;

/** One line on the page: a single change, or several made together. */
export interface ActivityEntry {
	id: string;
	at: string;
	title: string;
	icon: ActivityIcon;
	/** How many changes this line stands for. */
	count: number;
	/** What was in it, when it holds more than one kind of change. */
	parts: string[];
	connectionId?: string;
	app: string | null;
	profileId: string | null;
	card: string | null;
	/** Why it didn't happen, or null when it did. */
	problem: string | null;
}

const TOGETHER_MS = 10 * 60_000;

/**
 * Newest first. Changes that worked, on the same card, by the same app and
 * within ten minutes of each other become one line. A change that failed
 * always stands alone, so it can't be missed.
 */
export function groupActivity(items: AiActivityItem[], cardName: (item: AiActivityItem) => string | null): ActivityEntry[] {
	const runs: AiActivityItem[][] = [];
	for (const item of items.filter(isChange)) {
		const run = runs.at(-1);
		const last = run?.at(-1);
		const joins =
			last &&
			isDone(item) &&
			isDone(last) &&
			item.profileId === last.profileId &&
			item.connectionId === last.connectionId &&
			Date.parse(last.createdAt) - Date.parse(item.createdAt) <= TOGETHER_MS;
		if (joins) run!.push(item);
		else runs.push([item]);
	}
	return runs.map((run) => {
		const [newest] = run;
		const card = cardName(newest);
		// Oldest first, so the parts read in the order they happened.
		const kinds = new Map<Change, number>();
		for (const item of [...run].reverse()) {
			const rule = ruleFor(item.route);
			kinds.set(rule, (kinds.get(rule) ?? 0) + 1);
		}
		const lines = [...kinds].map(([rule, n]) => (n === 1 ? rule.one : rule.many(n)));
		const mixed = kinds.size > 1;
		const filledIn = kinds.has(DETAILS) && kinds.size > 2;
		return {
			id: newest.id,
			at: newest.createdAt,
			title: mixed ? `${filledIn ? 'Filled in' : 'Updated'} ${card ?? 'a card'}` : lines[0],
			icon: mixed ? 'card' : [...kinds.keys()][0].icon,
			count: run.length,
			parts: mixed ? lines : [],
			connectionId: newest.connectionId,
			app: newest.app,
			profileId: newest.profileId,
			card,
			problem: isDone(newest) ? null : newest.status === 429 ? 'Stopped, too many' : 'Not saved',
		};
	});
}
