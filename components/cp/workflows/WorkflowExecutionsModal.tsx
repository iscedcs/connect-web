'use client'

import { useCallback, useEffect, useState } from 'react'
import { RefreshCw, XCircle } from 'lucide-react'
import { toast } from 'sonner'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import { useCpRole } from '@/hooks/cp/useCpRole'
import { Dialog } from '@/components/cp/shared/Dialog'
import { CpStatusBadge } from '@/components/cp/shared/CpStatusBadge'
import type {
  CpWorkflow,
  CpWorkflowExecution,
  CpWorkflowExecutionStatus,
} from '@/lib/types/cp'

interface WorkflowExecutionsModalProps {
  workflow: CpWorkflow | null
  onOpenChange: (open: boolean) => void
}

export function WorkflowExecutionsModal({
  workflow,
  onOpenChange,
}: WorkflowExecutionsModalProps) {
  const { canManageStaff } = useCpRole()
  const [executions, setExecutions] = useState<CpWorkflowExecution[]>([])
  const [statusFilter, setStatusFilter] = useState<
    'ALL' | CpWorkflowExecutionStatus
  >('ALL')
  const [loading, setLoading] = useState(false)
  const [selectedExec, setSelectedExec] = useState<CpWorkflowExecution | null>(
    null,
  )
  const [loadingDetail, setLoadingDetail] = useState(false)

  const loadExecutions = useCallback(async () => {
    if (!workflow) return
    setLoading(true)
    try {
      const qs = statusFilter !== 'ALL' ? `?status=${statusFilter}` : ''
      const res = await cpApi.get<any>(
        `${URLS.workflows.executions.replace('{workflowId}', workflow.id)}${qs}`,
      )
      const list: CpWorkflowExecution[] = Array.isArray(res.data)
        ? res.data
        : res.data?.data ?? []
      setExecutions(list)
    } catch (err: any) {
      toast.error(err.message || 'Failed to load executions')
    } finally {
      setLoading(false)
    }
  }, [workflow, statusFilter])

  useEffect(() => {
    if (workflow) {
      setSelectedExec(null)
      loadExecutions()
    }
  }, [workflow, loadExecutions])

  async function loadDetail(executionId: string) {
    setLoadingDetail(true)
    try {
      const res = await cpApi.get<CpWorkflowExecution>(
        URLS.workflows.execution_one.replace('{executionId}', executionId),
      )
      setSelectedExec(res.data)
    } catch (err: any) {
      toast.error(err.message || 'Failed to load execution logs')
    } finally {
      setLoadingDetail(false)
    }
  }

  async function handleCancel(executionId: string) {
    try {
      await cpApi.patch(
        URLS.workflows.execution_cancel.replace('{executionId}', executionId),
      )
      toast.success('Execution cancelled')
      loadExecutions()
      if (selectedExec?.id === executionId) {
        loadDetail(executionId)
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to cancel execution')
    }
  }

  if (!workflow) return null

  return (
    <Dialog
      open={Boolean(workflow)}
      onOpenChange={onOpenChange}
      title={`Execution History · ${workflow.name}`}
      description="Inspect workflow runs, delay states, and step-by-step execution logs"
      className="max-w-4xl"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {(
              ['ALL', 'RUNNING', 'WAITING', 'COMPLETED', 'FAILED', 'CANCELLED'] as const
            ).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                  statusFilter === st
                    ? 'bg-[var(--cp-primary,#10B981)] text-white'
                    : 'bg-[var(--cp-surface-2,#1A1A1A)] text-[var(--cp-text-2,#AAA)] hover:text-white'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={loadExecutions}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-[var(--cp-text-2,#AAA)] hover:text-white"
          >
            <RefreshCw size={12} />
            <span>Refresh</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Executions list */}
          <div className="lg:col-span-5 space-y-2 max-h-96 overflow-y-auto">
            {loading ? (
              <p className="text-xs text-[var(--cp-text-3,#777)] py-8 text-center">
                Loading runs...
              </p>
            ) : executions.length === 0 ? (
              <p className="text-xs text-[var(--cp-text-3,#777)] py-8 text-center">
                No workflow runs found.
              </p>
            ) : (
              executions.map((ex) => (
                <div
                  key={ex.id}
                  onClick={() => loadDetail(ex.id)}
                  className={`p-3 rounded-xl border cursor-pointer space-y-1.5 transition-colors ${
                    selectedExec?.id === ex.id
                      ? 'bg-[var(--cp-surface-2,#1A1A1A)] border-[var(--cp-primary,#10B981)]'
                      : 'bg-[var(--cp-surface-2,#1A1A1A)]/60 border-[var(--cp-border,#262626)] hover:border-[#444]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <CpStatusBadge status={ex.status} />
                    <span className="text-[10px] text-[var(--cp-text-3,#777)]">
                      {new Date(ex.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-white">
                    v{ex.workflowVersion} · {ex.stepsExecuted} step(s)
                  </p>
                  {ex.resumeAt && ex.status === 'WAITING' && (
                    <p className="text-[10px] text-purple-300">
                      Resumes: {new Date(ex.resumeAt).toLocaleString()}
                    </p>
                  )}
                  {ex.errorMessage && (
                    <p className="text-[10px] text-red-400 truncate">
                      {ex.errorMessage}
                    </p>
                  )}
                  {canManageStaff &&
                    (ex.status === 'RUNNING' || ex.status === 'WAITING') && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          handleCancel(ex.id)
                        }}
                        className="inline-flex items-center gap-1 text-[10px] text-red-400 hover:underline pt-1"
                      >
                        <XCircle size={11} />
                        <span>Cancel run</span>
                      </button>
                    )}
                </div>
              ))
            )}
          </div>

          {/* Step logs detail */}
          <div className="lg:col-span-7 p-4 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#262626)] max-h-96 overflow-y-auto">
            {loadingDetail ? (
              <p className="text-xs text-[var(--cp-text-3,#777)] py-8 text-center">
                Loading step logs...
              </p>
            ) : !selectedExec ? (
              <p className="text-xs text-[var(--cp-text-3,#777)] py-8 text-center">
                Select an execution on the left to inspect its step-by-step logs.
              </p>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-[var(--cp-border,#2A2A2A)] pb-2">
                  <span className="text-xs font-bold text-white">
                    Step Logs ({selectedExec.logs?.length ?? 0})
                  </span>
                  <CpStatusBadge status={selectedExec.status} />
                </div>

                {(selectedExec.logs || []).length === 0 ? (
                  <p className="text-xs text-[var(--cp-text-3,#666)]">
                    No step logs recorded yet.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {(selectedExec.logs || []).map((log) => (
                      <div
                        key={log.id}
                        className="p-3 rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#262626)] space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-white">
                            {log.stepName}
                          </span>
                          <div className="flex items-center gap-1.5">
                            {log.branchTaken && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-purple-500/15 text-purple-300">
                                {log.branchTaken}
                              </span>
                            )}
                            <CpStatusBadge status={log.status} />
                          </div>
                        </div>
                        <p className="text-[10px] text-[var(--cp-text-3,#777)]">
                          {log.stepType} · {new Date(log.executedAt).toLocaleString()}
                        </p>
                        {log.errorMessage && (
                          <p className="text-[11px] text-red-400">
                            {log.errorMessage}
                          </p>
                        )}
                        {log.outputSummary && (
                          <pre className="p-2 rounded bg-black/40 text-[10px] font-mono text-[var(--cp-text-2,#AAA)] overflow-x-auto">
                            {JSON.stringify(log.outputSummary, null, 2)}
                          </pre>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </Dialog>
  )
}
