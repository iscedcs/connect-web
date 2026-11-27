# Spec: Lyncon Plus workspace dashboard and role-based navigation

Status: **IMPLEMENTED — awaiting QA** (2026-11-26). The reviewer asked for the spec and to proceed in the same message. Verified: role access by API tests against a local Postgres, the navigation matrix by a script, `tsc` in both repos. Not yet verified: the screens in a browser.
Touches: `connect-web` (dashboard, navigation, hero header, layout), `connect-nest` (one additive response field). No `isce-auth` change.
STRICT areas: none modified (`app/api/cp` proxy, CP guards unchanged).

## 1. Problem (verified in code)

| # | Finding | Where |
|---|---|---|
| F1 | The four dashboard numbers are **fake for every role**: the page reads `{ analytics: { profileViews, taps, leadsCaptured, activeDevices } }`, but `GET /cp/organizations/me/analytics` returns `{ totals: {...} }` and is **owner-only**. Fallbacks "37.7k", "67.3k", "7.4k", 10 are shown. | `[workspaceSlug]/dashboard/page.tsx`, `analytics.service.ts getOrgAnalytics` |
| F2 | Other invented content: location "California, United States", category "Coffee shop", NAICS "722511 Full-Service Restaurants", a stock "About" paragraph, a fake activity feed (`FALLBACK_ACTIVITIES`), a "Send money" button that only `alert()`s, social icons and a currency selector that do nothing. | dashboard, `WorkspaceHeroHeader`, `lib/cp-utils.ts` |
| F3 | The dashboard logs full audit-log records to the browser console. | dashboard |
| F4 | Sidebar, mobile bottom bar, More page, top bar and header tabs have **no role filtering**: staff see Team, Invoices, Cards, settings and "Organization Dashboard". | `components/cp/layout/*`, `more/page.tsx` |
| F5 | The layout assumes `WORKSPACE_ADMIN` when a membership has no role. | `[workspaceSlug]/layout.tsx` |
| F6 | Staff cannot call their own metrics: `GET /cp/analytics/staff/{staffId}` needs the staff **profile** id, and no endpoint tells a staff member theirs. | `my-workspaces`, layout |
| F7 | The top bar shows an unread dot with no notifications behind it, and Media / Messages buttons that do nothing. | `CpTopbar` |

## 2. Role matrix (taken from the controllers' `@CpRoles`; CREATOR also passes WORKSPACE_ADMIN routes)

| Section | CREATOR | ADMIN | STAFF | CLIENT | Why |
|---|---|---|---|---|---|
| Overview | ✓ | ✓ | ✓ | ✓ | |
| Team | ✓ | ✓ | – | – | `GET /cp/staff` admin/creator |
| Invoices | ✓ | ✓ | – | – | page calls list-all (admin). Staff have `/invoices/assigned`; page support is a follow-up |
| Appointments | ✓ | ✓ | ✓ | ✓ | list / assigned / me |
| Leads | ✓ | ✓ | ✓ | – | |
| Clients | ✓ | ✓ | – | – | page calls list-all (admin/creator) |
| Attendance | ✓ | ✓ | ✓ | – | |
| LYNCON Cards | ✓ | ✓ | – | – | `cp/staff/cards*` admin |
| Chat | ✓ | ✓ | ✓ | ✓ | |
| Settings, company profile, staff invites, jobs, talent, shop | ✓ | ✓ | – | – | writes are admin/creator |
| Organization Dashboard (`/cp/org`) | ✓ | – | – | – | creator-only APIs; business-only route |
| Unknown role (not resolved) | Overview only | | | | least privilege |

Navigation hiding is **user experience only**. The API remains the security boundary and is unchanged.

## 3. Design

### 3.1 One source of truth: `lib/cp-nav.ts`
`canAccess(section, role)` implements §2. Sidebar, bottom bar, More, top-bar menu, header tabs and the layout all use it. No page keeps its own copy.

### 3.2 Layout guard
`[workspaceSlug]/layout.tsx` shows "Not available for your role" (link back to Overview) when the URL's section is not allowed, so a typed URL cannot show a page that would fall back to sample data. Role fallback becomes `STAFF`, not admin. Stores `staffProfileId`.

### 3.3 Dashboard data (no invented values, ever)
- **Header:** name, logo, cover from company profile; location from its address. Nothing shown when absent. No category (there is no such field).
- **Owner / Admin numbers:** Team members (`GET /cp/staff?limit=1` → `meta.total`), Leads (`GET /cp/leads?limit=1`), Appointments (`GET /cp/appointments?limit=1`), Card taps (`GET /cp/staff/cards/analytics` → `totalTaps`).
- **Staff numbers:** `GET /cp/analytics/staff/{staffProfileId}` → Assigned clients, Appointments, Invoices created, Days clocked in. (Server caches 5 minutes.)
- **Client:** no numbers.
- Each number: skeleton while loading; real value including `0`; "—" with "Couldn't load" if that request fails (the others still show).
- **"Profile views" and "Active devices" are removed:** nothing in the backend measures them.
- **About:** description, address, phone, email; "Not added yet" per field; "Add details" link for owner/admin. NAICS row removed (no field).
- **Recent activity:** owner/admin → `GET /cp/audit-logs?limit=5` (this workspace); staff/client → `GET /cp/audit-logs/me?limit=5`. Empty and error states. "View all" only for the owner.
- Remove the console logging, "Send money", social icons and currency selector. Keep the copyright line.

### 3.4 Top bar
Remove the Media button and the fake unread dot; Messages links to chat. The bell stays until the notifications screen is built.

### 3.5 Backend (additive)
`GET /cp/my-workspaces` items gain `staffProfileId: string | null` (the caller's own, never anyone else's; `null` for deleted profiles and owner rows without one).

## 4. Separate small item: HTTP verbs
Leads `validate` / `reject` and invoices `send` / `mark-paid` / `cancel` switch `POST` → `PATCH` to match the API.
**Limit:** the Leads and Invoices pages do not read the API's `{ data, meta }` envelope and show sample data (see §6), so these buttons cannot be fully exercised until those pages are integrated.

## 5. Acceptance criteria
1. No number, address, category, activity or paragraph appears that did not come from the API.
2. Owner and admin see four real numbers; staff see their own four; a failing request shows "—", not a number.
3. Staff menus show only: Overview, Appointments, Leads, Attendance, Chat. Typing `/cp/<slug>/invoices` as staff shows "Not available for your role".
4. Admin sees everything except Organization Dashboard.
5. API tests prove each endpoint the dashboard calls is allowed for the roles that call it, and that staff cannot read another staff member's metrics.
6. `tsc` clean in both repos.

## 6. Out of scope (found while writing this; next candidates)
- **Invoices** reads `res.data.invoices` and shows built-in sample invoices. **Leads** reads `res.data.leads` and shows sample leads on failure. **Appointments** reads `res.data.appointments`. **Attendance** calls an admin-only list and shows sample records to staff. Each needs its own integration.
- Staff view of assigned invoices and assigned clients.
- Chat socket authentication, LYNCON Cards screen, notifications screen.
