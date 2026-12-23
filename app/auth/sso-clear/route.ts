import { NextResponse } from "next/server";

/**
 * One stop of the ISCE sign-out chain (isce-infra docs/specs/isce-single-sign-on-immediate-logout.md).
 * auth.isce.app sends the browser here after a sign-out in another ISCE app; this app
 * clears its own cookies and sends the browser straight back to the chain.
 * It only ever goes back to the auth site's /sso/chain, never to an address in the request.
 */
export async function GET(req: Request) {
  // A link prefetch must never sign anyone out (see /auth/logout).
  const purpose = `${req.headers.get("purpose") ?? ""} ${req.headers.get("sec-purpose") ?? ""}`;
  if (req.headers.has("next-router-prefetch") || /prefetch/i.test(purpose)) {
    return new NextResponse(null, { status: 204 });
  }

  const here = new URL(req.url);
  const appBase = process.env.NEXT_PUBLIC_URL || `${here.protocol}//${here.host}`;

  let target = new URL("/", appBase).toString();
  const authBase = process.env.NEXT_PUBLIC_AUTH_WEB_URL;
  const next = here.searchParams.get("next");
  if (authBase && next) {
    try {
      // Exactly the auth site's chain page: same origin, same path, nothing else.
      const chain = new URL("/sso/chain", authBase);
      const asked = new URL(next);
      if (asked.origin === chain.origin && asked.pathname === chain.pathname) {
        target = chain.toString();
      }
    } catch {
      // Not a URL: go home.
    }
  }

  const res = NextResponse.redirect(target, { status: 302 });

  const cookieOpts = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: 0,
  };
  res.cookies.set("accessToken", "", cookieOpts);
  res.cookies.set("refreshToken", "", cookieOpts);
  return res;
}
