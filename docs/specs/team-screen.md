# Spec: Team screen — real `staffs` integration (no mock data)

Status: **IMPLEMENTED — awaiting review/QA** (2026-11-02). Decisions taken (from reviewer's reply):
- D1 → A: server-side `search` + `status` on `GET /cp/staff` (reviewer left blank; recommended option used).
- D2 → A: invite body is exactly `{ email, name?, jobTitle?, department? }`; invites are STAFF-only, promote afterwards.
- D3 → yes: server blocks self role/status change, changing the owner, and removing the last active admin.
- D4 → yes: detail dialog edits name, jobTitle, department, **phone, bio**.
- B1 → keep `phone`/`bio`: columns added via migration `20261102090000_cp_staff_profile_phone_bio`.
- B2 → fixed (inviter display name from the auth payload, invite + resend).
- B3 → yes: CREATOR may call `POST /cp/staff/invite`.
- Chat: message button opens `/cp/[slug]/chat` after `POST conversations/direct` (does not preselect the conversation yet).
Route: `/cp/[workspaceSlug]/team` · File: `app/(connect-plus)/cp/[workspaceSlug]/team/page.tsx`
PRD refs: v2 §7.2, §7.3, §7.8, §11.2

## 1. Goal
Replace the hard-coded employees / fake "join request" / fake workspace link with data from the `staffs` endpoints. Remove every `defaultEmployees` fallback, `alert()`, and fake control.

## 2. Verified backend contract (`connect-nest/src/connect-plus/staff`, `invites`)
All routes need `x-workspace-id` (added by `cpApi`). `{staffId}` is **`CpStaffProfile.id`** (not member id).

| Purpose | Verb + path (`URLS.staffs.*`) | Roles | Notes |
|---|---|---|---|
| List staff | `GET /api/cp/staff?page&limit` (`staff`) | WORKSPACE_ADMIN, CREATOR | `limit` max 100, default 20. **Response `{ data: StaffProfile[], meta: { total, page, limit, hasNext } }`** — the current page reads `res.data.staff`, which never exists, so it always shows mock data. Removed staff are excluded; suspended are included. |
| Staff detail | `GET /api/cp/staff/{staffId}` (`one_staff`) | ADMIN, STAFF(own only), CREATOR | |
| Invite | `POST /api/cp/staff/invite` (`invite`) | **WORKSPACE_ADMIN only** | Body `{ email, name?, jobTitle?, department? }`. **No `role`** — invites are always STAFF (hard-coded). Subject to plan staff limit (403 with message). 409 if a PENDING invite exists for the email. |
| Pending invites | `GET /api/cp/staff/invites` (`all`) | ADMIN, CREATOR | Returns **all** invites for the workspace (any status), newest first; plain array. |
| Resend / revoke | `POST /api/cp/invites/{id}/resend`, `DELETE /api/cp/invites/{id}` (`invites.*`) | see invites controller | |
| Change role | `PATCH /api/cp/staff/{staffId}/role` (`update_role`) body `{ role: "WORKSPACE_ADMIN" \| "STAFF" }` | ADMIN, CREATOR | CREATOR can't be assigned. |
| Suspend / remove / reactivate | `PATCH /api/cp/staff/{staffId}/status` (`update_staff_status`) body `{ status: "ACTIVE" \| "SUSPENDED" \| "REMOVED" }` | ADMIN, CREATOR | REMOVED soft-deletes (member + profile). Notifies the staff member. |
| Edit profile | `PATCH /api/cp/staff/{staffId}` (`update_staff`) body `{ name?, jobTitle?, department? }` | ADMIN, CREATOR | |
| Message | `POST /api/cp/conversations/direct` (`chat.direct_chat`) | | Needs body shape confirmed from `chat` DTO before wiring (§7). |

**Staff item shape** (Prisma `CpStaffProfile` + `member`): `id, workspaceId, memberId, authUserId, name, email|null, photo|null, jobTitle|null, department|null, staffNumber|null, createdAt, member: { id, role, status: ACTIVE|SUSPENDED|REMOVED, joinedAt|null, … }`.
Role and status live under `member`, not top-level. The existing `CpStaffMember` type in `lib/types/cp.ts` (top-level `role/status/avatar`, status `INACTIVE`) is wrong → replace with a type mirroring the above (and map `photo`→avatar in the UI only).

## 3. Backend defects found (must be decided before/with this work)
B1. `UpdateStaffProfileDto` accepts `phone` and `bio`, and the service writes `bio`, but `CpStaffProfile` has **no `bio` or `phone` column** → Prisma error on any request that sends `bio`. Fix: drop both from the DTO/service **or** add columns + migration. (Recommend drop; this screen doesn't edit them.)
B2. Invite always creates role STAFF and `inviterName` passed to isce-auth is `ctx.authUserId` (a UUID, shown in the email). Fix: resolve the inviter's display name.
B3. `POST /staff/invite` excludes CREATOR (WORKSPACE_ADMIN only). A workspace creator who isn't also an admin member gets 403 on "Add team member". Confirm intent in `CpRolesGuard` before changing.
B4. List has no `search` / `status` filter. See Decision D1.
These are STRICT-adjacent (role/security/data handling): any change to B1–B3 must be stated in the backend PR description.

## 4. Screen behaviour

### 4.1 Layout (keep Figma layout: hero header, controls bar, employees list + right card)
Keep `WorkspaceHeroHeader`, search, status filter, role chip per row, message button, "Add team member".

### 4.2 Data
- Load `GET staff?page=1&limit=20`; "Load more" button while `meta.hasNext`. Reload after any mutation.
- States: skeleton rows (loading), `CpEmptyState` ("No team members yet" + Add button), error state with Retry (shows API message). **No fallback data.**
- 403 on list (role STAFF) → "Team management is available to admins" state; no retry.

### 4.3 Rows
Avatar (`photo` or initial), name, `jobTitle ?? department ?? email`, status badge (`CpStatusBadge`: Active green / Suspended amber), role control, message button, overflow menu (Suspend/Reactivate, Remove).
- Role control: dropdown **Admin / Member** (→ `WORKSPACE_ADMIN` / `STAFF`) calling `PATCH …/role`; optimistic update with rollback + toast on failure. If `member.role === CREATOR` show static "Owner" chip (no dropdown). Hidden/disabled for viewers who can't change roles; disabled on your own row (self-demotion guard — see D3).
- Suspend/Remove open a confirm `Dialog` (Remove is destructive and states it can't be undone from the UI). Call `PATCH …/status`.
- Row click opens a detail `Dialog`/context panel (name, email, title, department, joined date, edit name/title/department → `PATCH …/staff/{id}`). Panel is optional for v1 — see D4.

### 4.4 Filters / search / export
- Status filter: **All / Active / Suspended** (replaces "Inactive"; there is no INACTIVE state).
- Search + status: server-side if D1=A, else client-side over loaded pages with a visible note.
- Export CSV: client-side CSV of the currently loaded/filtered rows (name, email, title, department, role, status, joined). No endpoint exists; no download through the proxy needed.

### 4.5 Invite
- Dialog fields: email (required), name, job title, department. **Remove the role selector** (backend ignores it). To make an admin: invite, then change role after acceptance (helper text says so) — unless D2=B.
- Submit → `POST staff/invite`. Success toast, close, refresh pending list. Map errors: 409 → "An invite is already pending for this email", 403 limit → show server message + link to `/cp/org/subscription`.
- Right-hand card becomes **"Pending invitations"**: from `GET staff/invites`, show `status === "PENDING"` and not expired (email, sent date, expiry) with Resend and Revoke (`invites.*`). Replace the fake workspace link, Private/Public selector, "Search or enter email" duplicate input, "Save Changes" and the fake "Paul Bamidele wishes to join / Permit" box — **none has a backend** (no join-request or share-link endpoint). Re-add when a spec'd endpoint exists.

### 4.6 Message button
Call `chat.direct_chat` for that staff member's `authUserId`, then route to `/cp/[slug]/chat` with the conversation selected. Depends on §7 confirmation; if the DTO needs a member id/auth id we don't expose, ship v1 without it (button hidden) rather than a fake alert.

### 4.7 Cleanups in scope
Remove all `alert()` (use the toast system); remove the unrelated social-icon / currency footer if it's not in the shared layout (confirm — it's Figma carry-over, harmless but not team-specific); no `any` on staff data.

## 5. Decisions needed from you
- **D1 search/status:** (A) add `search` & `status` query params to `GET /cp/staff` in connect-nest (small, recommended) or (B) client-side only over loaded pages.
- **D2 admin invites:** (A) keep STAFF-only invites + promote after acceptance (recommended, no backend change) or (B) add optional `role` to the invite DTO/service (changes security-relevant behaviour; STRICT note needed).
- **D3 self-protection:** block changing/removing your own role/status and the last remaining admin? (Backend currently doesn't; recommend enforcing server-side.)
- **D4 detail panel in v1?** (recommend: yes, minimal edit panel) or defer.
- **B1–B3:** approve the fixes above (B1 drop `phone`/`bio` recommended).

## 6. Acceptance criteria
1. With an empty workspace the screen shows the empty state, not sample people.
2. Staff created in the backend appear with correct name/title/role/status; pagination "Load more" works past 20.
3. Role change, suspend, reactivate, remove persist across reload and write audit entries (verify via `GET /cp/audit-logs`).
4. Invite creates a PENDING invite visible in the right card; resend/revoke work; duplicate and plan-limit errors show the server message.
5. As STAFF (non-admin) user: no crashes; restricted state shown. As CREATOR/ADMIN: controls match §2 roles.
6. No `alert()`, no mock arrays, no `any` for staff data; `pnpm tsc --noEmit` and `pnpm build` clean; verified at 390px and ≥1024px.

## 7. Open verification items (before implementation)
- Read `chat` `direct` DTO and `invites` controller roles/response shapes (resend/revoke).
- Confirm toast system in connect-web (which library) and reuse.
- Check `CpRolesGuard` for any CREATOR bypass (B3).

## 8. Files to touch (after approval)
connect-web: `team/page.tsx` (split list/invite into `components/cp/team/*`), `lib/types/cp.ts` (staff + invite types), `lib/const.tsx` (only if new keys needed).
connect-nest (only if B/D approved): `staff/dto/update-staff-profile.dto.ts`, `staff/staff.service.ts`, `invites/invites.service.ts` (+ DTO if D2=B), specs + e2e (`test/staff.e2e-spec.ts`).
