'use client'

import { useState } from 'react'
import { MessageSquare, MoreVertical } from 'lucide-react'
import { CpStatusBadge } from '@/components/cp/shared/CpStatusBadge'
import type { CpStaffMember } from '@/lib/types/cp'

export type StaffAction = 'details' | 'suspend' | 'reactivate' | 'remove'

interface Props {
  staff: CpStaffMember
  canManage: boolean
  isSelf: boolean
  roleBusy: boolean
  onRoleChange: (role: 'WORKSPACE_ADMIN' | 'STAFF') => void
  onAction: (action: StaffAction) => void
  onMessage: () => void
}

export function StaffRow({ staff, canManage, isSelf, roleBusy, onRoleChange, onAction, onMessage }: Props) {
  const [menuOpen, setMenuOpen] = useState(false)
  const { role, status } = staff.member
  const isOwner = role === 'CREATOR'
  const canEditMember = canManage && !isSelf && !isOwner
  const subtitle = staff.jobTitle || staff.department || staff.email || 'Team member'

  return (
    <div className="p-4 rounded-xl bg-[#141414] border border-[#222222] flex items-center justify-between gap-4 hover:border-neutral-700 transition-colors">
      <button
        type="button"
        onClick={() => onAction('details')}
        className="flex items-center gap-3.5 min-w-0 text-left cursor-pointer"
      >
        <div className="w-10 h-10 rounded-full bg-neutral-200 text-black flex items-center justify-center font-bold text-sm shrink-0 overflow-hidden">
          {staff.photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={staff.photo} alt={staff.name} className="w-full h-full object-cover" />
          ) : (
            staff.name?.[0]?.toUpperCase()
          )}
        </div>
        <div className="min-w-0">
          <h3 className="text-xs sm:text-sm font-bold text-white truncate">
            {staff.name}
            {isSelf && <span className="ml-2 text-[10px] font-medium text-neutral-500">(you)</span>}
          </h3>
          <p className="text-[11px] text-neutral-400 truncate mt-0.5">{subtitle}</p>
        </div>
      </button>

      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {status !== 'ACTIVE' && <CpStatusBadge status={status} />}

        {isOwner ? (
          <span className="px-3 py-1 rounded-full border border-neutral-700 bg-neutral-800/80 text-white text-xs font-medium">
            Owner
          </span>
        ) : (
          <select
            aria-label={`Role for ${staff.name}`}
            value={role}
            disabled={!canEditMember || roleBusy}
            onChange={(e) => onRoleChange(e.target.value as 'WORKSPACE_ADMIN' | 'STAFF')}
            className="px-3 py-1 rounded-full border border-neutral-700 bg-neutral-800/80 text-white text-xs font-medium outline-none disabled:opacity-60 enabled:cursor-pointer"
          >
            <option value="WORKSPACE_ADMIN">Admin</option>
            <option value="STAFF">Member</option>
          </select>
        )}

        {status === 'ACTIVE' && !isSelf && (
          <button
            onClick={onMessage}
            className="p-2 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors cursor-pointer"
            aria-label={`Message ${staff.name}`}
          >
            <MessageSquare size={16} />
          </button>
        )}

        {canEditMember && (
          <div className="relative">
            <button
              onClick={() => setMenuOpen((o) => !o)}
              className="p-2 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors cursor-pointer"
              aria-label={`More actions for ${staff.name}`}
              aria-expanded={menuOpen}
            >
              <MoreVertical size={16} />
            </button>
            {menuOpen && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} aria-hidden="true" />
                <div className="absolute right-0 mt-1 w-40 z-20 rounded-xl bg-[#1F1F1F] border border-[#2B2B2B] shadow-xl py-1 text-xs">
                  {(
                    [
                      ['details', 'View details'],
                      status === 'ACTIVE' ? ['suspend', 'Suspend'] : ['reactivate', 'Reactivate'],
                      ['remove', 'Remove from workspace'],
                    ] as [StaffAction, string][]
                  ).map(([action, label]) => (
                    <button
                      key={action}
                      onClick={() => {
                        setMenuOpen(false)
                        onAction(action)
                      }}
                      className={`w-full text-left px-3 py-2 hover:bg-neutral-800 cursor-pointer ${
                        action === 'remove' ? 'text-red-400' : 'text-white'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
