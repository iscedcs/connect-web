'use client'

import { useCallback, useEffect, useState } from 'react'
import {
  GitBranch,
  History,
  Pause,
  Play,
  Plus,
  Search,
  Settings2,
  Trash2,
  Zap,
} from 'lucide-react'
import { toast } from 'sonner'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import { useCpWorkspaceStore } from '@/stores/cp-workspace.store'
import { useCpRole } from '@/hooks/cp/useCpRole'
import { CpPageHeader } from '@/components/cp/shared/CpPageHeader'
import { CpStatusBadge } from '@/components/cp/shared/CpStatusBadge'
import { WorkflowBuilderModal } from '@/components/cp/workflows/WorkflowBuilderModal'
import { WorkflowTestModal } from '@/components/cp/workflows/WorkflowTestModal'
import { WorkflowExecutionsModal } from '@/components/cp/workflows/WorkflowExecutionsModal'
import {
  WORKFLOW_TRIGGERS,
  formatTriggerLabel,
} from '@/components/cp/workflows/workflow-constants'
import type {
  CpWorkflow,
  CpWorkflowStatus,
  CpWorkflowTriggerType,
} from '@/lib/types/cp'

const STATUS_TABS: Array<'ALL' | CpWorkflowStatus> = [
  'ALL',
  'DRAFT',
  'ACTIVE',
  'PAUSED',
  'ARCHIVED',
]

export default function WorkflowsPage() {
  const { workspaceId } = useCpWorkspaceStore()
  const { isClient, canManageStaff } = useCpRole()

  const [workflows, setWorkflows] = useState<CpWorkflow[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'ALL' | CpWorkflowStatus>('ALL')
  const [triggerFilter, setTriggerFilter] = useState<'' | CpWorkflowTriggerType>('')

  const [showBuilder, setShowBuilder] = useState(false)
  const [builderWorkflow, setBuilderWorkflow] = useState<CpWorkflow | null>(null)
  const [testingWorkflow, setTestingWorkflow] = useState<CpWorkflow | null>(null)
  const [executionsWorkflow, setExecutionsWorkflow] = useState<CpWorkflow | null>(
    null,
  )

  const loadWorkflows = useCallback(async () => {
    if (!workspaceId || isClient) return
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (statusFilter !== 'ALL') params.set('status', statusFilter)
      if (triggerFilter) params.set('triggerType', triggerFilter)
      if (search.trim()) params.set('search', search.trim())
      const qs = params.toString()
      const res = await cpApi.get<any>(
        qs ? `${URLS.workflows.all}?${qs}` : URLS.workflows.all,
      )
      const list: CpWorkflow[] = Array.isArray(res.data)
        ? res.data
        : res.data?.data ?? res.data?.workflows ?? []
      setWorkflows(list)
    } catch (err: any) {
      toast.error(err.message || 'Failed to load workflows')
      setWorkflows([])
    } finally {
      setLoading(false)
    }
  }, [workspaceId, isClient, statusFilter, triggerFilter, search])

  useEffect(() => {
    loadWorkflows()
  }, [loadWorkflows])

  async function handleOpenBuilder(wf: CpWorkflow) {
    try {
      const res = await cpApi.get<CpWorkflow>(
        URLS.workflows.one.replace('{workflowId}', wf.id),
      )
      setBuilderWorkflow(res.data)
      setShowBuilder(true)
    } catch (err: any) {
      toast.error(err.message || 'Failed to load workflow steps')
    }
  }

  async function handleToggleStatus(wf: CpWorkflow) {
    const nextStatus: CpWorkflowStatus =
      wf.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE'
    try {
      await cpApi.patch(
        URLS.workflows.status.replace('{workflowId}', wf.id),
        { status: nextStatus },
      )
      toast.success(
        nextStatus === 'ACTIVE' ? 'Workflow activated' : 'Workflow paused',
      )
      loadWorkflows()
    } catch (err: any) {
      toast.error(err.message || 'Failed to update workflow status')
    }
  }

  async function handleDelete(wf: CpWorkflow) {
    if (!confirm(`Delete workflow "${wf.name}" and cancel active runs?`)) return
    try {
      await cpApi.delete(
        URLS.workflows.delete.replace('{workflowId}', wf.id),
      )
      toast.success('Workflow deleted')
      loadWorkflows()
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete workflow')
    }
  }

  if (isClient) {
    return (
      <div className="p-4 lg:p-8 max-w-4xl mx-auto">
        <div className="p-8 rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] text-center space-y-2">
          <h2 className="text-base font-bold text-white">Restricted Access</h2>
          <p className="text-xs text-[var(--cp-text-2,#888)]">
            Workflow automations are only available to workspace staff and admins.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-4 lg:p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <CpPageHeader
          title="Workflow Automations"
          subtitle="Build trigger-driven DAG automations for CRM follow-ups, delays, branches, and webhooks"
        />

        {canManageStaff && (
          <button
            type="button"
            onClick={() => {
              setBuilderWorkflow(null)
              setShowBuilder(true)
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-[var(--cp-primary,#10B981)] text-white hover:opacity-90 w-fit"
          >
            <Plus size={15} />
            <span>New Workflow</span>
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="p-4 rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1 sm:max-w-sm">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--cp-text-3,#666)]"
            />
            <input
              type="text"
              placeholder="Search workflows by name or description..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-white outline-none focus:border-[var(--cp-primary,#10B981)]"
            />
          </div>

          <select
            value={triggerFilter}
            onChange={(e) =>
              setTriggerFilter(e.target.value as '' | CpWorkflowTriggerType)
            }
            className="px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-white outline-none"
          >
            <option value="">All Triggers</option>
            {WORKFLOW_TRIGGERS.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap gap-1.5 pt-2 border-t border-[var(--cp-border,#222)]">
          {STATUS_TABS.map((st) => (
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

      {/* Workflows list */}
      {loading ? (
        <div className="p-10 text-center text-xs text-[var(--cp-text-3,#777)] rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)]">
          Loading workflows...
        </div>
      ) : workflows.length === 0 ? (
        <div className="p-10 text-center space-y-3 rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)]">
          <GitBranch
            size={28}
            className="mx-auto text-[var(--cp-primary,#10B981)] opacity-80"
          />
          <p className="text-sm font-bold text-white">No workflows found</p>
          <p className="text-xs text-[var(--cp-text-3,#777)] max-w-md mx-auto">
            Automate speed-to-lead emails, pipeline transitions, appointment follow-ups, and custom webhooks.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {workflows.map((wf) => (
            <div
              key={wf.id}
              className="p-5 rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-white truncate">
                      {wf.name}
                    </h3>
                    <span className="inline-flex items-center gap-1 text-[11px] text-[var(--cp-primary,#10B981)] mt-0.5">
                      <Zap size={11} />
                      {formatTriggerLabel(wf.triggerType)}
                    </span>
                  </div>
                  <CpStatusBadge status={wf.status} />
                </div>

                {wf.description && (
                  <p className="text-xs text-[var(--cp-text-2,#AAA)] line-clamp-2">
                    {wf.description}
                  </p>
                )}

                <div className="flex flex-wrap gap-3 text-[11px] text-[var(--cp-text-3,#888)] pt-1">
                  <span>v{wf.version}</span>
                  <span>· {wf._count?.steps ?? wf.steps?.length ?? 0} step(s)</span>
                  <span>· {wf._count?.executions ?? 0} run(s)</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--cp-border,#222)]">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleOpenBuilder(wf)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-white hover:bg-white/10"
                  >
                    <Settings2 size={12} />
                    <span>{canManageStaff ? 'Builder' : 'View'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setExecutionsWorkflow(wf)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-[var(--cp-text-2,#CCC)] hover:text-white"
                  >
                    <History size={12} />
                    <span>Runs</span>
                  </button>

                  {canManageStaff && (
                    <button
                      type="button"
                      onClick={() => setTestingWorkflow(wf)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-[var(--cp-text-2,#CCC)] hover:text-white"
                    >
                      <Play size={12} />
                      <span>Test</span>
                    </button>
                  )}
                </div>

                {canManageStaff && (
                  <div className="flex items-center gap-1.5">
                    {wf.status !== 'ARCHIVED' && (
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(wf)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold rounded-lg ${
                          wf.status === 'ACTIVE'
                            ? 'bg-amber-500/15 text-amber-300 hover:bg-amber-500/25'
                            : 'bg-[var(--cp-primary,#10B981)]/15 text-[var(--cp-primary,#10B981)] hover:bg-[var(--cp-primary,#10B981)]/25'
                        }`}
                      >
                        {wf.status === 'ACTIVE' ? (
                          <>
                            <Pause size={12} />
                            <span>Pause</span>
                          </>
                        ) : (
                          <>
                            <Play size={12} />
                            <span>Activate</span>
                          </>
                        )}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDelete(wf)}
                      className="p-1.5 rounded-lg text-[var(--cp-text-3,#666)] hover:text-red-400 hover:bg-red-500/10"
                      title="Delete Workflow"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <WorkflowBuilderModal
        open={showBuilder}
        onOpenChange={setShowBuilder}
        workflow={builderWorkflow}
        onSaved={loadWorkflows}
      />

      <WorkflowTestModal
        workflow={testingWorkflow}
        onOpenChange={(open) => !open && setTestingWorkflow(null)}
      />

      <WorkflowExecutionsModal
        workflow={executionsWorkflow}
        onOpenChange={(open) => !open && setExecutionsWorkflow(null)}
      />
    </div>
  )
}
