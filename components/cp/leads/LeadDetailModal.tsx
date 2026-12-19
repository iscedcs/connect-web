'use client'

import { useState } from 'react'
import { CheckCircle2, Edit2, Mail, Phone, Plus, Trash2, XCircle } from 'lucide-react'
import { toast } from 'sonner'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import { useCpRole } from '@/hooks/cp/useCpRole'
import { Dialog } from '@/components/cp/shared/Dialog'
import { CpStatusBadge } from '@/components/cp/shared/CpStatusBadge'
import { TagChip } from '@/components/cp/tags/TagChip'
import type { CpLead, CpPipelineStage, CpTag } from '@/lib/types/cp'

interface LeadDetailModalProps {
  lead: CpLead | null
  onOpenChange: (open: boolean) => void
  stages: CpPipelineStage[]
  allTags: CpTag[]
  onEdit: (lead: CpLead) => void
  onReject: (lead: CpLead) => void
  onChanged: () => void
}

export function LeadDetailModal({
  lead,
  onOpenChange,
  stages,
  allTags,
  onEdit,
  onReject,
  onChanged,
}: LeadDetailModalProps) {
  const { canManageStaff } = useCpRole()
  const [busy, setBusy] = useState(false)
  const [addingTagId, setAddingTagId] = useState('')

  if (!lead) return null

  const currentTagIds = new Set((lead.tags || []).map((t) => t.id))
  const availableTags = allTags.filter((t) => !currentTagIds.has(t.id))

  async function handleStageChange(nextStageId: string) {
    if (!lead || !nextStageId) return
    setBusy(true)
    try {
      await cpApi.patch(URLS.leads.move_stage.replace('{leadId}', lead.id), {
        stageId: nextStageId,
      })
      toast.success('Lead stage updated')
      onChanged()
    } catch (err: any) {
      toast.error(err.message || 'Failed to move stage')
    } finally {
      setBusy(false)
    }
  }

  async function handleAddTag(tagId: string) {
    if (!lead || !tagId) return
    setBusy(true)
    try {
      await cpApi.post(URLS.leads.add_tags.replace('{leadId}', lead.id), {
        tagIds: [tagId],
      })
      toast.success('Tag attached')
      setAddingTagId('')
      onChanged()
    } catch (err: any) {
      toast.error(err.message || 'Failed to attach tag')
    } finally {
      setBusy(false)
    }
  }

  async function handleRemoveTag(tagId: string) {
    if (!lead) return
    setBusy(true)
    try {
      await cpApi.delete(
        URLS.leads.remove_tag
          .replace('{leadId}', lead.id)
          .replace('{tagId}', tagId),
      )
      toast.success('Tag removed')
      onChanged()
    } catch (err: any) {
      toast.error(err.message || 'Failed to remove tag')
    } finally {
      setBusy(false)
    }
  }

  async function handleValidate() {
    if (!lead) return
    setBusy(true)
    try {
      await cpApi.patch(URLS.leads.validate.replace('{leadId}', lead.id))
      toast.success('Lead converted to client!')
      onOpenChange(false)
      onChanged()
    } catch (err: any) {
      toast.error(err.message || 'Failed to validate lead')
    } finally {
      setBusy(false)
    }
  }

  async function handleDelete() {
    if (!lead || !confirm(`Delete lead "${lead.name}"?`)) return
    setBusy(true)
    try {
      await cpApi.delete(URLS.leads.temporal_delete.replace('{leadId}', lead.id))
      toast.success('Lead deleted')
      onOpenChange(false)
      onChanged()
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete lead')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog
      open={Boolean(lead)}
      onOpenChange={onOpenChange}
      title={lead.name}
      description={`Captured ${new Date(lead.createdAt).toLocaleDateString()} · ${lead.source || 'MANUAL'}`}
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CpStatusBadge status={lead.status} />
          {lead.dealValue && (
            <span className="text-sm font-bold text-[var(--cp-primary,#10B981)]">
              {lead.currency || 'NGN'} {Number(lead.dealValue).toLocaleString()}
            </span>
          )}
        </div>

        <div className="p-3.5 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] space-y-2 text-xs text-[var(--cp-text-2,#AAA)]">
          {lead.email && (
            <div className="flex items-center gap-2">
              <Mail size={14} className="text-[var(--cp-text-3,#666)]" />
              <span>{lead.email}</span>
            </div>
          )}
          {lead.phone && (
            <div className="flex items-center gap-2">
              <Phone size={14} className="text-[var(--cp-text-3,#666)]" />
              <span>{lead.phone}</span>
            </div>
          )}
          {lead.notes && (
            <p className="pt-2 border-t border-[var(--cp-border,#222)] text-[var(--cp-text-2,#CCC)] whitespace-pre-wrap">
              {lead.notes}
            </p>
          )}
        </div>

        {stages.length > 0 && (
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--cp-text-3,#777)] mb-1.5">
              Pipeline Stage
            </label>
            <select
              disabled={busy}
              value={lead.stageId || ''}
              onChange={(e) => handleStageChange(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-white outline-none"
            >
              {stages.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.winProbability}%)
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--cp-text-3,#777)] mb-1.5">
            Tags
          </label>
          <div className="flex flex-wrap items-center gap-1.5">
            {(lead.tags || []).map((tag) => (
              <TagChip
                key={tag.id}
                tag={tag}
                size="sm"
                onRemove={() => handleRemoveTag(tag.id)}
              />
            ))}
            {availableTags.length > 0 && (
              <div className="inline-flex items-center gap-1">
                <select
                  value={addingTagId}
                  disabled={busy}
                  onChange={(e) => {
                    const val = e.target.value
                    setAddingTagId(val)
                    if (val) handleAddTag(val)
                  }}
                  className="px-2 py-1 text-[11px] rounded-full bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-[var(--cp-text-2,#AAA)] outline-none"
                >
                  <option value="">+ Add tag...</option>
                  {availableTags.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
            {(lead.tags || []).length === 0 && availableTags.length === 0 && (
              <span className="text-xs text-[var(--cp-text-3,#666)]">No tags</span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--cp-border,#222)]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onOpenChange(false)
                onEdit(lead)
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] text-white border border-[var(--cp-border,#333)] hover:bg-white/10"
            >
              <Edit2 size={13} />
              <span>Edit</span>
            </button>
            {canManageStaff && (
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

          <div className="flex items-center gap-2">
            {lead.status !== 'REJECTED' && (
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  onOpenChange(false)
                  onReject(lead)
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20"
              >
                <XCircle size={14} />
                <span>Reject</span>
              </button>
            )}
            {lead.status !== 'VALIDATED' && (
              <button
                type="button"
                disabled={busy}
                onClick={handleValidate}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-[var(--cp-primary,#10B981)] text-white hover:opacity-90"
              >
                <CheckCircle2 size={14} />
                <span>Convert to Client</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </Dialog>
  )
}
