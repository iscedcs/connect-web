# Spec: Integrate Leads, Appointments and Attendance (no sample data)

Status: **IMPLEMENTED — awaiting QA** (2026-11-26). The reviewer approved all recommendations: D1 stop sending, D2 assigned leads only, D3 own appointments only (and staff create only for themselves), D4 yes, D5 no location, D6 separately.
Touches: `connect-web` (4 pages, types, URLs) and `connect-nest` (leads, cp-appointments). No migration. No `isce-auth` change.
STRICT areas: none modified (CP guards and API proxy unchanged).

## 1. What is wrong today (read from code; not yet reproduced in a running app)

### Security — fix first
| # | Finding | Where |
|---|---|---|
| S1 | `POST /cp/appointments` and `PATCH /cp/appointments/:id` accept any `clientId` and `staffId` **without checking they belong to the workspace**. `GET /cp/appointments/:id` then returns the linked client and staff records, so a member of one business who knows another business's id could read its client's details, and create/booking notifications can reach that client. Ids are random UUIDs, so this is hard to exploit, but it breaks tenant isolation. | `cp-appointments.service.ts` `create`, `update`, `findById` |

### Pages
| # | Finding |
|---|---|
| F1 | **Leads** reads `res.data.leads`; the API returns `{ data, meta }`, so the list is always empty, and a failed request shows two made-up people. "Validate" actually **converts the lead into a client** (the status becomes `CONVERTED`, not `VALIDATED`), with no confirmation. Assigning is not possible. |
| F2 | **Appointments** (list and detail) read the wrong shape and show invented appointments, a hard-coded "July 2026" calendar, and fields that don't exist (remote/onsite, location, meeting link, duration). The API has six statuses; the page knows three, one of which (`SCHEDULED`) doesn't exist. No way to create one. |
| F3 | The cancel URL constant (`/appointments/{id}/cancel`) does not exist; the API is `DELETE /appointments/{id}`. |
| F4 | **Attendance** calls the admin list for everyone, so staff get a 403 and see **made-up colleagues**. It offers Clock In to owners/admins, whom the API refuses (staff only). "Override" **always fails**: the required `overrideReason` is never sent. |

### Backend behaviour you should know about
| # | Finding |
|---|---|
| B1 | Converting a lead emails them a client invitation whose **token is never saved**: the link can never work, and it points at the old mock page. Real people receive it. |
| B2 | A STAFF member can open any appointment and change any appointment's status, although editing one is limited to their own. |
| B3 | STAFF can convert or reject any lead in the workspace, including a colleague's. Converting uses one of the plan's client seats. |
| B4 | Lateness compares opening hours as **UTC**. In Lagos (UTC+1), someone up to an hour late is not marked late. |

## 2. Who sees what

| | Owner / Admin | Staff |
|---|---|---|
| Leads | all; assign, convert, reject, delete | all visible; actions per **D2** |
| Appointments | all; create, status, reschedule, cancel | own only; create for themselves, status, reschedule (per **D3**) |
| Attendance | team records, date filter, correct a record | clock in/out, own history and totals |

Client role: out of scope (no client can sign in yet); pages show "Not available yet".

## 3. Design (all three pages)
No sample data, no `alert()`/`confirm()` (toasts and the shared `Dialog`), skeleton / empty / error-with-retry states, "Load more" from `meta.hasNext`, types that mirror the API, usable at 390px and desktop.

### 3.1 Leads
- `GET /cp/leads?page&limit&status&search`. Filters: All, New, Contacted, Converted, Rejected. Source shown as Card tap / QR scan / Manual / Form.
- **Convert to client** (renamed from Validate): confirmation dialog saying it creates a client and counts against the plan; show the server's plan-limit message.
- Reject with optional reason; not offered on converted leads.
- Owner/admin: assign to a team member (`PATCH …/assign`, staff profile id from `GET /cp/staff?limit=100`) and delete with confirmation.
- Staff see "You", "Another team member" or "Unassigned" (they may not list the team).
- There is no "add lead" API. Empty state says leads arrive from card taps and the public page.

### 3.2 Appointments
- Owner/admin: `GET /cp/appointments`. Staff: `GET /cp/appointments/assigned`. The All/Assigned/Mine tabs go away.
- Grouped Upcoming / Past. The fake calendar is removed.
- Status badges for all six; only the transitions the API allows are offered (e.g. Pending → Confirm, Cancel, Reschedule).
- Reschedule: `PATCH /cp/appointments/{id}` (the server marks it Rescheduled; a staff clash returns 409 and is shown).
- Owner/admin delete: `DELETE /cp/appointments/{id}`.
- Detail page: same data and actions, real record only; "not found" state.
- New appointment dialog (**D4**): title, date and time, length (sets `endsAt`), team member, client (optional), reason, notes. Staff are fixed to themselves and pick from `GET /cp/clients/assigned`.
- "Open public booking page" stays.

### 3.3 Attendance
- Staff: today's state from `GET /cp/attendance/me`; Clock in / Clock out; history; totals from `summary` (days, hours, late, overtime).
- Owner/admin: `GET /cp/attendance` with date range and "late only"; no clock button.
- Badges: On shift, Completed, Late, Overtime, Auto-closed, Corrected.
- Correct a record: `PATCH …/{recordId}/override` with check-in, check-out and a **required reason**.

## 4. Backend changes (`connect-nest`)
1. **S1:** `create` and `update` verify `clientId` and `staffId` belong to the caller's workspace (404 otherwise); the notification lookup is scoped too.
2. `ListLeadsQueryDto` gains optional `search` (name, email, phone; max 100).
3. Per **D1–D3** below.
These change security behaviour and a side effect; repeat them in the PR description.

## 5. Decisions needed
- **D1 — Dead client invitation (B1).** Recommended: **stop sending it** until client onboarding is built. Alternative: keep sending.
- **D2 — Staff actions on leads (B3).** Recommended: staff convert/reject **only leads assigned to them**. Alternative: any lead (today).
- **D3 — Staff and other people's appointments (B2).** Recommended: staff view and change **only their own**, matching how editing already works.
- **D4 — Create appointments in the app?** Recommended: **yes**; otherwise they only arrive from the public booking page.
- **D5 — Location on clock-in.** The API accepts coordinates. Recommended: **do not collect** them.
- **D6 — Lateness time zone (B4).** Recommended: handle **separately**; it needs a time-zone setting per workspace. Alternative: assume Africa/Lagos now.

## 6. Acceptance criteria
1. No invented person, appointment or shift can appear, including when a request fails.
2. Using another workspace's `clientId` or `staffId` returns 404 and stores nothing (test written first, shown failing on today's code).
3. Each action in §3 persists after reload; refused actions show the server's message.
4. Staff see only what §2 allows; wrong-role calls return 403.
5. `tsc` clean in both repos; unit and API tests for the backend changes pass.

## 7. Results
- S1 reproduced by test on the old code (five cases stored another business's ids), then fixed.
- **S2 (found during implementation, introduced by the staff-invite work):** client invitations share the invite table, so a client could see one on their dashboard and accept it into a **staff profile and seat**. `MyInvitesService` now handles team roles only, and the Team screen hides client invitations. Reproduced by test first.
- Not verified: the screens in a browser.

**Check each deployed database** for links made before the S1 fix (expect 0):
```sql
SELECT a.id, a."workspaceId", a."clientId", a."staffId" FROM "CpAppointment" a
LEFT JOIN "CpClient" c ON c.id = a."clientId"
LEFT JOIN "CpStaffProfile" s ON s.id = a."staffId"
WHERE c."workspaceId" <> a."workspaceId" OR s."workspaceId" <> a."workspaceId";
```
and for staff profiles created from client invitations (expect 0):
```sql
SELECT m.id, m."workspaceId" FROM "CpWorkspaceMember" m
JOIN "CpStaffProfile" s ON s."memberId" = m.id WHERE m.role = 'CLIENT';
```

**Follow-ups:** client onboarding (the client-invite button on the Clients page still emails a link to a mock page), time-zone-aware lateness (D6), Clients and Invoices pages.

## 8. Out of scope
Client portal and client invitations, Invoices page, public booking page, calendar view, attendance export, chat.
