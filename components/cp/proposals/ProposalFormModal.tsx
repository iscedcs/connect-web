'use client'

import { useEffect, useState } from 'react'
import { Plus, Sparkles, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import { Dialog } from '@/components/cp/shared/Dialog'
import { ContentAiModal } from '@/components/cp/ai/ContentAiModal'
import type {
  CpClient,
  CpLead,
  CpProposal,
  CpProposalItem,
  CpProposalSection,
} from '@/lib/types/cp'

interface ProposalFormModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  proposal?: CpProposal | null
  onSaved: () => void
}

export function ProposalFormModal({
  open,
  onOpenChange,
  proposal,
  onSaved,
}: ProposalFormModalProps) {
  const isEdit = Boolean(proposal)

  const [leads, setLeads] = useState<CpLead[]>([])
  const [clients, setClients] = useState<CpClient[]>([])

  const [title, setTitle] = useState('')
  const [leadId, setLeadId] = useState('')
  const [clientId, setClientId] = useState('')
  const [recipientName, setRecipientName] = useState('')
  const [recipientEmail, setRecipientEmail] = useState('')
  const [currency, setCurrency] = useState('NGN')
  const [validUntil, setValidUntil] = useState('')
  const [autoSendInvoice, setAutoSendInvoice] = useState(false)
  const [notes, setNotes] = useState('')
  const [sections, setSections] = useState<CpProposalSection[]>([])
  const [items, setItems] = useState<CpProposalItem[]>([
    { description: '', quantity: 1, unitPrice: 0 },
  ])
  const [taxAmount, setTaxAmount] = useState('0')
  const [discountAmount, setDiscountAmount] = useState('0')
  const [contentAiOpen, setContentAiOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!open) return
    Promise.all([
      cpApi.get<any>(URLS.leads.all).catch(() => ({ data: [] })),
      cpApi.get<any>(URLS.clients.all).catch(() => ({ data: [] })),
    ]).then(([leadsRes, clientsRes]) => {
      const lList: CpLead[] = Array.isArray(leadsRes.data)
        ? leadsRes.data
        : leadsRes.data?.data ?? leadsRes.data?.leads ?? []
      const cList: CpClient[] = Array.isArray(clientsRes.data)
        ? clientsRes.data
        : clientsRes.data?.data ?? clientsRes.data?.clients ?? []
      setLeads(lList)
      setClients(cList)
    })
  }, [open])

  useEffect(() => {
    if (!open) return
    if (proposal) {
      setTitle(proposal.title || '')
      setLeadId(proposal.leadId || '')
      setClientId(proposal.clientId || '')
      setRecipientName(proposal.recipientName || '')
      setRecipientEmail(proposal.recipientEmail || '')
      setCurrency(proposal.currency || 'NGN')
      setValidUntil(proposal.validUntil ? proposal.validUntil.slice(0, 10) : '')
      setAutoSendInvoice(Boolean(proposal.autoSendInvoice))
      setNotes(proposal.notes || '')
      setSections(
        Array.isArray(proposal.sections) ? proposal.sections : [],
      )
      setItems(
        proposal.items && proposal.items.length > 0
          ? proposal.items.map((it) => ({
              description: it.description,
              quantity: Number(it.quantity),
              unitPrice: Number(it.unitPrice),
            }))
          : [{ description: '', quantity: 1, unitPrice: 0 }],
      )
      setTaxAmount(String(proposal.taxAmount ?? 0))
      setDiscountAmount(String(proposal.discountAmount ?? 0))
    } else {
      setTitle('')
      setLeadId('')
      setClientId('')
      setRecipientName('')
      setRecipientEmail('')
      setCurrency('NGN')
      setValidUntil('')
      setAutoSendInvoice(false)
      setNotes('')
      setSections([
        {
          heading: 'Scope of Work',
          body: '',
        },
      ])
      setItems([{ description: '', quantity: 1, unitPrice: 0 }])
      setTaxAmount('0')
      setDiscountAmount('0')
    }
  }, [open, proposal])

  function handleSelectLead(id: string) {
    setLeadId(id)
    if (id) {
      setClientId('')
      const found = leads.find((l) => l.id === id)
      if (found) {
        setRecipientName(found.name)
        if (found.email) setRecipientEmail(found.email)
      }
    }
  }

  function handleSelectClient(id: string) {
    setClientId(id)
    if (id) {
      setLeadId('')
      const found = clients.find((c) => c.id === id)
      if (found) {
        setRecipientName(found.name)
        if (found.email) setRecipientEmail(found.email)
      }
    }
  }

  const subtotal = items.reduce(
    (sum, it) => sum + (Number(it.quantity) || 0) * (Number(it.unitPrice) || 0),
    0,
  )
  const tax = Number(taxAmount) || 0
  const discount = Number(discountAmount) || 0
  const grandTotal = Math.max(0, subtotal + tax - discount)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim() || !recipientName.trim()) return

    const validItems = items
      .filter((it) => it.description.trim())
      .map((it) => ({
        description: it.description.trim(),
        quantity: Number(it.quantity) || 1,
        unitPrice: Number(it.unitPrice) || 0,
      }))

    if (validItems.length === 0) {
      toast.error('Add at least one line item with a description')
      return
    }

    const validSections = sections
      .filter((s) => s.heading.trim() && s.body.trim())
      .map((s) => ({ heading: s.heading.trim(), body: s.body.trim() }))

    setSubmitting(true)
    try {
      const payload: Record<string, unknown> = {
        title: title.trim(),
        leadId: leadId || undefined,
        clientId: clientId || undefined,
        recipientName: recipientName.trim(),
        recipientEmail: recipientEmail.trim() || undefined,
        sections: validSections,
        items: validItems,
        taxAmount: tax,
        discountAmount: discount,
        currency,
        validUntil: validUntil ? `${validUntil}T23:59:59.000Z` : undefined,
        notes: notes.trim() || undefined,
        autoSendInvoice,
      }

      if (isEdit && proposal) {
        await cpApi.patch(
          URLS.proposals.update.replace('{proposalId}', proposal.id),
          payload,
        )
        toast.success('Proposal draft updated')
      } else {
        await cpApi.post(URLS.proposals.create, payload)
        toast.success('Proposal draft created')
      }
      onOpenChange(false)
      onSaved()
    } catch (err: any) {
      toast.error(err.message || 'Failed to save proposal')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEdit ? `Edit ${proposal?.proposalNumber}` : 'Create E-Sign Proposal'}
      description="Draft proposal sections and pricing; once signed, an invoice is created automatically"
      className="max-w-3xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Link to Lead or Client */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#262626)]">
          <div>
            <label className="block text-[11px] font-semibold text-[var(--cp-text-3,#888)] mb-1">
              Link Lead (optional)
            </label>
            <select
              value={leadId}
              onChange={(e) => handleSelectLead(e.target.value)}
              className="w-full px-2.5 py-2 text-xs rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-white"
            >
              <option value="">None</option>
              {leads.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name} {l.email ? `(${l.email})` : ''}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[var(--cp-text-3,#888)] mb-1">
              Link Client (optional)
            </label>
            <select
              value={clientId}
              onChange={(e) => handleSelectClient(e.target.value)}
              className="w-full px-2.5 py-2 text-xs rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-white"
            >
              <option value="">None</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} {c.email ? `(${c.email})` : ''}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[var(--cp-text-2,#AAA)] mb-1">
              Proposal Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Q1 Brand & Product Retainer"
              className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--cp-text-2,#AAA)] mb-1">
              Recipient Name *
            </label>
            <input
              type="text"
              required
              value={recipientName}
              onChange={(e) => setRecipientName(e.target.value)}
              placeholder="Jane Prospect"
              className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--cp-text-2,#AAA)] mb-1">
              Recipient Email (required before sending)
            </label>
            <input
              type="email"
              value={recipientEmail}
              onChange={(e) => setRecipientEmail(e.target.value)}
              placeholder="jane@acme.com"
              className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[var(--cp-text-2,#AAA)] mb-1">
              Currency
            </label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-white"
            >
              <option value="NGN">NGN</option>
              <option value="USD">USD</option>
              <option value="GBP">GBP</option>
              <option value="EUR">EUR</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--cp-text-2,#AAA)] mb-1">
              Valid Until (optional)
            </label>
            <input
              type="date"
              value={validUntil}
              onChange={(e) => setValidUntil(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-white"
            />
          </div>
        </div>

        {/* Sections */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold uppercase tracking-wider text-[var(--cp-text-3,#888)]">
              Document Sections
            </label>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setContentAiOpen(true)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#10B981] hover:underline"
              >
                <Sparkles size={13} />
                <span>Write with AI</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  setSections((prev) => [...prev, { heading: '', body: '' }])
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--cp-primary,#10B981)] hover:underline"
              >
                <Plus size={13} />
                <span>Add Section</span>
              </button>
            </div>
          </div>

          {sections.map((sec, idx) => (
            <div
              key={idx}
              className="p-3 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#262626)] space-y-2"
            >
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Section heading"
                  value={sec.heading}
                  onChange={(e) =>
                    setSections((prev) =>
                      prev.map((s, i) =>
                        i === idx ? { ...s, heading: e.target.value } : s,
                      ),
                    )
                  }
                  className="flex-1 px-2.5 py-1.5 text-xs rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-white"
                />
                <button
                  type="button"
                  onClick={() =>
                    setSections((prev) => prev.filter((_, i) => i !== idx))
                  }
                  className="p-1.5 text-[var(--cp-text-3,#666)] hover:text-red-400"
                >
                  <Trash2 size={14} />
                </button>
              </div>
              <textarea
                rows={2}
                placeholder="Section details..."
                value={sec.body}
                onChange={(e) =>
                  setSections((prev) =>
                    prev.map((s, i) =>
                      i === idx ? { ...s, body: e.target.value } : s,
                    ),
                  )
                }
                className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-white"
              />
            </div>
          ))}
        </div>

        {/* Line Items */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold uppercase tracking-wider text-[var(--cp-text-3,#888)]">
              Line Items *
            </label>
            <button
              type="button"
              onClick={() =>
                setItems((prev) => [
                  ...prev,
                  { description: '', quantity: 1, unitPrice: 0 },
                ])
              }
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--cp-primary,#10B981)] hover:underline"
            >
              <Plus size={13} />
              <span>Add Item</span>
            </button>
          </div>

          {items.map((item, idx) => (
            <div
              key={idx}
              className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-2.5 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#262626)]"
            >
              <input
                type="text"
                required
                placeholder="Item / deliverable description"
                value={item.description}
                onChange={(e) =>
                  setItems((prev) =>
                    prev.map((it, i) =>
                      i === idx ? { ...it, description: e.target.value } : it,
                    ),
                  )
                }
                className="sm:col-span-6 px-2.5 py-1.5 text-xs rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-white"
              />
              <input
                type="number"
                min={0.01}
                step="0.01"
                value={item.quantity}
                onChange={(e) =>
                  setItems((prev) =>
                    prev.map((it, i) =>
                      i === idx ? { ...it, quantity: e.target.value } : it,
                    ),
                  )
                }
                className="sm:col-span-2 px-2.5 py-1.5 text-xs rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-white"
                title="Qty"
              />
              <input
                type="number"
                min={0}
                step="0.01"
                value={item.unitPrice}
                onChange={(e) =>
                  setItems((prev) =>
                    prev.map((it, i) =>
                      i === idx ? { ...it, unitPrice: e.target.value } : it,
                    ),
                  )
                }
                className="sm:col-span-3 px-2.5 py-1.5 text-xs rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-white"
                title="Unit price"
              />
              <button
                type="button"
                disabled={items.length === 1}
                onClick={() =>
                  setItems((prev) => prev.filter((_, i) => i !== idx))
                }
                className="sm:col-span-1 p-1.5 text-[var(--cp-text-3,#666)] hover:text-red-400 disabled:opacity-30 justify-self-end"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>

        {/* Totals */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#262626)]">
          <div>
            <label className="block text-[11px] font-semibold text-[var(--cp-text-3,#888)] mb-1">
              Tax Amount
            </label>
            <input
              type="number"
              min={0}
              step="0.01"
              value={taxAmount}
              onChange={(e) => setTaxAmount(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-white"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[var(--cp-text-3,#888)] mb-1">
              Discount Amount
            </label>
            <input
              type="number"
              min={0}
              step="0.01"
              value={discountAmount}
              onChange={(e) => setDiscountAmount(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-white"
            />
          </div>
          <div className="flex flex-col justify-end text-right">
            <span className="text-[10px] text-[var(--cp-text-3,#777)]">
              Subtotal: {currency} {subtotal.toLocaleString()}
            </span>
            <span className="text-sm font-extrabold text-[var(--cp-primary,#10B981)]">
              Total: {currency} {grandTotal.toLocaleString()}
            </span>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[var(--cp-text-2,#AAA)] mb-1">
            Notes / Terms
          </label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Payment terms, delivery milestones..."
            className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-white"
          />
        </div>

        <label className="flex items-center gap-2 text-xs text-[var(--cp-text-2,#CCC)] cursor-pointer">
          <input
            type="checkbox"
            checked={autoSendInvoice}
            onChange={(e) => setAutoSendInvoice(e.target.checked)}
          />
          <span>Auto-send generated invoice to client upon signature</span>
        </label>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] text-[var(--cp-text-2,#AAA)]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-[var(--cp-primary,#10B981)] text-white hover:opacity-90 disabled:opacity-50"
          >
            {submitting
              ? 'Saving...'
              : isEdit
                ? 'Save Draft'
                : 'Create Draft'}
          </button>
        </div>
      </form>

      <ContentAiModal
        open={contentAiOpen}
        onOpenChange={setContentAiOpen}
        defaultContentType="PROPOSAL_COPY"
        onApply={(text) => {
          setSections((prev) => {
            const last = prev[prev.length - 1]
            if (last && !last.heading.trim() && !last.body.trim()) {
              return prev.map((s, idx) =>
                idx === prev.length - 1
                  ? { heading: title.trim() || 'Proposal Scope', body: text }
                  : s,
              )
            }
            return [
              ...prev,
              { heading: title.trim() || 'Proposal Scope', body: text },
            ]
          })
          toast.success('AI copy inserted into proposal sections')
        }}
      />
    </Dialog>
  )
}
