'use client'

import { useEffect, useState } from 'react'
import { Loader2, Search, UserPlus } from 'lucide-react'
import { toast } from 'sonner'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import { Dialog } from '@/components/cp/shared/Dialog'
import type { CpConversation } from '@/lib/types/cp'

interface RawStaffRow {
  id: string
  name?: string | null
  email?: string | null
  jobTitle?: string | null
  userId?: string | null
  authUserId?: string | null
  member?: {
    id?: string
    authUserId?: string | null
    role?: string
    status?: string
  } | null
}

interface StaffCandidate {
  id: string
  authUserId: string
  name: string
  email: string
  jobTitle: string
  role: string
}

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  currentUserId?: string | null
  onCreated: (conversation: CpConversation) => void
}

export function NewDirectChatModal({
  open,
  onOpenChange,
  currentUserId,
  onCreated,
}: Props) {
  const [loading, setLoading] = useState(false)
  const [creatingId, setCreatingId] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [staff, setStaff] = useState<StaffCandidate[]>([])

  useEffect(() => {
    if (!open) return
    setSearch('')
    setLoading(true)
    cpApi
      .get<any>(URLS.staffs.staff, { params: { limit: 100 } })
      .then((res) => {
        const rows: RawStaffRow[] = Array.isArray(res.data)
          ? res.data
          : Array.isArray(res.data?.data)
            ? res.data.data
            : Array.isArray(res.data?.staff)
              ? res.data.staff
              : []

        const candidates: StaffCandidate[] = []
        for (const row of rows) {
          const authId = row.member?.authUserId || row.authUserId || row.userId
          if (!authId) continue
          if (currentUserId && authId === currentUserId) continue
          if (row.member?.status && row.member.status !== 'ACTIVE') continue
          candidates.push({
            id: row.id,
            authUserId: authId,
            name: row.name?.trim() || row.email?.trim() || 'Team Member',
            email: row.email || '',
            jobTitle: row.jobTitle || '',
            role: row.member?.role || 'STAFF',
          })
        }
        setStaff(candidates)
      })
      .catch(() => {
        setStaff([])
      })
      .finally(() => setLoading(false))
  }, [open, currentUserId])

  const filtered = staff.filter((m) => {
    const q = search.trim().toLowerCase()
    if (!q) return true
    return (
      m.name.toLowerCase().includes(q) ||
      m.email.toLowerCase().includes(q) ||
      m.jobTitle.toLowerCase().includes(q)
    )
  })

  async function handleStart(candidate: StaffCandidate) {
    setCreatingId(candidate.authUserId)
    try {
      const res = await cpApi.post<CpConversation>(URLS.chat.direct_chat, {
        targetAuthUserId: candidate.authUserId,
      })
      const conv = res.data
      onCreated({
        ...conv,
        name: conv.name || candidate.name,
      })
      onOpenChange(false)
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to start conversation',
      )
    } finally {
      setCreatingId(null)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="New Direct Message"
      description="Select an active workspace teammate to start or resume a direct conversation"
    >
      <div className="space-y-3">
        <div className="relative">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--cp-text-3,#666)]"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search teammate by name, email, or role..."
            className="w-full pl-8 pr-3 py-2 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#2A2A2A)] text-xs text-[var(--cp-text-1,#FFF)] outline-none focus:border-[var(--cp-primary,#10B981)]"
          />
        </div>

        <div className="max-h-72 overflow-y-auto divide-y divide-[var(--cp-border,#222)] rounded-xl border border-[var(--cp-border,#222)] bg-[var(--cp-surface-2,#181818)]/40">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-8 text-xs text-[var(--cp-text-3,#888)]">
              <Loader2 size={15} className="animate-spin" />
              <span>Loading workspace teammates...</span>
            </div>
          ) : filtered.length === 0 ? (
            <p className="py-8 text-center text-xs text-[var(--cp-text-3,#777)]">
              No active teammates match your search.
            </p>
          ) : (
            filtered.map((member) => {
              const busy = creatingId === member.authUserId
              return (
                <button
                  key={member.id}
                  type="button"
                  disabled={Boolean(creatingId)}
                  onClick={() => handleStart(member)}
                  className="w-full p-3 flex items-center justify-between gap-3 text-left hover:bg-[var(--cp-surface-2,#222)] transition-colors disabled:opacity-50"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-full bg-[var(--cp-primary,#10B981)]/15 text-[var(--cp-primary,#10B981)] flex items-center justify-center font-bold text-xs shrink-0">
                      {member.name[0]?.toUpperCase() || 'T'}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[var(--cp-text-1,#FFF)] truncate">
                        {member.name}
                      </p>
                      <p className="text-[11px] text-[var(--cp-text-3,#888)] truncate">
                        {member.jobTitle || member.email || member.role}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--cp-primary,#10B981)]/15 text-[var(--cp-primary,#10B981)] text-[11px] font-semibold shrink-0">
                    {busy ? (
                      <Loader2 size={12} className="animate-spin" />
                    ) : (
                      <UserPlus size={12} />
                    )}
                    <span>Message</span>
                  </span>
                </button>
              )
            })
          )}
        </div>
      </div>
    </Dialog>
  )
}
