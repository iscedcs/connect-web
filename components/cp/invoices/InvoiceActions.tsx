'use client'

import { useState } from 'react'
import Link from 'next/link'
import { toast } from 'sonner'
import { Download } from 'lucide-react'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import { isCpManager } from '@/lib/cp-nav'
import { downloadCpFile } from '@/lib/cp-download'
import { useCpWorkspaceStore } from '@/stores/cp-workspace.store'
import { CpConfirmDialog } from '@/components/cp/shared/CpConfirmDialog'
import type { CpInvoice } from '@/lib/types/cp'

type Pending = 'send' | 'paid' | 'cancel' | null

const PAID_VIA = ['Bank transfer', 'Cash', 'Card', 'Other']

/** The actions the API allows for this invoice's status and the viewer's role. */
export function InvoiceActions({
  invoice,
  onChanged,
}: {
  invoice: CpInvoice
  onChanged: () => void
}) {
  const { role, workspaceSlug, staffProfileId } = useCpWorkspaceStore()
  const manager = isCpManager(role)
  // Staff may download only for clients currently assigned to them.
  const canDownload =
    manager ||
    (role === 'STAFF' && !!staffProfileId && invoice.client.assignedStaffId === staffProfileId)
  const [pending, setPending] = useState<Pending>(null)
  const [paidVia, setPaidVia] = useState(PAID_VIA[0])
  const [reference, setReference] = useState('')
  const [busy, setBusy] = useState(false)

  const url = (template: string) => template.replace('{invoiceId}', invoice.id)
  const awaiting = invoice.status === 'SENT' || invoice.status === 'OVERDUE'
  const draft = invoice.status === 'DRAFT'

  async function confirmPending() {
    if (!pending) return
    setBusy(true)
    try {
      if (pending === 'send') {
        await cpApi.patch(url(URLS.invoices.send))
        toast.success('Marked as sent')
      } else if (pending === 'paid') {
        await cpApi.patch(url(URLS.invoices.paid), {
          paidVia,
          ...(reference.trim() && { externalRef: reference.trim() }),
        })
        toast.success('Marked as paid')
      } else {
        await cpApi.patch(url(URLS.invoices.cancel))
        toast.success('Invoice cancelled')
      }
      setPending(null)
      onChanged()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Action failed')
    } finally {
      setBusy(false)
    }
  }

  async function download() {
    try {
      await downloadCpFile(url(URLS.invoices.download), `${invoice.invoiceNumber}.pdf`)
    } catch {
      toast.error('Could not download the PDF')
    }
  }

  const primary = 'px-4 py-2 rounded-xl bg-white text-black text-xs font-bold hover:bg-neutral-200'
  const secondary =
    'px-4 py-2 rounded-xl border border-neutral-700 text-white text-xs font-semibold hover:bg-neutral-800'

  return (
    <div className="flex flex-wrap items-center gap-2">
      {draft && (
        <>
          <Link href={`/cp/${workspaceSlug}/invoices/${invoice.id}/edit`} className={secondary}>
            Edit
          </Link>
          <button onClick={() => setPending('send')} className={primary}>
            Mark as sent
          </button>
        </>
      )}
      {manager && awaiting && (
        <button onClick={() => setPending('paid')} className={primary}>
          Mark paid
        </button>
      )}
      {/* A PDF exists once the invoice has been marked sent. */}
      {canDownload && invoice.sentAt && (
        <button onClick={download} className={`${secondary} inline-flex items-center gap-2`}>
          <Download size={14} />
          Download PDF
        </button>
      )}
      {manager && (draft || awaiting) && (
        <button
          onClick={() => setPending('cancel')}
          className="px-4 py-2 rounded-xl text-red-400 text-xs font-semibold hover:bg-red-500/10"
        >
          Cancel invoice
        </button>
      )}

      <CpConfirmDialog
        open={!!pending}
        busy={busy}
        danger={pending === 'cancel'}
        title={
          pending === 'send' ? 'Mark as sent' : pending === 'paid' ? 'Mark paid' : 'Cancel invoice'
        }
        confirmLabel={
          pending === 'send' ? 'Mark as sent' : pending === 'paid' ? 'Mark paid' : 'Cancel invoice'
        }
        onConfirm={confirmPending}
        onClose={() => setPending(null)}
      >
        {pending === 'send' && (
          <p>
            Nothing is emailed to the client. This locks the invoice from editing; download the
            PDF and share it with them yourself.
          </p>
        )}
        {pending === 'paid' && (
          <>
            <label className="block space-y-1">
              <span className="font-semibold">Paid by</span>
              <select
                value={paidVia}
                onChange={(e) => setPaidVia(e.target.value)}
                className="w-full p-2.5 rounded-lg bg-[#1A1A1A] border border-[#333333] text-white outline-none"
              >
                {PAID_VIA.map((method) => (
                  <option key={method}>{method}</option>
                ))}
              </select>
            </label>
            <label className="block space-y-1">
              <span className="font-semibold">Reference (optional)</span>
              <input
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                className="w-full p-2.5 rounded-lg bg-[#1A1A1A] border border-[#333333] text-white outline-none"
              />
            </label>
          </>
        )}
        {pending === 'cancel' && <p>Cancel {invoice.invoiceNumber}? This can&apos;t be undone.</p>}
      </CpConfirmDialog>
    </div>
  )
}
