import { getAuthInfo } from '@/actions/auth';

/**
 * AI assistants on a person's LYNCON cards (connect-nest docs/specs/lyncon-ai-access.md).
 * Held actions, activity and the on/off switch live in connect-nest; the list of
 * connected apps and Disconnect live in ISCE sign-in.
 */

const CONNECT_API_URL = (() => {
	const raw = process.env.CONNECT_API_URL || process.env.NEXT_PUBLIC_CONNECT_API_URL || '';
	return raw ? `${raw.replace(/\/+$/, '').replace(/\/api$/, '')}/api` : '';
})();

const AUTH_API_URL = (process.env.AUTH_API_URL || process.env.NEXT_PUBLIC_AUTH_API_URL || '').replace(/\/+$/, '');

export class AiApiError extends Error {
	constructor(
		message: string,
		readonly status: number,
	) {
		super(message);
	}
}

/** What a request would change. Missing on a server that only sends the words. */
export type HeldActionDetails =
	| { kind: 'main_phone'; from: string | null; to: string }
	| { kind: 'delete_card'; links: number; socials: number; videos: number; phones: number }
	| {
			kind: 'remove_device';
			deviceId: string;
			name: string | null;
			device: 'card' | 'wristband' | 'sticker' | null;
			pairedAt: string;
	  };

/** Something an assistant asked to do that waits for the person. */
export interface HeldAction {
	id: string;
	action: string;
	details?: HeldActionDetails | null;
	profileId: string | null;
	connectionId: string;
	createdAt: string;
	expiresAt: string;
}

export interface AiActivityItem {
	id: string;
	connectionId?: string;
	app: string | null;
	/** The card's name, kept after the card is deleted. */
	card?: string | null;
	method: string;
	route: string;
	profileId: string | null;
	status: number;
	createdAt: string;
}

export interface AiConnection {
	id: string;
	app: string;
	scopes: string[];
	connectedAt: string;
	lastUsedAt: string;
	endsAt: string;
}

async function call<T>(base: string, path: string, init?: RequestInit): Promise<T> {
	const auth = await getAuthInfo();
	if ('error' in auth) throw new AiApiError('Not authenticated', 401);
	if (!base) throw new AiApiError('Not set up', 503);
	const res = await fetch(`${base}${path}`, {
		...init,
		cache: 'no-store',
		headers: {
			Authorization: `Bearer ${auth.accessToken}`,
			...(init?.body ? { 'Content-Type': 'application/json' } : {}),
		},
	});
	if (!res.ok) {
		let message = `Request failed (${res.status})`;
		try {
			const body = await res.json();
			if (typeof body?.message === 'string') message = body.message;
		} catch {
			// no body
		}
		throw new AiApiError(message, res.status);
	}
	return (res.status === 204 ? null : await res.json()) as T;
}

const connect = <T>(path: string, init?: RequestInit) => call<T>(CONNECT_API_URL, path, init);
const signIn = <T>(path: string, init?: RequestInit) => call<T>(AUTH_API_URL, path, init);

export const getWaitingApprovals = () => connect<HeldAction[]>('/ai/held-actions');
export const getAiActivity = () => connect<AiActivityItem[]>('/ai/activity?changes=true');
export const getAiSettings = () => connect<{ aiEnabled: boolean }>('/ai/settings');
export const decideApproval = (id: string, approve: boolean) =>
	connect(`/ai/held-actions/${id}/${approve ? 'approve' : 'refuse'}`, { method: 'POST' });
export const setAiEnabled = (aiEnabled: boolean) =>
	connect('/ai/settings', { method: 'PUT', body: JSON.stringify({ aiEnabled }) });

export interface CardBrief {
	name: string;
	position: string | null;
	location: string | null;
	profilePhoto: string | null;
}

/** The person's cards by id, so approvals and activity can show which one. */
export async function getCards(): Promise<Record<string, CardBrief>> {
	const answer = await connect<{ data?: { profiles?: Array<CardBrief & { id: string }> } }>('/profiles/all?per_page=50');
	return Object.fromEntries(
		(answer.data?.profiles ?? []).map(({ id, name, position, location, profilePhoto }) => [
			id,
			{ name, position, location, profilePhoto },
		]),
	);
}

/** Apps connected to LYNCON, with what the person allowed each. */
export async function getAiConnections(): Promise<AiConnection[]> {
	const body = await signIn<{
		data?: Array<{
			id: string;
			app: string;
			products?: Array<{ product: string; scopes: string[] }>;
			connectedAt: string;
			lastUsedAt: string;
			endsAt: string;
		}>;
	}>('/oauth/connections');
	return (body.data ?? []).flatMap((c) => {
		const lyncon = c.products?.find((p) => p.product === 'LYNCON');
		return lyncon
			? [{ id: c.id, app: c.app, scopes: lyncon.scopes, connectedAt: c.connectedAt, lastUsedAt: c.lastUsedAt, endsAt: c.endsAt }]
			: [];
	});
}

/** Takes LYNCON off this connection only; the app keeps any other product it holds. */
export const disconnectFromLyncon = (id: string) =>
	signIn(`/oauth/connections/${id}/products/LYNCON`, { method: 'DELETE' });
