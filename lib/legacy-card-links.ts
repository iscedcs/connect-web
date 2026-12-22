/**
 * Card links and the isce.app -> lyncon.isce.app move.
 *
 * Every NFC card and QR code ever printed points at isce.app, so these
 * rules have to keep working for as long as cards exist. Formats seen:
 *
 *   isce.app/?id=<id>&type=<type>              current cards (admin assign scanner)
 *   isce.app/card?id=<id>&type=<type>&iud=...  old platform (React app, 2022-23)
 *   isce.app/card/connect?id=<id>&type=<type>  old platform contact page
 *   isce.app/onboarding?id=<id>&type=<type>    old sign-up-from-card link
 *   isce.app/customer/<id>?scan=1              QR share of a device profile
 *   isce.app/p/<slug>?scan=1                   QR share of a profile slug
 *   isce.app/connect/<id>                      reported by the team; no route served it before
 *   isce.app/<id>?type=<type>                  accepted by the QR scanner; no route served it before
 *   isce.app/public/cards/<cardCode>           Connect Plus cards
 *
 * Pure functions only, so the same rules can be copied into whatever app
 * ends up serving the new ISCE landing page on isce.app.
 */

/** Device IDs are UUIDs today; the old platform used 24-64 hex characters. */
const DEVICE_ID_RE =
	/^(?:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|[0-9a-f]{24,64})$/i;

/** Child pages of the signed-in /connect hub that must never be read as a card ID. */
const CONNECT_HUB_CHILDREN = new Set(['artisan', 'links']);

export function looksLikeCardId(value: string): boolean {
	return DEVICE_ID_RE.test(value);
}

/**
 * For path-style card links (`/connect/<id>` and `/<id>`), returns the card
 * ID, or null when the path is not a card link.
 */
export function cardIdFromPath(pathname: string): string | null {
	const parts = pathname.split('/').filter(Boolean);

	if (parts.length === 1 && looksLikeCardId(parts[0])) {
		return parts[0];
	}

	if (
		parts.length === 2 &&
		parts[0] === 'connect' &&
		!CONNECT_HUB_CHILDREN.has(parts[1]) &&
		looksLikeCardId(parts[1])
	) {
		return parts[1];
	}

	return null;
}

/**
 * Builds the /card/connect URL for a path-style card link, keeping the
 * rest of the query (type, scan, iud). /card/connect records the tap and
 * then opens the card.
 */
export function cardConnectUrl(url: URL, cardId: string, origin?: string): URL {
	const target = new URL('/card/connect', origin ?? url.origin);
	url.searchParams.forEach((value, key) => {
		if (key !== 'id') target.searchParams.append(key, value);
	});
	target.searchParams.set('id', cardId);
	return target;
}

/** Paths that stay on isce.app for the ISCE landing page and are never forwarded. */
const STAYS_ON_ISCE_APP = new Set(['/terms', '/privacy']);

/**
 * Where a request to the old host (isce.app) should go once LYNCON lives
 * on its own subdomain. Returns null when the request should stay on
 * isce.app (the landing page itself, /terms, /privacy, /api).
 *
 * - `/?id=...` (and old `/card?id=`, `/onboarding?id=`) go to
 *   /card/connect on LYNCON with the whole query, so taps are recorded.
 * - Every other LYNCON path goes to the same path and query on LYNCON.
 */
export function isceAppRedirectTarget(
	url: URL,
	lynconOrigin: string,
): URL | null {
	const { pathname, search } = url;
	const id = url.searchParams.get('id');

	if (pathname.startsWith('/api/') || pathname === '/api') return null;
	if (STAYS_ON_ISCE_APP.has(pathname)) return null;

	const cardEntry =
		pathname === '/' || pathname === '/card' || pathname === '/onboarding';
	if (cardEntry && id) {
		return new URL(`/card/connect${search}`, lynconOrigin);
	}

	// The bare landing page stays on isce.app.
	if (pathname === '/') return null;

	return new URL(`${pathname}${search}`, lynconOrigin);
}

/** Reads a comma-separated host list, ignoring case, ports and blanks. */
export function parseHostList(value: string | undefined): string[] {
	return (value ?? '')
		.split(',')
		.map((h) => h.trim().toLowerCase().replace(/:\d+$/, ''))
		.filter(Boolean);
}
