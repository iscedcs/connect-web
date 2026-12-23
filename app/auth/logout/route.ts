import { NextResponse } from 'next/server';

export async function GET(req: Request) {
	// Next.js prefetches visible <Link>s, and this handler ends the session, so a
	// prefetch must never reach it: it signed people out the moment a page with a
	// Log Out link loaded. Answer prefetches with nothing and clear nothing.
	const purpose = `${req.headers.get('purpose') ?? ''} ${req.headers.get('sec-purpose') ?? ''}`;
	if (req.headers.has('next-router-prefetch') || /prefetch/i.test(purpose)) {
		return new NextResponse(null, { status: 204 });
	}

	const here = new URL(req.url);
	const appBase =
		process.env.NEXT_PUBLIC_URL || `${here.protocol}//${here.host}`;

	const returnTo = new URL('/', appBase).toString();

	const authBase = process.env.NEXT_PUBLIC_AUTH_WEB_URL;

	const ssoLogout = new URL('/sso/logout', authBase);
	ssoLogout.searchParams.set('redirect', returnTo);

	const res = NextResponse.redirect(ssoLogout, { status: 302 });

	const cookieOpts = {
		httpOnly: true,
		secure: process.env.NODE_ENV === 'production',
		sameSite: 'lax' as const,
		path: '/',
		maxAge: 0,
	};

	res.cookies.set('accessToken', '', cookieOpts);
	res.cookies.set('refreshToken', '', cookieOpts);

	return res;
}
