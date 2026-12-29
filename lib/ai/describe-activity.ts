/**
 * Turns what an assistant called into plain words (connect-nest records only
 * the method, the route and whether it worked; never what was in it).
 */
const RULES: Array<[RegExp, string, string]> = [
	[/\/profiles\/all$/, 'Looked at your cards', ''],
	[/\/profiles\/one\//, 'Looked at a card', ''],
	[/\/profiles\/update\//, '', 'Changed a card’s details'],
	[/\/contacts\/add$/, '', 'Added a phone number'],
	[/\/contacts\/set-primary\//, '', 'Changed the main phone number'],
	[/\/contacts\/visibility\//, '', 'Hid a phone number'],
	[/\/contacts\//, 'Looked at your phone numbers', ''],
	[/\/links\/add$/, '', 'Added a link'],
	[/\/links\/update\//, '', 'Changed a link'],
	[/\/links\/visibility\//, '', 'Showed or hid a link'],
	[/\/links\/reorder$/, '', 'Reordered links'],
	[/\/links\//, 'Looked at links', ''],
	[/\/social\/add$/, '', 'Added a social account'],
	[/\/social\/update\//, '', 'Changed a social account'],
	[/\/social\/visibility\//, '', 'Showed or hid a social account'],
	[/\/social\//, 'Looked at social accounts', ''],
	[/\/videos\/add$/, '', 'Added a video'],
	[/\/videos\/update\//, '', 'Changed a video'],
	[/\/videos\/visibility\//, '', 'Showed or hid a video'],
	[/\/videos\//, 'Looked at videos', ''],
	[/\/files\//, 'Looked at files', ''],
	[/\/forms\//, 'Looked at forms', ''],
	[/\/contact\/received$/, 'Looked at the people who left their details', ''],
];

export function describeActivity(method: string, route: string): string {
	const isChange = !['GET', 'HEAD'].includes(method.toUpperCase());
	for (const [pattern, read, change] of RULES) {
		if (pattern.test(route)) {
			const words = isChange ? change : read;
			if (words) return words;
		}
	}
	return isChange ? 'Made a change' : 'Looked at something';
}

/** What happened, for the person. */
export function describeOutcome(status: number): 'done' | 'refused' | 'stopped' {
	if (status >= 200 && status < 300) return 'done';
	if (status === 429) return 'stopped';
	return 'refused';
}
