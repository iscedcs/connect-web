/** "22 Dec, 18:40" in Lagos time. */
export function txWhen(iso: string): string {
	const d = new Date(iso);
	const day = d.toLocaleDateString('en-NG', { day: 'numeric', month: 'short', timeZone: 'Africa/Lagos' });
	const time = d.toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Africa/Lagos' });
	return `${day}, ${time}`;
}
