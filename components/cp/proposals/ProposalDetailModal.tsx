'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Copy, Edit2, ExternalLink, Send, Trash2, XCircle } from 'lucide-react'
import { toast } from 'sonner'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import { useCpRole } from '@/hooks/cp/useCpRole'
import { useCpWorkspaceStore } from '@/stores/cp-workspace.store'
import { Dialog } from '@/components/cp/shared/Dialog'
import { CpStatusBadge } from '@/components/cp/shared/CpStatusBadge'
import type { CpProposal } from '@/lib/types/cp'

interface ProposalDetailModalProps {
  proposal: CpProposal | null
  onOpenChange: (open: boolean) => void
  onEdit: (proposal: CpProposal) => void
  onChanged: () => void
}

export function ProposalDetailModal({
  proposal,
  onOpenChange,
  onEdit,
  onChanged,
}: ProposalDetailModalProps) {
  const { workspaceSlug } = useCpWorkspaceStore()
  const { isClient, canManageStaff } = useCpRole()
  const [busy, setBusy] = useState(false)
  const [signingUrl, setSigningUrl] = useState<string | null>(null)

  if (!proposal) return null

  async function handleSend() {
    if (!proposal) return
    setBusy(true)
    try {
      const res = await cpApi.patch<{
        proposal: CpProposal
        shareToken: string
        signingUrl: string
      }>(URLS.proposals.send.replace('{proposalId}', proposal.id))
      setSigningUrl(res.data?.signingUrl || null)
      toast.success('Proposal sent for signature!')
      onChanged()
    } catch (err: any) {
      toast.error(err.message || 'Failed to send proposal')
    } finally {
      setBusy(false)
    }
  }

  async function handleCancel() {
    if (!proposal || !confirm(`Cancel proposal "${proposal.title}"?`)) return
    setBusy(true)
    try {
      await cpApi.patch(
        URLS.proposals.cancel.replace('{proposalId}', proposal.id),
      )
      toast.success('Proposal cancelled')
      onOpenChange(false)
      onChanged()
    } catch (err: any) {
      toast.error(err.message || 'Failed to cancel proposal')
    } finally {
      setBusy(false)
    }
  }

  async function handleDelete() {
    if (!proposal || !confirm(`Delete proposal "${proposal.title}"?`)) return
    setBusy(true)
    try {
      await cpApi.delete(
        URLS.proposals.delete.replace('{proposalId}', proposal.id),
      )
      toast.success('Proposal deleted')
      onOpenChange(false)
      onChanged()
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete proposal')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog
      open={Boolean(proposal)}
      onOpenChange={(open) => {
        if (!open) setSigningUrl(null)
        onOpenChange(open)
      }}
      title={proposal.title}
      description={`${proposal.proposalNumber} · Recipient: ${proposal.recipientName}${
        proposal.recipientEmail ? ` (${proposal.recipientEmail})` : ''
      }`}
      className="max-w-2xl"
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CpStatusBadge status={proposal.status} />
          <span className="text-base font-extrabold text-[var(--cp-primary,#10B981)]">
            {proposal.currency}{' '}
            {Number(proposal.totalAmount).toLocaleString()}
          </span>
        </div>

        {signingUrl && (
          <div className="p-3.5 rounded-xl bg-[var(--cp-primary,#10B981)]/10 border border-[var(--cp-primary,#10B981)]/30 space-y-2">
            <p className="text-xs font-bold text-[var(--cp-primary,#10B981)]">
              One-Time Signing Link (copy now — stored as a hash on the server)
            </p>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={signingUrl}
                className="flex-1 px-2.5 py-1.5 text-[11px] font-mono rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-white"
              />
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(signingUrl)
                  toast.success('Signing link copied')
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[var(--cp-primary,#10B981)] text-white"
              >
                <Copy size={13} />
                <span>Copy</span>
              </button>
            </div>
          </div>
        )}

        {proposal.convertedInvoice && (
          <div className="p-3.5 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#262626)] flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold text-white">
                Generated Invoice: {proposal.convertedInvoice.invoiceNumber}
              </p>
              <p className="text-[11px] text-[var(--cp-text-3,#777)]">
                Status: {proposal.convertedInvoice.status} ·{' '}
                {proposal.convertedInvoice.currency}{' '}
                {Number(proposal.convertedInvoice.totalAmount).toLocaleString()}
              </p>
            </div>
            <Link
              href={`/cp/${workspaceSlug}/invoices/${proposal.convertedInvoice.id}`}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[var(--cp-primary,#10B981)]/15 text-[var(--cp-primary,#10B981)]"
            >
              <span>View Invoice</span>
              <ExternalLink size={12} />
            </Link>
          </div>
        )}

        {proposal.signedAt && (
          <div className="p-3.5 rounded-xl bg-[var(--cp-primary,#10B981)]/10 border border-[var(--cp-primary,#10B981)]/25 text-xs text-white">
            Signed by <strong>{proposal.signerName}</strong> (
            {proposal.signerEmail}) on{' '}
            {new Date(proposal.signedAt).toLocaleString()} ({proposal.signatureType})
          </div>
        )}

        {proposal.declinedAt && (
          <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/25 text-xs text-red-200">
            Declined on {new Date(proposal.declinedAt).toLocaleString()}
            {proposal.declineReason && ` — "${proposal.declineReason}"`}
          </div>
        )}

        {Array.isArray(proposal.sections) && proposal.sections.length > 0 && (
          <div className="space-y-3">
            {proposal.sections.map((sec, idx) => (
              <div
                key={idx}
                className="p-3.5 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#262626)] space-y-1"
              >
                <h4 className="text-xs font-bold text-white">{sec.heading}</h4>
                <p className="text-xs text-[var(--cp-text-2,#AAA)] whitespace-pre-wrap">
                  {sec.body}
                </p>
              </div>
            ))}
          </div>
        )}

        <div className="rounded-xl border border-[var(--cp-border,#222)] overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--cp-surface-2,#1A1A1A)] text-[10px] uppercase text-[var(--cp-text-3,#777)]">
              <tr>
                <th className="px-3 py-2">Item</th>
                <th className="px-3 py-2 text-right">Qty</th>
                <th className="px-3 py-2 text-right">Unit Price</th>
                <th className="px-3 py-2 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--cp-border,#222)] text-[var(--cp-text-2,#AAA)]">
              {(proposal.items || []).map((it, idx) => (
                <tr key={it.id || idx}>
                  <td className="px-3 py-2 text-white">{it.description}</td>
                  <td className="px-3 py-2 text-right">{it.quantity}</td>
                  <td className="px-3 py-2 text-right">
                    {Number(it.unitPrice).toLocaleString()}
                  </td>
                  <td className="px-3 py-2 text-right font-semibold text-white">
                    {Number(
                      it.total ?? Number(it.quantity) * Number(it.unitPrice),
                    ).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="p-3 bg-[var(--cp-surface-2,#1A1A1A)] text-right text-xs space-y-1">
            <div className="text-[var(--cp-text-3,#888)]">
              Subtotal: {proposal.currency}{' '}
              {Number(proposal.subtotal).toLocaleString()}
            </div>
            {Number(proposal.taxAmount) > 0 && (
              <div className="text-[var(--cp-text-3,#888)]">
                Tax: {proposal.currency}{' '}
                {Number(proposal.taxAmount).toLocaleString()}
              </div>
            )}
            {Number(proposal.discountAmount) > 0 && (
              <div className="text-[var(--cp-text-3,#888)]">
                Discount: -{proposal.currency}{' '}
                {Number(proposal.discountAmount).toLocaleString()}
              </div>
            )}
            <div className="font-bold text-white">
              Total: {proposal.currency}{' '}
              {Number(proposal.totalAmount).toLocaleString()}
            </div>
          </div>
        </div>

        {!isClient && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--cp-border,#222)]">
            <div className="flex items-center gap-2">
              {canManageStaff &&
                proposal.status !== 'SIGNED' &&
                proposal.status !== 'CANCELLED' && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleCancel}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-amber-500/10 text-amber-300 hover:bg-amber-500/20"
                  >
                    <XCircle size={13} />
                    <span>Cancel</span>
                  </button>
                )}
              {canManageStaff && proposal.status !== 'SIGNED' && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleDelete}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20"
                >
                  <Trash2 size={13} />
                  <span>Delete</span>
                </button>
              )}
            </div>

            {proposal.status === 'DRAFT' && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onOpenChange(false)
                    onEdit(proposal)
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-white"
                >
                  <Edit2 size={13} />
                  <span>Edit Draft</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleSend}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[var(--cp-primary,#10B981)] text-white hover:opacity-90 disabled:opacity-50"
                >
                  <Send size={13} />
                  <span>{busy ? 'Sending...' : 'Send for Signature'}</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </Dialog>
  )
}
