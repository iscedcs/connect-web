# connect-web — LYNCON web (Connect + Connect Plus)

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind 4 + Radix/shadcn · Zustand · Axios · react-hook-form + zod. Package manager **pnpm**. Dev: `pnpm dev` → http://localhost:3154. Brand is **LYNCON** (rebranded from "Connect"/"ISCE" in UI copy; some code/identifiers still say isce).

Sibling repos: `../connect-nest` (API — source of truth for contracts), `../isce-auth-mobile` (sign-in/up UI + SSO), `../isce-auth` (identity service).

## Working agreement (applies to every task)
1. **Read the nearest `CLAUDE.md`** before editing any file in a folder. Module files override this one.
2. **Spec first.** Each feature/screen gets a spec in `docs/specs/<feature>.md` (screen, states, endpoints with verb+path+shape, role visibility, acceptance criteria) that the user reviews *before* implementation.
3. **Never commit or push.** Finish by giving the user a proposed commit message and stop. End with the attribution lines the harness specifies.
4. **STRICT modules** (marked at the top of their `CLAUDE.md`): state any change to public interfaces, security behaviour or data handling — and why — in the plan/PR description.
5. Match surrounding code; don't reformat files you aren't changing (the repo mixes tabs/spaces — follow the file you're in).

## Commands
`pnpm dev` · `pnpm build` · `pnpm lint` · `pnpm tsc --noEmit` (no test runner configured yet — verify by typecheck + build + exercising the screen against a running `connect-nest`).

## Architecture
- Route groups: `app/(root)/**` Connect (personal), `app/(connect-plus)/**` Connect Plus. **Never import across `components/cp/` ↔ other product components.** They share only auth cookies, `components/ui`, and design tokens.
- API access: browser → Next route handlers (`app/api/**`) → `connect-nest`. Access/refresh tokens are **HttpOnly cookies** (`accessToken`, `refreshToken`); client JS cannot read them. CSRF double-submit (`csrf_token` cookie + `x-csrf-token` header) is enforced in `proxy.ts` — keep it for every state-changing request.
- Endpoint paths are centralised in `lib/const.tsx` (`URLS`). **Add/modify endpoints there only; no string literals in pages.** Verify verb/path against the controller in `../connect-nest` before use (they have drifted before — e.g. state transitions are PATCH on the backend).
- `proxy.ts` + `routes.ts`: `protectedRoutes` includes `/cp`. Anything that must be reachable unauthenticated (public business page, invite acceptance, NFC tap) needs an explicit allow rule.
- Auth/session client helpers: `lib/client-session.ts`, `lib/verify-jwt.ts`, `lib/auth-urls.ts`. Don't hand-roll token handling in components.
- Data conventions: server components/actions for initial data where possible; client pages use `cpApi` (CP) or `lib/services/*` (Connect). Every screen implements **loading (skeleton), empty, and error** states. No `alert()` for user feedback — use the toast system. No hard-coded sample data as a fallback for failed requests (it hides real errors).
- Env: `NEXT_PUBLIC_*` only for non-secret values.

## Done = 
typecheck clean, `pnpm build` clean, golden path + wrong-role + empty/error state exercised in the browser, responsive at 390px and ≥1024px, no console errors.

## Docs map
`connect-plus-docs/latest/connect_plus_frontend_prd_v2.md` (PRD v2 — note §14 verbs/paths are partly stale vs backend) · `connect-plus-docs/latest/DESIGN.md` · `connect-plus-docs/CPLUS_REMAINING_WORK.md` · `docs/superpowers/plans/2026-07-21-connect-plus-frontend-v2.md` · `connect-plus-docs/CP_TEST_URLS.md`.
