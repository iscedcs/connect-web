'use client'

import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import {
  ChevronLeft,
  ChevronRight,
  CopyPlus,
  Eye,
  Layers,
  Plus,
  ShieldAlert,
  Trash2,
  Upload,
} from 'lucide-react'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import { formatRelativeTime } from '@/lib/cp-utils'
import { useCpRole } from '@/hooks/cp/useCpRole'
import { useCpWorkspaceStore } from '@/stores/cp-workspace.store'
import { CpPageHeader } from '@/components/cp/shared/CpPageHeader'
import { CpEmptyState } from '@/components/cp/shared/CpEmptyState'
import {
  CreateSnapshotModal,
  ImportJsonSnapshotModal,
  ImportSnapshotModal,
  SnapshotDetailModal,
} from '@/components/cp/snapshots/SnapshotModals'
import { extractArray } from '@/components/cp/funnels/funnel-constants'
import type { CpPaginatedMeta, CpWorkspaceSnapshot } from '@/lib/types/cp'

export default function SnapshotsPage() {
  const { workspaceId } = useCpWorkspaceStore()
  const { isClient, canManageStaff } = useCpRole()

  const [snapshots, setSnapshots] = useState<CpWorkspaceSnapshot[]>([])
  const [meta, setMeta] = useState<CpPaginatedMeta | null>(null)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)

  const [createOpen, setCreateOpen] = useState(false)
  const [importJsonOpen, setImportJsonOpen] = useState(false)
  const [cloneTarget, setCloneTarget] = useState<CpWorkspaceSnapshot | null>(
    null,
  )
  const [inspectId, setInspectId] = useState<string | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  const loadSnapshots = useCallback(async () => {
    if (!workspaceId || isClient) return
    setLoading(true)
    try {
      const res = await cpApi.get<{
        data: CpWorkspaceSnapshot[]
        meta?: CpPaginatedMeta
      }>(URLS.snapshots.list, { params: { page, limit: 15 } })
      setSnapshots(extractArray<CpWorkspaceSnapshot>(res.data, ['data']))
      setMeta(res.data?.meta ?? null)
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to load snapshots',
      )
    } finally {
      setLoading(false)
    }
  }, [workspaceId, isClient, page])

  useEffect(() => {
    loadSnapshots()
  }, [loadSnapshots])

  async function handleDelete(snapshotId: string) {
    try {
      const url = URLS.snapshots.one.replace('{snapshotId}', snapshotId)
      await cpApi.delete(url)
      toast.success('Snapshot deleted')
      setConfirmDeleteId(null)
      loadSnapshots()
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to delete snapshot',
      )
    }
  }

  if (isClient) {
    return (
      <div className="p-4 lg:p-8 max-w-4xl mx-auto">
        <CpEmptyState
          icon={<ShieldAlert size={28} />}
          title="Staff Access Required"
          description="Workspace snapshots and cloning tools are reserved for workspace staff and administrators."
        />
      </div>
    )
  }

  return (
    <div className="p-4 lg:p-6 max-w-7xl mx-auto space-y-5">
      <CpPageHeader
        title="Workspace Snapshots"
        subtitle="Export and clone pipelines, tags, templates, surveys, workflows, and funnels across agency workspaces."
        rightAction={
          canManageStaff && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setImportJsonOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--cp-surface,#141414)] hover:bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs font-semibold text-white"
              >
                <Upload size={13} className="text-[#10B981]" />
                Import JSON
              </button>
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--cp-primary,#10B981)] hover:opacity-90 text-xs font-semibold text-white"
              >
                <Plus size={14} /> Export Snapshot
              </button>
            </div>
          )
        }
      />

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-24 rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] animate-pulse"
            />
          ))}
        </div>
      ) : snapshots.length === 0 ? (
        <CpEmptyState
          icon={<Layers size={26} />}
          title="No organization snapshots yet"
          description="Export your workspace configuration into a snapshot to clone into new client sub-accounts or agency workspaces."
          action={
            canManageStaff && (
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--cp-primary,#10B981)] text-white text-xs font-semibold"
              >
                <Plus size={14} /> Export First Snapshot
              </button>
            )
          }
        />
      ) : (
        <div className="space-y-3">
          {snapshots.map((snap) => (
            <div
              key={snap.id}
              className="p-4 rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-bold text-white truncate">
                    {snap.name}
                  </h3>
                  {snap.schemaVersion && (
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[var(--cp-surface-2,#1A1A1A)] text-[#10B981] border border-[var(--cp-border,#222)]">
                      v{snap.schemaVersion}
                    </span>
                  )}
                </div>
                {snap.description && (
                  <p className="text-xs text-[var(--cp-text-2,#AAA)] truncate">
                    {snap.description}
                  </p>
                )}
                <p className="text-[11px] text-[var(--cp-text-3,#777)]">
                  Created {formatRelativeTime(snap.createdAt)}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setInspectId(snap.id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] hover:bg-neutral-800 border border-[var(--cp-border,#222)] text-xs text-white"
                >
                  <Eye size={13} /> Inspect / JSON
                </button>

                {canManageStaff && (
                  <>
                    <button
                      type="button"
                      onClick={() => setCloneTarget(snap)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--cp-primary,#10B981)]/15 hover:bg-[var(--cp-primary,#10B981)]/25 border border-[var(--cp-primary,#10B981)]/30 text-[#10B981] text-xs font-semibold"
                    >
                      <CopyPlus size={13} /> Clone
                    </button>

                    {confirmDeleteId === snap.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleDelete(snap.id)}
                          className="px-2 py-1 rounded bg-red-600 text-white text-[11px] font-semibold"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1 rounded bg-neutral-700 text-neutral-200 text-[11px]"
                        >
                          No
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(snap.id)}
                        className="p-1.5 rounded-lg text-red-400/80 hover:text-red-400 hover:bg-red-500/10"
                        title="Delete snapshot"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          ))}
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

      <CreateSnapshotModal
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreated={loadSnapshots}
      />

      <ImportSnapshotModal
        open={Boolean(cloneTarget)}
        onOpenChange={(val) => {
          if (!val) setCloneTarget(null)
        }}
        snapshot={cloneTarget}
        currentWorkspaceId={workspaceId}
        onImported={loadSnapshots}
      />

      <ImportJsonSnapshotModal
        open={importJsonOpen}
        onOpenChange={setImportJsonOpen}
        onImported={loadSnapshots}
      />

      <SnapshotDetailModal
        open={Boolean(inspectId)}
        onOpenChange={(val) => {
          if (!val) setInspectId(null)
        }}
        snapshotId={inspectId}
      />
    </div>
  )
}
