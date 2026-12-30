import { getBearerAndUserId } from '@/app/api/connect/_lib/auth';
import { BASE_URLS, URLS } from '@/lib/const';

/** The signed-in person's LYNCON data, handed to the browser as a file. */
export async function GET() {
	const { token, error } = await getBearerAndUserId();
	if (error) return error;

	const res = await fetch(`${BASE_URLS.CONNECT_API}${URLS.me.export}`, {
		headers: { Authorization: `Bearer ${token}` },
		cache: 'no-store',
	});
	const json = res.ok ? await res.json().catch(() => null) : null;
	if (!json?.data) {
		return Response.json(
			{ message: 'Export failed' },
			{ status: res.ok ? 502 : res.status },
		);
	}

	const day = new Date().toISOString().slice(0, 10);
	return new Response(JSON.stringify(json.data, null, 2), {
		headers: {
			'content-type': 'application/json; charset=utf-8',
			'content-disposition': `attachment; filename="lyncon-my-data-${day}.json"`,
			'cache-control': 'no-store',
		},
	});
}
