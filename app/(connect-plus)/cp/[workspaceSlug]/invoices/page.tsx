'use client'

import { useState } from 'react'
import Link from 'next/link'
import { toast } from 'sonner'
import { Download, Plus, Receipt } from 'lucide-react'
import { URLS } from '@/lib/const'
import { isCpManager } from '@/lib/cp-nav'
import { downloadCpFile } from '@/lib/cp-download'
import { formatMoney } from '@/lib/cp-money'
import { usePagedList } from '@/hooks/cp/usePagedList'
import { useCpWorkspaceStore } from '@/stores/cp-workspace.store'
import { WorkspaceHeroHeader } from '@/components/cp/workspace/WorkspaceHeroHeader'
import { CpListState } from '@/components/cp/shared/CpListState'
import { CpEmptyState } from '@/components/cp/shared/CpEmptyState'
import { CpStatusBadge } from '@/components/cp/shared/CpStatusBadge'
import type { CpInvoice, CpInvoiceStatus } from '@/lib/types/cp'

const FILTERS: Array<{ value: CpInvoiceStatus | 'ALL'; label: string }> = [
  { value: 'ALL', label: 'All' },
  { value: 'DRAFT', label: 'Draft' },
  { value: 'SENT', label: 'Sent' },
  { value: 'OVERDUE', label: 'Overdue' },
  { value: 'PAID', label: 'Paid' },
  { value: 'CANCELLED', label: 'Cancelled' },
]

export default function InvoicesPage() {
  const { workspaceSlug, role } = useCpWorkspaceStore()
  const manager = isCpManager(role)
  const [filter, setFilter] = useState<CpInvoiceStatus | 'ALL'>('ALL')
  const [exporting, setExporting] = useState(false)

  // Owners and admins see everything; staff see their assigned clients' invoices.
  const url = manager ? URLS.invoices.all : role === 'STAFF' ? URLS.invoices.assigned : null
  const list = usePagedList<CpInvoice>(url, {
    limit: 20,
    status: filter === 'ALL' ? undefined : filter,
  })

  async function exportCsv() {
    setExporting(true)
    try {
      await downloadCpFile(URLS.invoices.export, `invoices-${workspaceSlug}.csv`)
    } catch {
      toast.error('Could not export invoices')
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="p-4 lg:p-8 max-w-7xl mx-auto space-y-6">
      <WorkspaceHeroHeader activeTab="invoices" />

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Link
            href={`/cp/${workspaceSlug}/invoices/create`}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white text-black font-bold text-xs hover:bg-neutral-200"
          >
            <Plus size={15} />
            New invoice
          </Link>
          {manager && (
            <button
              onClick={exportCsv}
              disabled={exporting}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-neutral-700 text-white font-semibold text-xs hover:bg-neutral-800 disabled:opacity-50"
            >
              <Download size={14} />
              {exporting ? 'Exporting...' : 'Export CSV'}
            </button>
          )}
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
            icon={<Receipt size={28} />}
            title={filter === 'ALL' ? 'No invoices yet' : 'No invoices with this status'}
            description={
              filter === 'ALL' ? 'Create your first invoice for a client.' : 'Try another filter.'
            }
          />
        }
      >
        {list.items.map((invoice) => (
          <Link
            key={invoice.id}
            href={`/cp/${workspaceSlug}/invoices/${invoice.id}`}
            className="p-4 rounded-xl bg-[#141414] border border-[#222222] hover:border-neutral-700 flex items-center justify-between gap-4"
          >
            <div className="min-w-0">
              <p className="text-sm font-bold text-white truncate">{invoice.client.name}</p>
              <p className="text-[11px] text-neutral-500 truncate">
                {invoice.invoiceNumber} · {new Date(invoice.createdAt).toLocaleDateString()}
                {invoice.dueDate &&
                  ` · due ${new Date(invoice.dueDate).toLocaleDateString(undefined, { timeZone: 'UTC' })}`}
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <span className="text-sm font-bold text-white">
                {formatMoney(invoice.totalAmount, invoice.currency)}
              </span>
              <CpStatusBadge status={invoice.status} />
            </div>
          </Link>
        ))}
      </CpListState>
    </div>
  )
}
