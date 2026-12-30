const ZONE = 'Africa/Lagos';

const dayKey = (at: number) => new Date(at).toLocaleDateString('en-CA', { timeZone: ZONE });

/** "3:50 pm", with a space that never breaks across two lines. */
export const clock = (iso: string) =>
	new Date(iso)
		.toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: ZONE })
		.toLowerCase()
		.replace(/\s/, '\u00a0');

/** "4 Dec" */
export const shortDay = (iso: string) =>
	new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: ZONE });

/** "Today", "Yesterday" or "Sunday 27 December" */
export function dayName(iso: string, now: number): string {
	const key = dayKey(Date.parse(iso));
	if (key === dayKey(now)) return 'Today';
	if (key === dayKey(now - 86_400_000)) return 'Yesterday';
	return new Date(iso)
		.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: ZONE })
		.replace(',', '');
}

/** "Just now", "2 minutes ago" */
export function minutesAgo(iso: string, now: number): string {
	const minutes = Math.floor((now - Date.parse(iso)) / 60_000);
	if (minutes < 1) return 'Just now';
	return minutes === 1 ? '1 minute ago' : `${minutes} minutes ago`;
}

const QUIET_AFTER_MS = 5 * 86_400_000;

/** When an app last did something, and whether that was recent. */
export function lastUsed(iso: string, now: number): { text: string; recent: boolean } {
	if (now - Date.parse(iso) > QUIET_AFTER_MS) return { text: `Not used since ${shortDay(iso)}`, recent: false };
	const day = dayName(iso, now);
	if (day === 'Today' || day === 'Yesterday') return { text: `Used ${day.toLowerCase()}, ${clock(iso)}`, recent: true };
	return { text: `Used ${shortDay(iso)}`, recent: true };
}
