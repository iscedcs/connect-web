import { BASE_URLS, URLS } from '@/lib/const';
import { visitorCountry } from '@/lib/visitor-country';

/**
 * Public proxy for recording card interactions (no auth required).
 * Forwards the body to connect-nest's record endpoint.
 */
export async function POST(req: Request) {
	const base = BASE_URLS.CONNECT_API;
	if (!base) {
		return Response.json({ error: 'API not configured' }, { status: 500 });
	}

	const payload = await req.json().catch(() => ({}));

	const upstream = `${base}${URLS.card.record}`;

	const res = await fetch(upstream, {
		method: 'POST',
		headers: {
			'Content-Type': 'application/json',
			Accept: 'application/json',
		},
		// The country comes from this server, never from what the browser sent.
		body: JSON.stringify({ ...payload, country: visitorCountry(req.headers) }),
	});

	const body = await res.text();
	return new Response(body, {
		status: res.status,
		headers: {
			'content-type':
				res.headers.get('content-type') ?? 'application/json',
		},
	});
}
