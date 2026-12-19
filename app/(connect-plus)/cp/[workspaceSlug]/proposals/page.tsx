'use client'

import { useCallback, useEffect, useState } from 'react'
import { FileSignature, Plus, Search } from 'lucide-react'
import { toast } from 'sonner'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import { useCpWorkspaceStore } from '@/stores/cp-workspace.store'
import { useCpRole } from '@/hooks/cp/useCpRole'
import { CpPageHeader } from '@/components/cp/shared/CpPageHeader'
import { CpStatusBadge } from '@/components/cp/shared/CpStatusBadge'
import { ProposalFormModal } from '@/components/cp/proposals/ProposalFormModal'
import { ProposalDetailModal } from '@/components/cp/proposals/ProposalDetailModal'
import type { CpProposal, CpProposalStatus } from '@/lib/types/cp'

const STATUS_TABS: Array<'ALL' | CpProposalStatus> = [
  'ALL',
  'DRAFT',
  'SENT',
  'VIEWED',
  'SIGNED',
  'DECLINED',
  'EXPIRED',
  'CANCELLED',
]

export default function ProposalsPage() {
  const { workspaceId } = useCpWorkspaceStore()
  const { isClient } = useCpRole()

  const [proposals, setProposals] = useState<CpProposal[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState<'ALL' | CpProposalStatus>('ALL')
  const [search, setSearch] = useState('')

  const [showForm, setShowForm] = useState(false)
  const [editingProposal, setEditingProposal] = useState<CpProposal | null>(null)
  const [detailProposal, setDetailProposal] = useState<CpProposal | null>(null)

  const loadProposals = useCallback(async () => {
    if (!workspaceId) return
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (statusFilter !== 'ALL') params.set('status', statusFilter)
      if (search.trim()) params.set('search', search.trim())
      const qs = params.toString()
      const base = isClient ? URLS.proposals.me : URLS.proposals.all
      const res = await cpApi.get<any>(qs ? `${base}?${qs}` : base)
      const list: CpProposal[] = Array.isArray(res.data)
        ? res.data
        : res.data?.data ?? res.data?.proposals ?? []
      setProposals(list)
    } catch (err: any) {
      toast.error(err.message || 'Failed to load proposals')
      setProposals([])
    } finally {
      setLoading(false)
    }
  }, [workspaceId, isClient, statusFilter, search])

  useEffect(() => {
    loadProposals()
  }, [loadProposals])

  return (
    <div className="p-4 lg:p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <CpPageHeader
          title="E-Sign Proposals"
          subtitle="Send proposals for electronic signature and automatically generate invoices upon acceptance"
        />

        {!isClient && (
          <button
            type="button"
            onClick={() => {
              setEditingProposal(null)
              setShowForm(true)
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-[var(--cp-primary,#10B981)] text-white hover:opacity-90 w-fit"
          >
            <Plus size={15} />
            <span>Create Proposal</span>
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="p-4 rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--cp-text-3,#666)]"
            />
            <input
              type="text"
              placeholder="Search by title, number, or recipient..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-white outline-none focus:border-[var(--cp-primary,#10B981)]"
            />
          </div>
          <span className="text-xs text-[var(--cp-text-2,#AAA)]">
            Showing <strong className="text-white">{proposals.length}</strong> proposal(s)
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5 pt-2 border-t border-[var(--cp-border,#222)]">
          {STATUS_TABS.filter((st) => !(isClient && st === 'DRAFT')).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold transition-colors ${
                statusFilter === st
                  ? 'bg-[var(--cp-primary,#10B981)] text-white'
                  : 'bg-[var(--cp-surface-2,#1A1A1A)] text-[var(--cp-text-2,#AAA)] hover:text-white'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-xs text-[var(--cp-text-2,#888)]">
            Loading proposals...
          </div>
        ) : proposals.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <FileSignature
              size={28}
              className="mx-auto text-[var(--cp-primary,#10B981)] opacity-80"
            />
            <p className="text-sm font-bold text-white">No proposals found</p>
            <p className="text-xs text-[var(--cp-text-3,#777)]">
              {isClient
                ? 'Proposals sent to your account will appear here.'
                : 'Create your first e-sign proposal to send to a lead or client.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--cp-surface-2,#1A1A1A)] text-[var(--cp-text-3,#777)] uppercase text-[10px] font-bold border-b border-[var(--cp-border,#222)]">
                <tr>
                  <th className="px-4 py-3">Proposal</th>
                  <th className="px-4 py-3">Recipient</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Valid Until</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--cp-border,#222)] text-[var(--cp-text-2,#AAA)]">
                {proposals.map((prop) => (
                  <tr
                    key={prop.id}
                    onClick={() => setDetailProposal(prop)}
                    className="hover:bg-[var(--cp-surface-2,#1A1A1A)]/50 transition-colors cursor-pointer"
                  >
                    <td className="px-4 py-3.5">
                      <div className="font-bold text-white">{prop.title}</div>
                      <div className="text-[10px] font-mono text-[var(--cp-text-3,#666)]">
                        {prop.proposalNumber}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="text-white">{prop.recipientName}</div>
                      <div className="text-[10px] text-[var(--cp-text-3,#666)]">
                        {prop.recipientEmail || 'No email'}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-bold text-[var(--cp-primary,#10B981)]">
                      {prop.currency}{' '}
                      {Number(prop.totalAmount).toLocaleString()}
                    </td>
                    <td className="px-4 py-3.5 text-[var(--cp-text-3,#666)]">
                      {prop.validUntil
                        ? new Date(prop.validUntil).toLocaleDateString()
                        : '—'}
                    </td>
                    <td className="px-4 py-3.5">
                      <CpStatusBadge status={prop.status} />
                    </td>
                    <td
                      className="px-4 py-3.5 text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => setDetailProposal(prop)}
                        className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-white hover:bg-white/10"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ProposalFormModal
        open={showForm}
        onOpenChange={setShowForm}
        proposal={editingProposal}
        onSaved={loadProposals}
      />

      <ProposalDetailModal
        proposal={detailProposal}
        onOpenChange={(open) => !open && setDetailProposal(null)}
        onEdit={(prop) => {
          setEditingProposal(prop)
          setShowForm(true)
        }}
        onChanged={loadProposals}
      />
    </div>
  )
}
