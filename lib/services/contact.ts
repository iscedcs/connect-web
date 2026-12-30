import { http } from '@/lib/services/http';
import { URLS } from '@/lib/const';

const BASE =
	process.env.CONNECT_API_URL || process.env.NEXT_PUBLIC_CONNECT_API_URL;

/** Save someone by hand to the owner's card. */
export async function addReceivedContact({
	profileId,
	accessToken,
	contact,
}: {
	profileId: string;
	accessToken: string;
	contact: Record<string, string>;
}) {
	const res = await http.post(`${BASE}/api/profiles/${profileId}/contact`, contact, {
		headers: { Authorization: `Bearer ${accessToken}` },
	});
	return res.data;
}

export async function fetchReceivedContacts({
	profileId,
	accessToken,
	page = 1,
	limit = 10,
}: {
	profileId: string;
	accessToken: string;
	page?: number;
	limit?: number;
}) {
	try {
		const res = await http.get(
			`${BASE}${URLS.profile_contact.recieved.replace(
				'{profileId}',
				profileId,
			)}`,
			{
				params: { page, limit },
				headers: {
					Authorization: `Bearer ${accessToken}`,
				},
			},
		);

		return res.data?.data;
	} catch (err: any) {
		throw err;
	}
}

export async function searchReceivedContacts({
	profileId,
	accessToken,
	query,
	page = 1,
	limit = 10,
}: {
	profileId: string;
	accessToken: string;
	query: string;
	page?: number;
	limit?: number;
}) {
	const res = await http.get(
		`${BASE}${URLS.profile_contact.search_recieved.replace(
			'{profileId}',
			profileId,
		)}`,
		{
			params: { q: query, page, limit },
			headers: { Authorization: `Bearer ${accessToken}` },
		},
	);

	return res.data.data;
}

export async function fetchRecentReceivedContacts({
	profileId,
	accessToken,
}: {
	profileId: string;
	accessToken: string;
}) {
	const res = await http.get(
		`${BASE}${URLS.profile_contact.recent_recieved.replace(
			'{profileId}',
			profileId,
		)}`,
		{
			headers: { Authorization: `Bearer ${accessToken}` },
		},
	);

	return res.data.data.contacts;
}

/**  📊
 * STATS
 *  */
export async function fetchReceivedContactStats({
	profileId,
	accessToken,
}: {
	profileId: string;
	accessToken: string;
}) {
	const res = await http.get(
		`${BASE}${URLS.profile_contact.stats_recieved.replace(
			'{profileId}',
			profileId,
		)}`,
		{
			headers: { Authorization: `Bearer ${accessToken}` },
		},
	);

	return res.data.data.stats;
}

/** The API answers 200 with `success: false` for some failures. */
export async function deleteReceivedContact({
	profileId,
	accessToken,
	id,
}: {
	profileId: string;
	accessToken: string;
	id: string;
}): Promise<void> {
	const url = URLS.profile_contact.delete_recieved
		.replace('{profileId}', profileId)
		.replace('{id}', id);
	const res = await http.patch(`${BASE}${url}`, null, {
		headers: { Authorization: `Bearer ${accessToken}` },
	});
	if (res.data?.success === false) throw new Error(res.data.message);
}

/** Every received contact, for a file. Paid plans only (403 otherwise). */
export async function exportReceivedContacts({
	profileId,
	accessToken,
}: {
	profileId: string;
	accessToken: string;
}): Promise<
	{
		firstName?: string | null;
		lastName?: string | null;
		email?: string | null;
		phone?: string | null;
		note?: string | null;
		createdAt: string;
	}[]
> {
	const url = URLS.profile_contact.export_recieved.replace(
		'{profileId}',
		profileId,
	);
	const res = await http.get(`${BASE}${url}`, {
		headers: { Authorization: `Bearer ${accessToken}` },
	});
	if (!res.data?.data?.contacts) throw new Error(res.data?.message);
	return res.data.data.contacts;
}
