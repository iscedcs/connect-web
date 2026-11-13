'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Search, Download, UserPlus, Users, ShieldAlert } from 'lucide-react'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import { useCpWorkspaceStore } from '@/stores/cp-workspace.store'
import { useCpRole } from '@/hooks/cp/useCpRole'
import { WorkspaceHeroHeader } from '@/components/cp/workspace/WorkspaceHeroHeader'
import { Dialog } from '@/components/cp/shared/Dialog'
import { CpEmptyState } from '@/components/cp/shared/CpEmptyState'
import { InviteStaffDialog } from '@/components/cp/team/InviteStaffDialog'
import { PendingInvitesCard } from '@/components/cp/team/PendingInvitesCard'
import { StaffDetailDialog } from '@/components/cp/team/StaffDetailDialog'
import { StaffRow, type StaffAction } from '@/components/cp/team/StaffRow'
import type {
  CpMemberStatus,
  CpPaginated,
  CpStaffInvite,
  CpStaffMember,
} from '@/lib/types/cp'

const PAGE_SIZE = 20
type StatusFilter = 'ALL' | 'ACTIVE' | 'SUSPENDED'

type PendingConfirm = { staff: CpStaffMember; status: CpMemberStatus } | null

function csvCell(value: string | null | undefined) {
  return `"${(value ?? '').replace(/"/g, '""')}"`
}

export default function TeamPage() {
  const router = useRouter()
  const { workspaceId, workspaceSlug } = useCpWorkspaceStore()
  const { canManageStaff } = useCpRole()

  const [staff, setStaff] = useState<CpStaffMember[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [hasNext, setHasNext] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [forbidden, setForbidden] = useState(false)

  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState<StatusFilter>('ALL')

  const [invites, setInvites] = useState<CpStaffInvite[]>([])
  const [invitesLoading, setInvitesLoading] = useState(true)
  const [invitesError, setInvitesError] = useState<string | null>(null)

  const [showInvite, setShowInvite] = useState(false)
  const [detail, setDetail] = useState<CpStaffMember | null>(null)
  const [confirm, setConfirm] = useState<PendingConfirm>(null)
  const [confirming, setConfirming] = useState(false)
  const [roleBusyId, setRoleBusyId] = useState<string | null>(null)

  // Guards against an older, slower response overwriting a newer one.
  const requestId = useRef(0)

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 300)
    return () => clearTimeout(t)
  }, [search])

  const fetchStaff = useCallback(
    async (nextPage: number, append: boolean) => {
      if (!workspaceId) return
      const id = ++requestId.current
      append ? setLoadingMore(true) : setLoading(true)
      setError(null)
      try {
        const res = await cpApi.get<CpPaginated<CpStaffMember>>(URLS.staffs.staff, {
          params: {
            page: nextPage,
            limit: PAGE_SIZE,
            ...(debouncedSearch && { search: debouncedSearch }),
            ...(filterStatus !== 'ALL' && { status: filterStatus }),
          },
        })
        if (id !== requestId.current) return
        const { data, meta } = res.data
        setStaff((prev) => (append ? [...prev, ...data] : data))
        setTotal(meta.total)
        setPage(meta.page)
        setHasNext(meta.hasNext)
        setForbidden(false)
      } catch (err) {
        if (id !== requestId.current) return
        const message = err instanceof Error ? err.message : 'Failed to load team'
        if (/insufficient role/i.test(message)) setForbidden(true)
        else setError(message)
      } finally {
        if (id === requestId.current) {
          setLoading(false)
          setLoadingMore(false)
        }
      }
    },
    [workspaceId, debouncedSearch, filterStatus],
  )

  const fetchInvites = useCallback(async () => {
    if (!workspaceId) return
    setInvitesLoading(true)
    setInvitesError(null)
    try {
      const res = await cpApi.get<CpStaffInvite[]>(URLS.staffs.all)
      setInvites(Array.isArray(res.data) ? res.data : [])
    } catch (err) {
      setInvitesError(err instanceof Error ? err.message : 'Failed to load invitations')
    } finally {
      setInvitesLoading(false)
    }
  }, [workspaceId])

  useEffect(() => {
    fetchStaff(1, false)
  }, [fetchStaff])

  useEffect(() => {
    fetchInvites()
  }, [fetchInvites])

  const reload = () => fetchStaff(1, false)

  async function handleRoleChange(member: CpStaffMember, role: 'WORKSPACE_ADMIN' | 'STAFF') {
    if (member.member.role === role) return
    const previous = member.member.role
    const patch = (r: CpStaffMember['member']['role']) =>
      setStaff((list) =>
        list.map((s) => (s.id === member.id ? { ...s, member: { ...s.member, role: r } } : s)),
      )
    patch(role)
    setRoleBusyId(member.id)
    try {
      await cpApi.patch(URLS.staffs.update_role.replace('{staffId}', member.id), { role })
      toast.success(`${member.name} is now ${role === 'WORKSPACE_ADMIN' ? 'an Admin' : 'a Member'}`)
    } catch (err) {
      patch(previous)
      toast.error(err instanceof Error ? err.message : 'Failed to change role')
    } finally {
      setRoleBusyId(null)
    }
  }

  function handleAction(member: CpStaffMember, action: StaffAction) {
    if (action === 'details') setDetail(member)
    else if (action === 'suspend') setConfirm({ staff: member, status: 'SUSPENDED' })
    else if (action === 'remove') setConfirm({ staff: member, status: 'REMOVED' })
    else void applyStatus(member, 'ACTIVE')
  }

  async function applyStatus(member: CpStaffMember, status: CpMemberStatus) {
    setConfirming(true)
    try {
      await cpApi.patch(URLS.staffs.update_staff_status.replace('{staffId}', member.id), { status })
      toast.success(
        status === 'REMOVED'
          ? `${member.name} was removed`
          : status === 'SUSPENDED'
            ? `${member.name} was suspended`
            : `${member.name} was reactivated`,
      )
      setConfirm(null)
      reload()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update status')
    } finally {
      setConfirming(false)
    }
  }

  async function handleMessage(member: CpStaffMember) {
    try {
      await cpApi.post(URLS.chat.direct_chat, { targetAuthUserId: member.authUserId })
      router.push(`/cp/${workspaceSlug}/chat`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not open chat')
    }
  }

  function exportCsv() {
    if (staff.length === 0) return toast.info('Nothing to export')
    const rows = [
      ['Name', 'Email', 'Job title', 'Department', 'Phone', 'Role', 'Status', 'Joined'],
      ...staff.map((s) => [
        s.name,
        s.email,
        s.jobTitle,
        s.department,
        s.phone,
        s.member.role,
        s.member.status,
        s.member.joinedAt ? new Date(s.member.joinedAt).toISOString().slice(0, 10) : '',
      ]),
    ]
    const blob = new Blob([rows.map((r) => r.map(csvCell).join(',')).join('\n')], {
      type: 'text/csv;charset=utf-8',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `team-${workspaceSlug ?? 'workspace'}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const myAuthId = useMyAuthId(staff)
  const filtersActive = debouncedSearch !== '' || filterStatus !== 'ALL'

  return (
    <div className="p-4 lg:p-8 max-w-7xl mx-auto space-y-8">
      <WorkspaceHeroHeader activeTab="team" />

      {forbidden ? (
        <CpEmptyState
          icon={<ShieldAlert size={28} />}
          title="Team management is for admins"
          description="Ask a workspace admin if you need to see or change the team."
        />
      ) : (
        <>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 flex-1">
              <div className="relative flex-1 max-w-md">
                <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
                <input
                  type="text"
                  placeholder="Search by name, email or title"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full rounded-xl pl-10 pr-4 py-2.5 text-xs bg-[#141414] text-white placeholder-neutral-500 border border-[#222222] outline-none focus:border-neutral-600 transition-colors"
                />
              </div>
              <button
                onClick={exportCsv}
                className="px-4 py-2.5 rounded-xl border border-neutral-700 bg-transparent text-white font-semibold text-xs hover:bg-neutral-800 transition-colors flex items-center gap-2 cursor-pointer w-fit"
              >
                <Download size={14} />
                <span>Export CSV</span>
              </button>
            </div>

            <div className="flex items-center gap-4 text-xs text-neutral-400 font-medium">
              <span>Show only:</span>
              {(['ALL', 'ACTIVE', 'SUSPENDED'] as const).map((st) => (
                <label key={st} className="flex items-center gap-1.5 cursor-pointer text-white">
                  <input
                    type="radio"
                    name="statusFilter"
                    checked={filterStatus === st}
                    onChange={() => setFilterStatus(st)}
                    className="accent-white cursor-pointer"
                  />
                  <span>{st === 'ALL' ? 'All' : st === 'ACTIVE' ? 'Active' : 'Suspended'}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4">
              <h2 className="text-lg font-bold text-white mb-2">
                Employees {!loading && !error && <span className="text-neutral-500 text-sm font-medium">({total})</span>}
              </h2>

              {loading ? (
                <div className="space-y-3">
                  {[0, 1, 2, 3].map((i) => (
                    <div key={i} className="h-[74px] rounded-xl bg-[#141414] border border-[#222222] animate-pulse" />
                  ))}
                </div>
              ) : error ? (
                <div className="p-6 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-400 space-y-3">
                  <p>{error}</p>
                  <button onClick={reload} className="px-4 py-1.5 rounded-lg bg-white text-black text-xs font-bold hover:bg-neutral-200">
                    Retry
                  </button>
                </div>
              ) : staff.length === 0 ? (
                <CpEmptyState
                  icon={<Users size={28} />}
                  title={filtersActive ? 'No matching team members' : 'No team members yet'}
                  description={
                    filtersActive
                      ? 'Try a different search or filter.'
                      : 'Invite your first team member to start collaborating.'
                  }
                  action={
                    !filtersActive && canManageStaff ? (
                      <button
                        onClick={() => setShowInvite(true)}
                        className="px-5 py-2 rounded-full bg-white text-black text-xs font-bold hover:bg-neutral-200"
                      >
                        Add team member
                      </button>
                    ) : undefined
                  }
                />
              ) : (
                <div className="space-y-3">
                  {staff.map((member) => (
                    <StaffRow
                      key={member.id}
                      staff={member}
                      canManage={canManageStaff}
                      isSelf={member.authUserId === myAuthId}
                      roleBusy={roleBusyId === member.id}
                      onRoleChange={(role) => handleRoleChange(member, role)}
                      onAction={(action) => handleAction(member, action)}
                      onMessage={() => handleMessage(member)}
                    />
                  ))}
                  {hasNext && (
                    <button
                      onClick={() => fetchStaff(page + 1, true)}
                      disabled={loadingMore}
                      className="w-full py-2.5 rounded-xl border border-neutral-700 text-white text-xs font-semibold hover:bg-neutral-800 disabled:opacity-50"
                    >
                      {loadingMore ? 'Loading...' : 'Load more'}
                    </button>
                  )}
                </div>
              )}

              {canManageStaff && (
                <button
                  onClick={() => setShowInvite(true)}
                  className="w-full py-3.5 rounded-full bg-white text-black font-bold text-xs sm:text-sm hover:bg-neutral-200 transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-sm mt-4"
                >
                  <UserPlus size={16} />
                  <span>Add team member</span>
                </button>
              )}
            </div>

            <PendingInvitesCard
              invites={invites}
              loading={invitesLoading}
              error={invitesError}
              onChanged={fetchInvites}
              onRetry={fetchInvites}
            />
          </div>
        </>
      )}

      <InviteStaffDialog open={showInvite} onOpenChange={setShowInvite} onInvited={fetchInvites} />

      <StaffDetailDialog
        staff={detail}
        canEdit={canManageStaff}
        onClose={() => setDetail(null)}
        onSaved={reload}
      />

      <Dialog
        open={!!confirm}
        onOpenChange={(o) => !o && !confirming && setConfirm(null)}
        title={confirm?.status === 'REMOVED' ? 'Remove team member' : 'Suspend team member'}
      >
        {confirm && (
          <div className="space-y-4">
            <p className="text-xs text-neutral-300 leading-relaxed">
              {confirm.status === 'REMOVED'
                ? `${confirm.staff.name} will lose access to this workspace immediately. This cannot be undone from here.`
                : `${confirm.staff.name} will be blocked from this workspace until you reactivate them.`}
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setConfirm(null)}
                disabled={confirming}
                className="px-4 py-2 text-xs font-semibold rounded-xl bg-[#1F1F1F] text-neutral-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                onClick={() => applyStatus(confirm.staff, confirm.status)}
                disabled={confirming}
                className="px-5 py-2 text-xs font-bold rounded-xl bg-red-500 text-white hover:bg-red-600 disabled:opacity-50"
              >
                {confirming ? 'Working...' : confirm.status === 'REMOVED' ? 'Remove' : 'Suspend'}
              </button>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  )
}

/** The signed-in user's auth id, taken from the staff row that matches the store's member id. */
function useMyAuthId(staff: CpStaffMember[]) {
  const memberId = useCpWorkspaceStore((s) => s.memberId)
  return staff.find((s) => s.memberId === memberId)?.authUserId
}
