/**
 * The address people paste into Claude or ChatGPT. Unset means AI assistants
 * are switched off here: the page and the Settings row do not appear.
 */
export function aiConnectorUrl(): string | null {
	const url = (process.env.AI_CONNECTOR_URL || '').trim();
	return url || null;
}
