'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { toast } from 'sonner'
import { Search, Users } from 'lucide-react'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import { isCpManager } from '@/lib/cp-nav'
import { usePagedList } from '@/hooks/cp/usePagedList'
import { useCpWorkspaceStore } from '@/stores/cp-workspace.store'
import { CpPageHeader } from '@/components/cp/shared/CpPageHeader'
import { CpListState } from '@/components/cp/shared/CpListState'
import { CpEmptyState } from '@/components/cp/shared/CpEmptyState'
import { CpConfirmDialog } from '@/components/cp/shared/CpConfirmDialog'
import { LeadRow } from '@/components/cp/leads/LeadRow'
import type { CpLead, CpLeadStatus, CpPaginated, CpStaffMember } from '@/lib/types/cp'

const FILTERS: Array<{ value: CpLeadStatus | 'ALL'; label: string }> = [
  { value: 'ALL', label: 'All' },
  { value: 'NEW', label: 'New' },
  { value: 'CONTACTED', label: 'Contacted' },
  { value: 'CONVERTED', label: 'Converted' },
  { value: 'REJECTED', label: 'Rejected' },
]

type Pending = { lead: CpLead; action: 'convert' | 'reject' | 'delete' } | null

export default function LeadsPage() {
  const { workspaceSlug, role, staffProfileId } = useCpWorkspaceStore()
  const manager = isCpManager(role)

  const [search, setSearch] = useState('')
  const [debounced, setDebounced] = useState('')
  const [filter, setFilter] = useState<CpLeadStatus | 'ALL'>('ALL')
  const [team, setTeam] = useState<CpStaffMember[]>([])
  const [pending, setPending] = useState<Pending>(null)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(search.trim()), 300)
    return () => clearTimeout(timer)
  }, [search])

  const list = usePagedList<CpLead>(role ? URLS.leads.all : null, {
    limit: 20,
    status: filter === 'ALL' ? undefined : filter,
    search: debounced || undefined,
  })

  // Only owners and admins may list the team (to assign leads).
  useEffect(() => {
    if (!manager) return
    cpApi
      .get<CpPaginated<CpStaffMember>>(URLS.staffs.staff, {
        params: { limit: 100, status: 'ACTIVE' },
      })
      .then((res) => setTeam(res.data.data))
      .catch((err) => toast.error(err instanceof Error ? err.message : 'Could not load the team'))
  }, [manager])

  async function assign(lead: CpLead, assignedStaffId: string) {
    try {
      await cpApi.patch(
        URLS.leads.assign.replace('{leadId}', lead.id),
        assignedStaffId ? { assignedStaffId } : {},
      )
      toast.success(assignedStaffId ? 'Lead assigned' : 'Lead unassigned')
      list.reload()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not assign the lead')
    }
  }

  async function confirmPending() {
    if (!pending) return
    const { lead, action } = pending
    setBusy(true)
    try {
      if (action === 'convert') {
        await cpApi.patch(URLS.leads.validate.replace('{leadId}', lead.id))
        toast.success(`${lead.name} is now a client`)
      } else if (action === 'reject') {
        await cpApi.patch(
          URLS.leads.reject.replace('{leadId}', lead.id),
          reason.trim() ? { reason: reason.trim() } : {},
        )
        toast.success('Lead rejected')
      } else {
        await cpApi.delete(URLS.leads.temporal_delete.replace('{leadId}', lead.id))
        toast.success('Lead deleted')
      }
      setPending(null)
      setReason('')
      list.reload()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Action failed')
    } finally {
      setBusy(false)
    }
  }

  const filtered = filter !== 'ALL' || debounced !== ''

  return (
    <div className="p-4 lg:p-8 max-w-7xl mx-auto space-y-6">
      <CpPageHeader
        title="Leads"
        subtitle="People who reached you through your cards and public page"
      />

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="relative w-full lg:w-80">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" />
          <input
            type="text"
            placeholder="Search name, email or phone"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 text-xs rounded-xl bg-[#141414] text-white border border-[#222222] outline-none focus:border-neutral-600"
          />
        </div>
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
          {FILTERS.map((option) => (
            <button
              key={option.value}
              onClick={() => setFilter(option.value)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap ${
                filter === option.value
                  ? 'bg-white text-black'
                  : 'text-neutral-400 border border-[#222222] hover:text-white'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {!list.loading && !list.error && (
        <p className="text-xs text-neutral-500">
          {list.total} lead{list.total === 1 ? '' : 's'}
        </p>
      )}

      <CpListState
        loading={list.loading}
        error={list.error}
        isEmpty={list.items.length === 0}
        onRetry={list.reload}
        hasNext={list.hasNext}
        loadingMore={list.loadingMore}
        onLoadMore={list.loadMore}
        empty={
          <CpEmptyState
            icon={<Users size={28} />}
            title={filtered ? 'No matching leads' : 'No leads yet'}
            description={
              filtered
                ? 'Try a different search or filter.'
                : 'Leads appear when someone taps your card or books through your public page.'
            }
            action={
              !filtered && workspaceSlug ? (
                <Link
                  href={`/public/${workspaceSlug}`}
                  target="_blank"
                  className="px-5 py-2 rounded-full bg-white text-black text-xs font-bold hover:bg-neutral-200"
                >
                  Open public page
                </Link>
              ) : undefined
            }
          />
        }
      >
        {list.items.map((lead) => (
          <LeadRow
            key={lead.id}
            lead={lead}
            manager={manager}
            ownStaffId={staffProfileId}
            team={team}
            onAssign={(staffId) => assign(lead, staffId)}
            onAction={(action) => setPending({ lead, action })}
          />
        ))}
      </CpListState>

      <CpConfirmDialog
        open={!!pending}
        busy={busy}
        danger={pending?.action !== 'convert'}
        title={
          pending?.action === 'convert'
            ? 'Convert to client'
            : pending?.action === 'reject'
              ? 'Reject lead'
              : 'Delete lead'
        }
        confirmLabel={
          pending?.action === 'convert'
            ? 'Convert'
            : pending?.action === 'reject'
              ? 'Reject'
              : 'Delete'
        }
        onConfirm={confirmPending}
        onClose={() => {
          setPending(null)
          setReason('')
        }}
      >
        {pending?.action === 'convert' && (
          <p>
            <strong className="text-white">{pending.lead.name}</strong> will become a client.
            This counts towards your plan&apos;s client limit and can&apos;t be undone here. No
            email is sent to them.
          </p>
        )}
        {pending?.action === 'reject' && (
          <>
            <p>
              Reject <strong className="text-white">{pending.lead.name}</strong>?
            </p>
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Reason (optional)"
              className="w-full p-3 text-xs rounded-lg bg-[#1A1A1A] border border-[#333333] text-white outline-none focus:border-neutral-500"
            />
          </>
        )}
        {pending?.action === 'delete' && (
          <p>
            Remove <strong className="text-white">{pending.lead.name}</strong> from your leads?
          </p>
        )}
      </CpConfirmDialog>
    </div>
  )
}
