'use client'

import { useCallback, useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { toast } from 'sonner'
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Edit3,
  ExternalLink,
  Globe,
  LayoutTemplate,
  Layers,
  Plus,
  ShieldAlert,
  Trash2,
} from 'lucide-react'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import { formatRelativeTime } from '@/lib/cp-utils'
import { useCpRole } from '@/hooks/cp/useCpRole'
import { useCpWorkspaceStore } from '@/stores/cp-workspace.store'
import { CpPageHeader } from '@/components/cp/shared/CpPageHeader'
import { CpEmptyState } from '@/components/cp/shared/CpEmptyState'
import { CpStatusBadge } from '@/components/cp/shared/CpStatusBadge'
import { FunnelFormModal } from '@/components/cp/funnels/FunnelFormModal'
import { FunnelPagesModal } from '@/components/cp/funnels/FunnelPagesModal'
import { CustomDomainsPanel } from '@/components/cp/funnels/CustomDomainsPanel'
import { extractArray } from '@/components/cp/funnels/funnel-constants'
import type {
  CpFunnel,
  CpFunnelStatus,
  CpPaginatedMeta,
} from '@/lib/types/cp'

type TabKey = 'funnels' | 'domains'

export default function FunnelsPage() {
  const params = useParams()
  const slug = (params?.workspaceSlug || params?.slug || '') as string
  const { workspaceId } = useCpWorkspaceStore()
  const { isClient, canManageStaff } = useCpRole()

  const [activeTab, setActiveTab] = useState<TabKey>('funnels')
  const [funnels, setFunnels] = useState<CpFunnel[]>([])
  const [meta, setMeta] = useState<CpPaginatedMeta | null>(null)
  const [page, setPage] = useState(1)
  const [statusFilter, setStatusFilter] = useState<'ALL' | CpFunnelStatus>('ALL')
  const [loading, setLoading] = useState(true)

  const [formOpen, setFormOpen] = useState(false)
  const [editingFunnel, setEditingFunnel] = useState<CpFunnel | null>(null)
  const [pagesModalFunnelId, setPagesModalFunnelId] = useState<string | null>(
    null,
  )
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  const loadFunnels = useCallback(async () => {
    if (!workspaceId || isClient) return
    setLoading(true)
    try {
      const res = await cpApi.get<{
        data: CpFunnel[]
        meta?: CpPaginatedMeta
      }>(URLS.funnels.list, {
        params: {
          page,
          limit: 15,
          ...(statusFilter !== 'ALL' ? { status: statusFilter } : {}),
        },
      })
      setFunnels(extractArray<CpFunnel>(res.data, ['data']))
      setMeta(res.data?.meta ?? null)
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to load funnels',
      )
    } finally {
      setLoading(false)
    }
  }, [workspaceId, isClient, page, statusFilter])

  useEffect(() => {
    loadFunnels()
  }, [loadFunnels])

  function getLivePath(funnelSlug: string) {
    return `/cp/public/sites/${slug}/${funnelSlug}`
  }

  async function handleDelete(funnelId: string) {
    try {
      const url = URLS.funnels.one.replace('{funnelId}', funnelId)
      await cpApi.delete(url)
      toast.success('Funnel deleted')
      setConfirmDeleteId(null)
      loadFunnels()
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to delete funnel',
      )
    }
  }

  if (isClient) {
    return (
      <div className="p-4 lg:p-8 max-w-4xl mx-auto">
        <CpEmptyState
          icon={<ShieldAlert size={28} />}
          title="Staff Access Required"
          description="Funnel builders and custom domain configuration are reserved for workspace staff and administrators."
        />
      </div>
    )
  }

  return (
    <div className="p-4 lg:p-6 max-w-7xl mx-auto space-y-5">
      <CpPageHeader
        title="Funnels & Custom Domains"
        subtitle="Build multi-step landing pages with reusable blocks and connect branded custom domains."
        rightAction={
          canManageStaff &&
          activeTab === 'funnels' && (
            <button
              type="button"
              onClick={() => {
                setEditingFunnel(null)
                setFormOpen(true)
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--cp-primary,#10B981)] hover:opacity-90 text-xs font-semibold text-white"
            >
              <Plus size={14} /> New Funnel
            </button>
          )
        }
      />

      {/* Tabs */}
      <div className="flex items-center gap-1.5 border-b border-[var(--cp-border,#222)] pb-2">
        <button
          type="button"
          onClick={() => setActiveTab('funnels')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold ${
            activeTab === 'funnels'
              ? 'bg-[var(--cp-primary,#10B981)]/15 text-[#10B981] border border-[var(--cp-primary,#10B981)]/30'
              : 'text-[var(--cp-text-2,#999)] hover:text-white hover:bg-[var(--cp-surface-2,#1A1A1A)]'
          }`}
        >
          <LayoutTemplate size={14} /> Funnels &amp; Pages
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('domains')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold ${
            activeTab === 'domains'
              ? 'bg-[var(--cp-primary,#10B981)]/15 text-[#10B981] border border-[var(--cp-primary,#10B981)]/30'
              : 'text-[var(--cp-text-2,#999)] hover:text-white hover:bg-[var(--cp-surface-2,#1A1A1A)]'
          }`}
        >
          <Globe size={14} /> Custom Domains
        </button>
      </div>

      {activeTab === 'funnels' ? (
        <div className="space-y-4">
          <div className="flex items-center gap-1.5">
            {(['ALL', 'DRAFT', 'PUBLISHED', 'ARCHIVED'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => {
                  setStatusFilter(st)
                  setPage(1)
                }}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold ${
                  statusFilter === st
                    ? 'bg-neutral-800 text-white border border-neutral-600'
                    : 'text-[var(--cp-text-3,#888)] hover:text-white hover:bg-[var(--cp-surface-2,#1A1A1A)]'
                }`}
              >
                {st === 'ALL' ? 'All' : st}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-24 rounded-2xl bg-[var(--cp-surface,#141414)] animate-pulse"
                />
              ))}
            </div>
          ) : funnels.length === 0 ? (
            <CpEmptyState
              icon={<LayoutTemplate size={26} />}
              title="No funnels created yet"
              description="Create a landing page funnel, add multi-step blocks, publish, and connect a custom domain."
              action={
                canManageStaff && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingFunnel(null)
                      setFormOpen(true)
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--cp-primary,#10B981)] text-white text-xs font-semibold"
                  >
                    <Plus size={14} /> Create First Funnel
                  </button>
                )
              }
            />
          ) : (
            <div className="space-y-3">
              {funnels.map((f) => {
                const livePath = getLivePath(f.slug)
                return (
                  <div
                    key={f.id}
                    className="p-4 rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-bold text-white truncate">
                          {f.name}
                        </h3>
                        <CpStatusBadge status={f.status} />
                        <span className="text-[11px] font-mono text-[var(--cp-text-3,#888)]">
                          /{f.slug}
                        </span>
                      </div>
                      {f.description && (
                        <p className="text-xs text-[var(--cp-text-2,#AAA)] truncate">
                          {f.description}
                        </p>
                      )}
                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--cp-text-3,#777)]">
                        <span>{f.pages?.length ?? 0} page(s)</span>
                        <span>Created {formatRelativeTime(f.createdAt)}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          const fullUrl =
                            typeof window !== 'undefined'
                              ? `${window.location.origin}${livePath}`
                              : livePath
                          navigator.clipboard
                            .writeText(fullUrl)
                            .then(() => toast.success('Funnel URL copied'))
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] hover:bg-neutral-800 border border-[var(--cp-border,#222)] text-xs text-white"
                      >
                        <Copy size={12} /> Copy URL
                      </button>

                      {f.status === 'PUBLISHED' && (
                        <a
                          href={livePath}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] hover:bg-neutral-800 border border-[var(--cp-border,#222)] text-xs text-[#10B981]"
                        >
                          <ExternalLink size={12} /> Open Site
                        </a>
                      )}

                      <button
                        type="button"
                        onClick={() => setPagesModalFunnelId(f.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--cp-primary,#10B981)]/15 hover:bg-[var(--cp-primary,#10B981)]/25 border border-[var(--cp-primary,#10B981)]/30 text-[#10B981] text-xs font-semibold"
                      >
                        <Layers size={12} /> Manage Pages
                      </button>

                      {canManageStaff && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingFunnel(f)
                              setFormOpen(true)
                            }}
                            className="p-1.5 rounded-lg text-[var(--cp-text-2,#999)] hover:text-white hover:bg-[var(--cp-surface-2,#1A1A1A)]"
                            title="Edit settings"
                          >
                            <Edit3 size={14} />
                          </button>

                          {confirmDeleteId === f.id ? (
                            <button
                              type="button"
                              onClick={() => handleDelete(f.id)}
                              className="px-2 py-1 rounded bg-red-600 text-white text-[11px] font-semibold"
                            >
                              Confirm
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(f.id)}
                              className="p-1.5 rounded-lg text-red-400/80 hover:text-red-400 hover:bg-red-500/10"
                              title="Delete funnel"
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {meta && meta.totalPages > 1 && (
            <div className="flex items-center justify-between text-xs text-[var(--cp-text-3,#888)] pt-2">
              <span>
                Page {meta.page} of {meta.totalPages}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="p-1.5 rounded-lg hover:bg-[var(--cp-surface,#141414)] disabled:opacity-40"
                >
                  <ChevronLeft size={14} />
                </button>
                <button
                  type="button"
                  disabled={page >= meta.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="p-1.5 rounded-lg hover:bg-[var(--cp-surface,#141414)] disabled:opacity-40"
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <CustomDomainsPanel
          workspaceId={workspaceId}
          funnels={funnels}
          canManage={canManageStaff}
        />
      )}

      <FunnelFormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        funnel={editingFunnel}
        onSaved={loadFunnels}
      />

      <FunnelPagesModal
        open={Boolean(pagesModalFunnelId)}
        onOpenChange={(val) => {
          if (!val) setPagesModalFunnelId(null)
        }}
        funnelId={pagesModalFunnelId}
        canManage={canManageStaff}
        onUpdated={loadFunnels}
      />
    </div>
  )
}
