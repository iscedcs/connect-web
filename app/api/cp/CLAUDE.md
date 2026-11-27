# STRICT — CP API proxy (`app/api/cp/[...path]/route.ts`)

**STRICT**: do not change public interfaces, security behaviour or data handling without stating the change and the reason in the plan / PR description.

Server-side pass-through from the browser to `connect-nest` `/api/cp/**`. It reads the HttpOnly `accessToken` cookie and sets `Authorization: Bearer …` — this is the only place the browser's session is converted to a bearer token for CP.

- Forward only what's needed: `Authorization` (from cookie), `x-workspace-id`, `Content-Type`. Never forward arbitrary client headers or cookies upstream, never echo the token to the client.
- Path is built from `params.path` onto a **fixed** upstream base (`CONNECT_API_URL`) — never accept a full URL or host from the client; reject `..`/encoded traversal segments.
- Current limitations (design in a spec before changing): JSON-only request/response (CSV/PDF downloads for `invoices/export`, `invoices/:id/download`, `audit-logs/export` and multipart uploads will not work through it); upstream non-JSON bodies collapse to `{}`; no `x-csrf-token` verification of its own (relies on `proxy.ts`).
- Files (invoice PDF, invoice CSV) do **not** use this proxy: they have their own routes (`app/api/cp/invoices/**/route.ts`) sharing `lib/cp-file-proxy.ts`, which follows the same rules and refuses redirects. Add new file endpoints the same way.
- 401 must propagate as 401 so `cpApi` can refresh + replay. Don't convert upstream errors to 200.
- Do not add caching (`cache: 'no-store'` stays).
