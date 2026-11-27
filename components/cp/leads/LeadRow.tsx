'use client'

import { CheckCircle2, Trash2, XCircle } from 'lucide-react'
import { CpStatusBadge } from '@/components/cp/shared/CpStatusBadge'
import type { CpLead, CpLeadSource, CpStaffMember } from '@/lib/types/cp'

const SOURCE_LABEL: Record<CpLeadSource, string> = {
  CARD_TAP: 'Card tap',
  QR_SCAN: 'QR scan',
  MANUAL: 'Manual',
  FORM_SUBMIT: 'Form',
}

interface Props {
  lead: CpLead
  manager: boolean
  ownStaffId?: string
  team: CpStaffMember[]
  onAssign: (staffId: string) => void
  onAction: (action: 'convert' | 'reject' | 'delete') => void
}

export function LeadRow({ lead, manager, ownStaffId, team, onAssign, onAction }: Props) {
  const mine = !!ownStaffId && lead.assignedStaffId === ownStaffId
  const open = lead.status !== 'CONVERTED' && lead.status !== 'REJECTED'
  // Staff may only act on leads assigned to them (the API enforces this too).
  const canAct = open && (manager || mine)
  const assigneeKnown = team.some((member) => member.id === lead.assignedStaffId)

  return (
    <div className="p-4 rounded-xl bg-[#141414] border border-[#222222] flex flex-col md:flex-row md:items-center justify-between gap-3">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-bold text-white truncate">{lead.name}</h3>
          <CpStatusBadge status={lead.status} />
        </div>
        <p className="text-[11px] text-neutral-400 truncate mt-0.5">
          {[lead.email, lead.phone].filter(Boolean).join(' · ') || 'No contact details'}
        </p>
        <p className="text-[11px] text-neutral-500 mt-0.5">
          {SOURCE_LABEL[lead.source] ?? lead.source} ·{' '}
          {new Date(lead.createdAt).toLocaleDateString()}
        </p>
      </div>

      <div className="flex items-center gap-2 shrink-0 flex-wrap">
        {manager ? (
          <select
            aria-label={`Assign ${lead.name}`}
            value={lead.assignedStaffId ?? ''}
            onChange={(e) => onAssign(e.target.value)}
            className="max-w-44 px-3 py-1.5 rounded-full border border-neutral-700 bg-neutral-800/80 text-white text-xs outline-none cursor-pointer"
          >
            <option value="">Unassigned</option>
            {lead.assignedStaffId && !assigneeKnown && (
              <option value={lead.assignedStaffId}>Former team member</option>
            )}
            {team.map((member) => (
              <option key={member.id} value={member.id}>
                {member.name}
              </option>
            ))}
          </select>
        ) : (
          <span className="text-[11px] text-neutral-400">
            {mine ? 'Assigned to you' : lead.assignedStaffId ? 'Another team member' : 'Unassigned'}
          </span>
        )}

        {canAct && (
          <>
            <button
              onClick={() => onAction('convert')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white text-black text-xs font-bold hover:bg-neutral-200"
            >
              <CheckCircle2 size={14} />
              Convert to client
            </button>
            <button
              onClick={() => onAction('reject')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-red-400 text-xs font-semibold hover:bg-red-500/10"
            >
              <XCircle size={14} />
              Reject
            </button>
          </>
        )}
        {manager && (
          <button
            onClick={() => onAction('delete')}
            aria-label={`Delete ${lead.name}`}
            className="p-1.5 rounded-lg text-neutral-500 hover:text-red-400"
          >
            <Trash2 size={16} />
          </button>
        )}
      </div>
    </div>
  )
}
