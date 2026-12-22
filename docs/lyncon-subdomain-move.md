# Moving LYNCON from isce.app to lyncon.isce.app

LYNCON moves to `lyncon.isce.app`. A new ISCE ecosystem landing page takes
over `isce.app`. Every NFC card and QR code ever printed points at
`isce.app`, so `isce.app` has to forward card links to LYNCON for good.

## Card link formats

| Format | Where it comes from | Handled by |
| --- | --- | --- |
| `isce.app/?id=<id>&type=<type>` | Current cards (admin assign scanner in isce-auth-mobile) | `app/page.tsx` (records the tap) |
| `isce.app/card?id=<id>&type=<type>&iud=…` | Old platform (React app, 2022–23) | `app/(root)/card/route.ts` |
| `isce.app/card/connect?id=<id>&type=<type>` | Old platform contact page | `app/(root)/card/connect/route.ts` (records the tap) |
| `isce.app/onboarding?id=<id>&type=<type>` | Old sign-up-from-card link | `app/(root)/onboarding/route.ts` |
| `isce.app/customer/<id>?scan=1` | QR share of a device profile | `app/(root)/customer/[id]` |
| `isce.app/p/<slug>?scan=1` | QR share of a profile slug | `app/(root)/p/[slug]` |
| `isce.app/connect/<id>` | Reported by the team. No route served it before this change; it hit the signed-in hub. | `proxy.ts` → `/card/connect` (new) |
| `isce.app/<id>?type=<type>` | Accepted by the in-app QR scanner (`lib/device-extract.ts`). No route served it before. | `proxy.ts` → `/card/connect` (new) |
| `isce.app/public/cards/<cardCode>` | Connect Plus cards | `app/(connect-plus)/public/cards/[cardCode]` |

Device IDs are UUIDs today. The old platform used 32 hex characters.
`lib/legacy-card-links.ts` accepts both.

Not handled: the old platform's event chips, `isce.app/events/d/chip/i/<chipId>`.
They belong to Events (Gada), not LYNCON. Today they show a 404.

## Settings for the move

Production is the Vercel project `connect-web`, deployed from the `release`
branch. Merge this into `main`, then promote `main` to `release` as usual.

On the Vercel project `connect-web` (Production):

- Domains: add `lyncon.isce.app`. Keep `isce.app` and `www.isce.app` on
  this project until the new landing page is ready.
- `NEXT_PUBLIC_URL=https://lyncon.isce.app`, then redeploy, because
  `NEXT_PUBLIC_*` values are fixed at build time. This builds share links,
  QR codes, saved contacts (vCard) and the sign-in return address, and it
  switches on the isce.app forwarding below.
- `LYNCON_LEGACY_HOSTS` (optional): the hosts that forward to
  `NEXT_PUBLIC_URL`. Default `isce.app,www.isce.app`.

On the ISCE sign-in web app (auth.isce.app, repo isce-auth-mobile), which only
returns people to exact origins it knows:

- Add `https://lyncon.isce.app` to `NEXT_PUBLIC_ALLOWED_APP_ORIGINS`, then redeploy.
- If `SSO_CLIENT_IDS` has an entry for `https://isce.app`, add the same one
  for `https://lyncon.isce.app` (for example `https://lyncon.isce.app=connect-web`).
- Later, in code: `lib/products.ts` still sends LYNCON to
  `https://isce.app/dashboard`, and `components/sign-in-new/products.ts`
  needs `lyncon.isce.app` so the sign-in page shows the LYNCON logo.

DNS for isce.app:

- Add a record for `lyncon` that Vercel shows when you add the domain
  (usually CNAME `lyncon` → `cname.vercel-dns.com`).

Notes:

- People signed in on isce.app sign in once more on lyncon.isce.app,
  because cookies belong to one host. Push notifications are tied to the
  address too, so people turn them on again.

## Rules for isce.app after the move

`isceAppRedirectTarget()` in `lib/legacy-card-links.ts` holds them. While
this app still answers on isce.app, `proxy.ts` applies them. When the new
landing app takes isce.app, copy that function into its middleware.

1. `/?id=…`, `/card?id=…` and `/onboarding?id=…` → `lyncon.isce.app/card/connect`
   with the whole query, so the tap is recorded.
2. `/` with no `id` → stays: the ISCE landing page.
3. `/terms` and `/privacy` → stay on isce.app for ISCE. LYNCON keeps its own
   at `lyncon.isce.app/terms` and `/privacy`.
4. `/api/*` → stays (not forwarded).
5. Everything else → same path and query on `lyncon.isce.app`, with a 308.

Until the new landing page is live, `isce.app/`, `/terms` and `/privacy`
keep showing LYNCON's pages from this app.
