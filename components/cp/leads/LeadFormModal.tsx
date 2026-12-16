'use client'

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import { Dialog } from '@/components/cp/shared/Dialog'
import { TagChip } from '@/components/cp/tags/TagChip'
import type { CpLead, CpPipeline, CpTag } from '@/lib/types/cp'

interface LeadFormModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  lead?: CpLead | null
  pipelines: CpPipeline[]
  defaultPipelineId?: string | null
  tags: CpTag[]
  onSaved: () => void
}

const LEAD_SOURCES = [
  { value: 'MANUAL', label: 'Manual Entry' },
  { value: 'CARD_TAP', label: 'NFC Card Tap' },
  { value: 'FORM_SUBMIT', label: 'Booking / Form' },
  { value: 'REFERRAL', label: 'Referral' },
  { value: 'IMPORT', label: 'Import' },
]

export function LeadFormModal({
  open,
  onOpenChange,
  lead,
  pipelines,
  defaultPipelineId,
  tags,
  onSaved,
}: LeadFormModalProps) {
  const isEdit = Boolean(lead)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [source, setSource] = useState('MANUAL')
  const [dealValue, setDealValue] = useState('')
  const [currency, setCurrency] = useState('NGN')
  const [pipelineId, setPipelineId] = useState('')
  const [stageId, setStageId] = useState('')
  const [notes, setNotes] = useState('')
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([])
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!open) return
    if (lead) {
      setName(lead.name || '')
      setEmail(lead.email || '')
      setPhone(lead.phone || '')
      setSource(lead.source || 'MANUAL')
      setDealValue(lead.dealValue ?? '')
      setCurrency(lead.currency || 'NGN')
      setPipelineId(lead.pipelineId || defaultPipelineId || pipelines[0]?.id || '')
      setStageId(lead.stageId || '')
      setNotes(lead.notes || '')
      setSelectedTagIds((lead.tags || []).map((t) => t.id))
    } else {
      const initialPipeline =
        pipelines.find((p) => p.id === defaultPipelineId) || pipelines[0]
      setName('')
      setEmail('')
      setPhone('')
      setSource('MANUAL')
      setDealValue('')
      setCurrency('NGN')
      setPipelineId(initialPipeline?.id || '')
      setStageId(initialPipeline?.stages?.[0]?.id || '')
      setNotes('')
      setSelectedTagIds([])
    }
  }, [open, lead, pipelines, defaultPipelineId])

  const selectedPipeline = pipelines.find((p) => p.id === pipelineId)

  function toggleTag(id: string) {
    setSelectedTagIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    )
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) return

    setSubmitting(true)
    try {
      const parsedDeal = dealValue.trim() === '' ? undefined : Number(dealValue)
      const normalizedCurrency = currency.trim().toUpperCase() || 'NGN'

      if (isEdit && lead) {
        await cpApi.patch(URLS.leads.update.replace('{leadId}', lead.id), {
          name: name.trim(),
          email: email.trim() || undefined,
          phone: phone.trim() || undefined,
          dealValue: parsedDeal,
          currency: normalizedCurrency,
          notes: notes.trim() || undefined,
        })
        toast.success('Lead updated')
      } else {
        await cpApi.post(URLS.leads.create, {
          name: name.trim(),
          email: email.trim() || undefined,
          phone: phone.trim() || undefined,
          source,
          dealValue: parsedDeal,
          currency: normalizedCurrency,
          pipelineId: pipelineId || undefined,
          stageId: stageId || undefined,
          notes: notes.trim() || undefined,
          tagIds: selectedTagIds.length > 0 ? selectedTagIds : undefined,
        })
        toast.success('Lead created')
      }
      onOpenChange(false)
      onSaved()
    } catch (err: any) {
      toast.error(err.message || 'Failed to save lead')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEdit ? 'Edit Lead' : 'New Lead'}
      description={
        isEdit
          ? 'Update contact details, deal value, and notes'
          : 'Add a lead to your sales pipeline'
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-[var(--cp-text-2,#AAA)] mb-1">
            Full Name *
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Jane Doe"
            className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-white outline-none focus:border-[var(--cp-primary,#10B981)]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[var(--cp-text-2,#AAA)] mb-1">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="jane@acme.com"
              className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-white outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--cp-text-2,#AAA)] mb-1">
              Phone
            </label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+234 801 234 5678"
              className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-white outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[var(--cp-text-2,#AAA)] mb-1">
              Deal Value
            </label>
            <input
              type="number"
              min={0}
              step="0.01"
              value={dealValue}
              onChange={(e) => setDealValue(e.target.value)}
              placeholder="250000"
              className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-white outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--cp-text-2,#AAA)] mb-1">
              Currency
            </label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-white outline-none"
            >
              <option value="NGN">NGN</option>
              <option value="USD">USD</option>
              <option value="GBP">GBP</option>
              <option value="EUR">EUR</option>
            </select>
          </div>
        </div>

        {!isEdit && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[var(--cp-text-2,#AAA)] mb-1">
                  Pipeline
                </label>
                <select
                  value={pipelineId}
                  onChange={(e) => {
                    const nextId = e.target.value
                    setPipelineId(nextId)
                    const nextP = pipelines.find((p) => p.id === nextId)
                    setStageId(nextP?.stages?.[0]?.id || '')
                  }}
                  className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-white outline-none"
                >
                  {pipelines.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--cp-text-2,#AAA)] mb-1">
                  Stage
                </label>
                <select
                  value={stageId}
                  onChange={(e) => setStageId(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-white outline-none"
                >
                  {(selectedPipeline?.stages || []).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--cp-text-2,#AAA)] mb-1">
                Source
              </label>
              <select
                value={source}
                onChange={(e) => setSource(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-white outline-none"
              >
                {LEAD_SOURCES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            {tags.length > 0 && (
              <div>
                <label className="block text-xs font-semibold text-[var(--cp-text-2,#AAA)] mb-1.5">
                  Tags
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {tags.map((tag) => (
                    <TagChip
                      key={tag.id}
                      tag={tag}
                      selected={selectedTagIds.includes(tag.id)}
                      onClick={() => toggleTag(tag.id)}
                    />
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        <div>
          <label className="block text-xs font-semibold text-[var(--cp-text-2,#AAA)] mb-1">
            Notes
          </label>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Context, requirements, or next follow-up..."
            className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-white outline-none"
          />
        </div>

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
            disabled={submitting || !name.trim()}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-[var(--cp-primary,#10B981)] text-white hover:opacity-90 disabled:opacity-50"
          >
            {submitting ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Lead'}
          </button>
        </div>
      </form>
    </Dialog>
  )
}
