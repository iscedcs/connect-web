import { cookies } from 'next/headers';
import { generateMetadata } from '@/lib/metadata';
import IsceTagSettings, { type TagChangeStatus } from '@/components/settings/account/isce-tag-settings';

export const metadata = generateMetadata({
	title: 'ISCE Tag',
	description: 'Set or change your public @handle on the ISCE platform.',
	keywords: ['ISCE Tag', 'handle', 'username', 'profile'],
	noIndex: true,
});

const AUTH_API_URL = process.env.AUTH_API_URL ?? '';

async function fetchTagData(accessToken: string) {
	const [meRes, historyRes, statusRes] = await Promise.all([
		fetch(`${AUTH_API_URL}/user/me`, {
			headers: { Authorization: `Bearer ${accessToken}` },
			cache: 'no-store',
		}).catch(() => null),
		fetch(`${AUTH_API_URL}/user/tag-history`, {
			headers: { Authorization: `Bearer ${accessToken}` },
			cache: 'no-store',
		}).catch(() => null),
		// One change ever, after BVN verification on Fiscus (isce-auth docs/TAG_RULES.md).
		fetch(`${AUTH_API_URL}/user/tag-change-status`, {
			headers: { Authorization: `Bearer ${accessToken}` },
			cache: 'no-store',
		}).catch(() => null),
	]);

	const statusJson = statusRes?.ok ? await statusRes.json().catch(() => null) : null;
	const changeStatus: TagChangeStatus | null = statusJson?.data
		? {
				changeUsed: Boolean(statusJson.data.changeUsed),
				verified: typeof statusJson.data.verified === 'boolean' ? statusJson.data.verified : null,
			}
		: null;
	const me = meRes?.ok ? await meRes.json().catch(() => null) : null;
	const history = historyRes?.ok ? await historyRes.json().catch(() => null) : null;

	const username: string | null = me?.data?.username ?? null;
	const tagHistory: { previousTag: string; changedAt: string }[] = history?.data ?? [];

	return { username, tagHistory, changeStatus };
}

export default async function IsceTagPage() {
	const cookieStore = await cookies();
	const accessToken = cookieStore.get('accessToken')?.value ?? '';

	const { username, tagHistory, changeStatus } = accessToken
		? await fetchTagData(accessToken)
		: { username: null, tagHistory: [], changeStatus: null };

	const currentTag = username ? `@${username}` : null;

	return <IsceTagSettings currentTag={currentTag} tagHistory={tagHistory} changeStatus={changeStatus} />;
}
