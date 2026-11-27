# Spec: Invoices — fix access control, then integrate the screens

Status: **APPROVED (all recommendations, 2026-11-27) and implemented** — see §9. Not yet checked in a browser.
Touches: `connect-nest/src/connect-plus/invoices` (**STRICT**), `connect-web` (3 pages, new binary routes — the CP proxy area is **STRICT**), navigation. No migration.
All changes to public behaviour, security or data handling are listed in §5 and must be repeated in the PR description.

## 1. Security — confirmed by running a temporary test against a local database

| # | Finding | Evidence |
|---|---|---|
| **S1** | **A `WORKSPACE_ADMIN` of any business can mark another business's invoice paid, or cancel it**, given its id. `markPaid` and `cancel` load the invoice by id only and check the role, never the workspace. | Outsider admin: mark-paid `200`, cancel `200`; the other business's rows became `PAID` and `CANCELLED`. |
| S1b | `GET /:id/download` has the same missing check, so another business's invoice PDF can be downloaded. | Same pattern; read from code, not run. |
| **S2** | **The owner cannot use invoices at all.** The service only recognises `WORKSPACE_ADMIN`. | Owner: create `403`, view `403`, send `403`, mark-paid `403` (list `200`). |

Correction: when the owner's "Insufficient role" error was fixed on 2026-11-02, invoices were described as unblocked. Only the route guard was fixed; these service checks still refuse the owner.

Invoice ids are random UUIDs, which limits S1 to someone who has seen one (a former member, a recipient). It is still a write to another business's money records, and this code predates the current work, so deployed environments have it.

**Check each deployed database** (expect no rows; invoice status changes by people with no link to that business):
```sql
SELECT l."createdAt", l."eventType", l."targetEntityId", l."actorId", l."workspaceId"
FROM "CpAuditLog" l
JOIN "CpWorkspace" w ON w.id = l."workspaceId"
JOIN "CpOrganization" o ON o.id = w."organizationId"
LEFT JOIN "CpWorkspaceMember" m ON m."workspaceId" = l."workspaceId" AND m."authUserId" = l."actorId"
WHERE l."targetEntity" = 'CpInvoice' AND l."eventType" IN ('INVOICE_PAID','INVOICE_CANCELLED')
  AND l."actorId" IS NOT NULL AND l."actorId" <> o."creatorAuthId" AND m.id IS NULL;
```

## 2. The screens today

| # | Finding |
|---|---|
| F1 | The list shows built-in sample invoices. Its "Create an Invoice" window **reports success and saves nothing**. Export, download and edit are `alert()` placeholders. The detail window is invented ("Jese Leos", "Flowbite LLC", "American Dollar"). |
| F2 | The create page sends a body the API doesn't accept (`clientName`, `lineItems`, totals), so it **always fails**. It calculates money with floating point. |
| F3 | The detail page shows an invented "Acme Corporation" invoice when loading fails. Download opens the API directly without sign-in, so it fails. |

## 3. Backend behaviour that limits what the screens can promise

| # | Finding |
|---|---|
| B1 | **"Send" sends nothing to the client.** It marks the invoice `SENT` and writes a PDF to the server. It notifies only clients with an account, and clients can't sign in yet. |
| B2 | No online payment: nothing creates a payment link. |
| B3 | Draft or cancelled invoices can be marked paid; cancelled ones can be cancelled again. |
| B4 | Negative quantities and prices, and a discount larger than the total, are accepted. |
| B5 | Editing line items keeps the old tax amount unless a new one is sent. |
| B6 | The "due days" saved in Settings is ignored (the service reads a different field name). |
| B7 | PDFs are written to the server's disk (lost on redeploy on ephemeral hosting) and the server file path is returned in API responses. |
| B8 | The only way to get a client is to convert a lead. |

## 4. Design

**Who:** owner/admin — all invoices, all actions, export. Staff (D3) — invoices of clients assigned to them: view, create, edit drafts, mark sent, download. Clients — out of scope.

**List:** real data (`GET /cp/invoices`, staff `/assigned`), status filter (All, Draft, Sent, Overdue, Paid, Cancelled), load more, loading/empty/error states, Export CSV (owner/admin). The fake create window is removed.

**Create / edit draft** (one form): client picker, line items (description, quantity, unit price), VAT (D5), discount, due date (default from Settings), currency (default from Settings, else NGN), notes. The on-screen total is computed in whole kobo, never floating point; the server's total is what is stored and shown afterwards. Values are sent as strings.

**Detail:** real record only. "From" from the company profile; "Pay to" from the bank details in Settings. Actions by status:
| Status | Owner/Admin | Staff |
|---|---|---|
| Draft | edit, mark sent, cancel | edit, mark sent |
| Sent / Overdue | mark paid (method, reference), cancel, download | download (assigned clients) |
| Paid / Cancelled | download (if it was sent) | download (assigned clients, if it was sent) |

**Downloads:** two dedicated routes in connect-web, `app/api/cp/invoices/export/route.ts` and `app/api/cp/invoices/[invoiceId]/download/route.ts`, that attach the session token and stream the file. Same rules as the CP proxy (fixed upstream, no client headers forwarded, no caching). The generic JSON proxy is not changed.

## 5. Changes to behaviour, security and data handling (STRICT)
1. Every invoice lookup is scoped to the caller's workspace; another business's invoice is `404`. (S1)
2. The owner is treated as an admin inside the service. (S2)
3. `mark-paid` only from Sent/Overdue; `cancel` only from Draft/Sent/Overdue; otherwise `409`. (B3)
4. Quantity > 0, unit price ≥ 0, tax ≥ 0, discount between 0 and subtotal + tax; otherwise `400`. (B4)
5. Editing items requires the tax to be recalculated by the form and sent with them. (B5)
6. Default due date reads `dueDays`. (B6)
7. PDF is generated when downloaded, not stored; `pdfUrl` is no longer returned. (B7, D4)
8. New binary routes in connect-web that handle the session token.
9. Staff may download the PDF of invoices whose client is currently assigned to them (added 2026-11-27). Narrower than viewing: having created the invoice is not enough. Staff and client downloads are written to the audit log.

## 6. Decisions needed
- **D1 — Ship the security fix first** (items 1–2 only, its own commit)? Recommended: **yes, now**.
- **D2 — "Send".** Recommended: label it **"Mark as sent"** and let the user download the PDF and share it. Emailing clients is a separate piece of work.
- **D3 — Staff and invoices.** Recommended: **show Invoices to staff** for their assigned clients (the API already allows it).
- **D4 — PDF on demand** instead of stored files. Recommended: **yes**.
- **D5 — VAT.** Recommended: **off by default**; when on, 7.5% prefilled and editable.
- **D6 — Adding a client without a lead** (B8). Recommended: **handle with the Clients screen next**; until then the picker explains where clients come from.

## 7. Acceptance criteria
1. Tests written first and shown failing: outsider admin gets `404` on view, mark-paid, cancel and download, and the rows don't change; the owner can create, view, mark sent, mark paid and download.
2. No invented invoice, name or amount can appear, including on errors.
3. An invoice created in the form shows the same total the server stored, with decimals (e.g. 3 × 0.10, 7.5% VAT).
4. Illegal status changes and negative values are refused with a message.
5. CSV and PDF download as files for the right roles only.
6. Existing invoice unit tests and `tsc` pass in both repos.

## 8. Out of scope
Online payment, emailing invoices, recurring invoices, client portal, the invoice analytics screen.

## 9. Progress (2026-11-27)
**Done**
- §5 items 1–2 (S1, S1b, S2), in `connect-nest` on their own so they can ship first. Test written first: on the old code another business's admin got `200` for mark-paid and for the PDF download; now `404`.
- §4 screens and the two file routes; staff navigation (D3); "Mark as sent" wording (D2); VAT off by default (D5). Totals use exact integers at the server's four decimal places and matched the server on every test case.
- The four invented summary cards were removed, not replaced: the statistics endpoint adds amounts in different currencies together.
- §5 items 3, 4, 6, 7 and 9, test-first (27 of 36 new tests failed on the old code). The security-only version is kept as a patch so it can still be committed on its own.

**Behaviour to know about**
- The PDF is built from the record as it is now, so it shows the current status (e.g. Paid, Cancelled) and current client and company names. Before, it was a copy frozen at "send".
- It is available only once the invoice has been marked sent; otherwise `404`.
- Leaving the due date empty when creating an invoice now applies "due days" from Settings (0 means none).
- Not changed: the payment webhook still marks an invoice paid whatever its status, including cancelled, because money has been received.
- Old PDF files and `pdfUrl` values are left in place; no migration.

**Not verified:** the screens in a browser.
