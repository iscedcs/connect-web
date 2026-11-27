# Connect Plus pages (`app/(connect-plus)`)

URL map (route groups don't add segments):
- Authenticated: `/cp/org*` (creator-level: workspaces, subscription, audit-logs), `/cp/[workspaceSlug]/*` (dashboard, team, invoices, appointments, chat, leads, clients, attendance, jobs, talent, invites, cards, shop, settings, more).
- Unauthenticated: `/public/[workspaceSlug]` (+ `/book`), `/public/cards/[cardCode]`, `/cp/public/invite` (staff-invite landing; allowed by `proxy.ts` via the `/cp/public/` prefix). The old mock `/cp/invites/accept` remains only for admin/client invite emails and is business-only in `proxy.ts`. Individuals (non-business accounts) may use `/cp/<slug>/**` after accepting an invite; `/cp/org`, `/cp/onboarding` and `/cp/invites` stay business-only.

## Rules
- Workspace context comes only from `useCpWorkspaceStore` (set by `[workspaceSlug]/layout.tsx`). `cpApi` injects `x-workspace-id`. Never add a workspace id to a path.
- Paged lists use `hooks/cp/usePagedList` + `CpListState`; read `{ data, meta }`. **Never** fall back to sample rows when a request fails.
- Which role sees which section (menus, tab bars, layout guard) is decided only in `lib/cp-nav.ts`. Add a new section there; never filter by role inside a menu component.
- Role-conditional UI uses `useCpRole()`; it is cosmetic. The backend enforces — handle 403 gracefully.
- All requests use `cpApi` + `URLS` from `lib/const.tsx`. Match the backend verb exactly (leads/invoices/clients transitions are **PATCH**, company-profile is **PUT**).
- A page that is a stub/placeholder (cards, shop, parts of chat) must say so in its spec and show a clear "not available" state — never ship fake data as if real.
- Reuse `components/cp/shared/*` (Dialog, CpPageHeader, CpStatCard, CpStatusBadge, CpEmptyState, CpSkeletonCard). New shared pieces (CpDataTable, CpContextPanel, CpDialog sheet/modal) go there, not inline in pages.
- Dark theme only; use CSS variables `--cp-*`. Mobile (<1024px) uses `CpBottomNav` + bottom-sheet dialogs; desktop uses `CpSidebar` + modals/context panels.
- Pages stay thin: extract forms/tables >150 lines into `components/cp/<area>/`.
