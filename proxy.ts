// proxy.ts
import { NextRequest, NextResponse } from "next/server";
import { protectedRoutes } from "./routes";
import { buildAuthLoginUrl } from "./lib/auth-urls";
import { verifyToken } from "./lib/verify-jwt";
import { setCsrfCookie, validateCsrf } from "./lib/csrf";
import { authLogger } from "./lib/auth-logger";
import {
  cardConnectUrl,
  cardIdFromPath,
  isceAppRedirectTarget,
  parseHostList,
} from "./lib/legacy-card-links";

/**
 * Hosts that used to serve LYNCON (isce.app). Once NEXT_PUBLIC_URL points
 * somewhere else (https://lyncon.isce.app), requests on these hosts are
 * forwarded there. Override with LYNCON_LEGACY_HOSTS.
 */
const LEGACY_HOSTS = parseHostList(
  process.env.LYNCON_LEGACY_HOSTS || "isce.app,www.isce.app",
);

function legacyHostRedirect(req: NextRequest): NextResponse | null {
  const canonical = process.env.NEXT_PUBLIC_URL;
  if (!canonical) return null;

  let canonicalUrl: URL;
  try {
    canonicalUrl = new URL(canonical);
  } catch {
    return null;
  }

  const host = (
    req.headers.get("x-forwarded-host") ||
    req.headers.get("host") ||
    req.nextUrl.host
  )
    .split(",")[0]
    .trim()
    .toLowerCase()
    .replace(/:\d+$/, "");

  if (host === canonicalUrl.hostname.toLowerCase()) return null;
  if (!LEGACY_HOSTS.includes(host)) return null;

  const target = isceAppRedirectTarget(req.nextUrl, canonicalUrl.origin);
  if (!target) return null;

  authLogger.log("PROXY", `Legacy host ${host}${req.nextUrl.pathname} -> ${target.host}`);
  // 308 keeps the method and tells browsers and search engines it moved for good.
  return NextResponse.redirect(target, 308);
}

function isProtectedPath(pathname: string) {
  return protectedRoutes.some((route) =>
    route === "/"
      ? pathname === "/"
      : pathname === route || pathname.startsWith(route + "/"),
  );
}

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // -- isce.app -> lyncon.isce.app: printed cards point at isce.app forever --
  const legacyRedirect = legacyHostRedirect(req);
  if (legacyRedirect) return legacyRedirect;

  // -- Path-style card links: /connect/<id> and /<id> open the card --
  const pathCardId = cardIdFromPath(pathname);
  if (pathCardId) {
    return NextResponse.redirect(cardConnectUrl(req.nextUrl, pathCardId));
  }

  // -- CSRF validation for state-changing API requests --
  const csrfError = validateCsrf(req);
  if (csrfError) return csrfError;

  // Allow static/assets/callback/etc.
  if (
    pathname.startsWith("/_next/") ||
    pathname.startsWith("/favicon") ||
    pathname.startsWith("/robots.txt") ||
    pathname.startsWith("/sitemap.xml") ||
    pathname.startsWith("/auth/callback") ||
    pathname.startsWith("/auth/logout") ||
    pathname.startsWith("/auth/session-ended") ||
    pathname.startsWith("/auth/sso-clear") ||
    pathname.startsWith("/auth/login") ||
    pathname.startsWith("/api/auth") ||
    pathname.startsWith("/cp/public/") || // Connect Plus public pages — no auth required
    pathname.startsWith("/cp/proposals/") // Public proposal signing links — no auth required
  ) {
    const response = NextResponse.next();
    setCsrfCookie(response, req.cookies.get("csrf_token")?.value);
    return response;
  }

  // Prevent logged-in users from accessing the /r folder (referral invites)
  if (pathname === "/r" || pathname.startsWith("/r/")) {
    const token = req.cookies.get("accessToken")?.value;
    const refreshToken = req.cookies.get("refreshToken")?.value;

    if (token) {
      const { valid, payload } = await verifyToken(token);
      if (valid && payload) {
        authLogger.log(
          "PROXY",
          `Logged-in user ${(payload as any)?.id || "unknown"} accessing ${pathname} — redirecting to dashboard`,
        );
        const response = NextResponse.redirect(
          new URL("/dashboard", req.nextUrl),
        );
        setCsrfCookie(response, req.cookies.get("csrf_token")?.value);
        return response;
      }
    }

    if (refreshToken) {
      try {
        const authApiBase =
          process.env.AUTH_API_URL || process.env.NEXT_PUBLIC_AUTH_API_URL;
        const refreshRes = await fetch(`${authApiBase}/auth/refresh`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refreshToken }),
        });

        if (refreshRes.ok) {
          authLogger.log(
            "PROXY",
            `Token refresh successful on ${pathname} — redirecting to dashboard`,
          );
          const data = await refreshRes.json();
          const isProduction = process.env.NODE_ENV === "production";

          let accessMaxAge = 60 * 60;
          try {
            const payload = JSON.parse(atob(data.accessToken.split(".")[1]));
            if (payload?.exp) {
              const nowSec = Math.floor(Date.now() / 1000);
              accessMaxAge = Math.max(payload.exp - nowSec, 0);
            }
          } catch {}

          const response = NextResponse.redirect(
            new URL("/dashboard", req.nextUrl),
          );
          response.cookies.set("accessToken", data.accessToken, {
            httpOnly: true,
            secure: isProduction,
            sameSite: "lax",
            path: "/",
            maxAge: accessMaxAge,
          });
          response.cookies.set("refreshToken", data.refreshToken, {
            httpOnly: true,
            secure: isProduction,
            sameSite: "lax",
            path: "/",
            maxAge: 60 * 60 * 24 * 7,
          });
          setCsrfCookie(response, req.cookies.get("csrf_token")?.value);
          return response;
        }
      } catch (error) {
        authLogger.error(
          "PROXY",
          `Token refresh error on ${pathname}: ${error instanceof Error ? error.message : "unknown"}`,
        );
      }
    }

    const response = NextResponse.next();
    setCsrfCookie(response, req.cookies.get("csrf_token")?.value);
    return response;
  }

  // Only guard protected paths
  if (!isProtectedPath(pathname)) {
    const response = NextResponse.next();
    setCsrfCookie(response, req.cookies.get("csrf_token")?.value);
    return response;
  }
  if (pathname.startsWith("/api")) {
    const response = NextResponse.next();
    setCsrfCookie(response, req.cookies.get("csrf_token")?.value);
    return response;
  }

  // Build a clean redirect URL (strip any stale "token" param so it
  // never leaks into the auth redirect chain)
  function getCleanRedirectUrl() {
    const publicOrigin = process.env.NEXT_PUBLIC_URL || req.nextUrl.origin;
    const url = new URL(req.nextUrl.toString());
    url.searchParams.delete("token");
    url.searchParams.delete("code");
    return publicOrigin + url.pathname + (url.search || "");
  }

  const token = req.cookies.get("accessToken")?.value;
  const refreshToken = req.cookies.get("refreshToken")?.value;

  authLogger.log("PROXY", `Auth check for ${pathname}`, {
    hasAccessToken: !!token,
    hasRefreshToken: !!refreshToken,
  });

  if (!token && !refreshToken) {
    authLogger.warn("PROXY", `No tokens — redirecting to auth login`);
    return NextResponse.redirect(buildAuthLoginUrl(getCleanRedirectUrl()));
  }

  if (token) {
    const { valid, payload } = await verifyToken(token);
    if (valid && payload) {
      const userType = (payload as any)?.userType;
      authLogger.log(
        "PROXY",
        `Access token valid for user ${(payload as any)?.id || "unknown"} (type: ${userType || "INDIVIDUAL"})`,
      );

      // Route protection by account type:
      // Business users are restricted to Connect Plus (/cp/*)
      if (userType === "BUSINESS_USER" && !pathname.startsWith("/cp")) {
        authLogger.log(
          "PROXY",
          `Business user accessing ${pathname} -> redirecting to /cp/org`,
        );
        const response = NextResponse.redirect(new URL("/cp/org", req.nextUrl));
        setCsrfCookie(response, req.cookies.get("csrf_token")?.value);
        return response;
      }

      // Non-business users cannot access protected Connect Plus routes
      if (
        userType !== "BUSINESS_USER" &&
        pathname.startsWith("/cp") &&
        !pathname.startsWith("/cp/public") &&
        !pathname.startsWith("/cp/proposals/")
      ) {
        authLogger.log(
          "PROXY",
          `Non-business user accessing ${pathname} -> redirecting to /dashboard`,
        );
        const response = NextResponse.redirect(
          new URL("/dashboard", req.nextUrl),
        );
        setCsrfCookie(response, req.cookies.get("csrf_token")?.value);
        return response;
      }

      const response = NextResponse.next();
      setCsrfCookie(response, req.cookies.get("csrf_token")?.value);
      return response;
    }
    authLogger.warn("PROXY", `Access token invalid/expired`);
  }

  // True when isce-auth itself refused the refresh token (the session ended,
  // e.g. signed out from another ISCE app), as opposed to being unreachable.
  let sessionEnded = false;

  // Access token missing or invalid — try refreshing
  if (refreshToken) {
    authLogger.log("PROXY", `Attempting token refresh`);
    try {
      const authApiBase =
        process.env.AUTH_API_URL || process.env.NEXT_PUBLIC_AUTH_API_URL;
      const refreshRes = await fetch(`${authApiBase}/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken }),
      });

      if (refreshRes.ok) {
        authLogger.log("PROXY", `Token refresh successful`);
        const data = await refreshRes.json();
        const isProduction = process.env.NODE_ENV === "production";

        let accessMaxAge = 60 * 60;
        try {
          const payload = JSON.parse(atob(data.accessToken.split(".")[1]));
          if (payload?.exp) {
            const nowSec = Math.floor(Date.now() / 1000);
            accessMaxAge = Math.max(payload.exp - nowSec, 0);
          }
        } catch {}

        const response = NextResponse.next();
        response.cookies.set("accessToken", data.accessToken, {
          httpOnly: true,
          secure: isProduction,
          sameSite: "lax",
          path: "/",
          maxAge: accessMaxAge,
        });
        response.cookies.set("refreshToken", data.refreshToken, {
          httpOnly: true,
          secure: isProduction,
          sameSite: "lax",
          path: "/",
          maxAge: 60 * 60 * 24 * 7,
        });
        setCsrfCookie(response, req.cookies.get("csrf_token")?.value);
        return response;
      } else {
        authLogger.error("PROXY", `Token refresh failed`, {
          status: refreshRes.status,
        });
        sessionEnded = refreshRes.status >= 400 && refreshRes.status < 500;
      }
    } catch (error) {
      authLogger.error(
        "PROXY",
        `Token refresh error: ${error instanceof Error ? error.message : "unknown"}`,
      );
    }
  }

  // Single sign-on: tell the person their ISCE session ended instead of
  // dropping them on a sign-in page with no explanation. Off unless
  // SESSION_ENDED_PAGE=on (docs/specs/isce-single-sign-on.md, screen E).
  if (sessionEnded && process.env.SESSION_ENDED_PAGE === "on") {
    authLogger.warn("PROXY", `Session ended — showing the session-ended page`);
    const ended = new URL("/auth/session-ended", process.env.NEXT_PUBLIC_URL || req.nextUrl.origin);
    ended.searchParams.set("redirect", getCleanRedirectUrl());
    const response = NextResponse.redirect(ended);
    response.cookies.set("accessToken", "", { path: "/", maxAge: 0 });
    response.cookies.set("refreshToken", "", { path: "/", maxAge: 0 });
    return response;
  }

  authLogger.warn("PROXY", `All auth attempts failed — redirecting to login`);
  return NextResponse.redirect(buildAuthLoginUrl(getCleanRedirectUrl()));
}

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:css|js|png|jpg|jpeg|svg|ico|webp|woff2?|ttf)).*)",
  ],
};
