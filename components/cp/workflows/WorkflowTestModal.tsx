'use client'

import { useEffect, useState } from 'react'
import { Play } from 'lucide-react'
import { toast } from 'sonner'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import { Dialog } from '@/components/cp/shared/Dialog'
import { formatDelayLabel } from './workflow-constants'
import type {
  CpClient,
  CpLead,
  CpWorkflow,
  CpWorkflowTestResult,
} from '@/lib/types/cp'

interface WorkflowTestModalProps {
  workflow: CpWorkflow | null
  onOpenChange: (open: boolean) => void
}

export function WorkflowTestModal({
  workflow,
  onOpenChange,
}: WorkflowTestModalProps) {
  const [leads, setLeads] = useState<CpLead[]>([])
  const [clients, setClients] = useState<CpClient[]>([])
  const [dryRun, setDryRun] = useState(true)
  const [leadId, setLeadId] = useState('')
  const [clientId, setClientId] = useState('')
  const [payloadText, setPayloadText] = useState('{}')
  const [running, setRunning] = useState(false)
  const [result, setResult] = useState<CpWorkflowTestResult | null>(null)

  useEffect(() => {
    if (!workflow) return
    setResult(null)
    setLeadId('')
    setClientId('')
    setDryRun(true)
    setPayloadText('{}')
    Promise.all([
      cpApi.get<any>(URLS.leads.all).catch(() => ({ data: [] })),
      cpApi.get<any>(URLS.clients.all).catch(() => ({ data: [] })),
    ]).then(([lRes, cRes]) => {
      setLeads(
        Array.isArray(lRes.data)
          ? lRes.data
          : lRes.data?.data ?? lRes.data?.leads ?? [],
      )
      setClients(
        Array.isArray(cRes.data)
          ? cRes.data
          : cRes.data?.data ?? cRes.data?.clients ?? [],
      )
    })
  }, [workflow])

  if (!workflow) return null

  async function handleRunTest(e: React.FormEvent) {
    e.preventDefault()
    if (!workflow) return

    let samplePayload: Record<string, unknown> = {}
    if (payloadText.trim()) {
      try {
        samplePayload = JSON.parse(payloadText)
      } catch {
        toast.error('Sample payload must be valid JSON')
        return
      }
    }

    setRunning(true)
    try {
      const res = await cpApi.post<CpWorkflowTestResult>(
        URLS.workflows.test.replace('{workflowId}', workflow.id),
        {
          dryRun,
          leadId: leadId || undefined,
          clientId: clientId || undefined,
          samplePayload,
        },
      )
      setResult(res.data)
      toast.success(
        dryRun ? 'Dry-run trace complete' : 'Live test execution enqueued',
      )
    } catch (err: any) {
      toast.error(err.message || 'Workflow test failed')
    } finally {
      setRunning(false)
    }
  }

  return (
    <Dialog
      open={Boolean(workflow)}
      onOpenChange={onOpenChange}
      title={`Test Workflow · ${workflow.name}`}
      description="Simulate execution paths with a dry run or trigger a live test run"
      className="max-w-2xl"
    >
      <form onSubmit={handleRunTest} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[var(--cp-text-2,#AAA)] mb-1">
              Sample Lead (optional)
            </label>
            <select
              value={leadId}
              onChange={(e) => {
                setLeadId(e.target.value)
                if (e.target.value) setClientId('')
              }}
              className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-white"
            >
              <option value="">None</option>
              {leads.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name} {l.email ? `(${l.email})` : ''}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--cp-text-2,#AAA)] mb-1">
              Sample Client (optional)
            </label>
            <select
              value={clientId}
              onChange={(e) => {
                setClientId(e.target.value)
                if (e.target.value) setLeadId('')
              }}
              className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-white"
            >
              <option value="">None</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} {c.email ? `(${c.email})` : ''}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[var(--cp-text-2,#AAA)] mb-1">
            Sample Trigger Payload (JSON)
          </label>
          <textarea
            rows={3}
            value={payloadText}
            onChange={(e) => setPayloadText(e.target.value)}
            className="w-full px-3 py-2 text-xs font-mono rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-white"
          />
        </div>

        <label className="flex items-center gap-2 text-xs text-[var(--cp-text-2,#CCC)] cursor-pointer">
          <input
            type="checkbox"
            checked={dryRun}
            onChange={(e) => setDryRun(e.target.checked)}
          />
          <span>
            Dry run (simulate branch/step evaluation safely without sending emails, webhooks, or mutating CRM records)
          </span>
        </label>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={running}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-[var(--cp-primary,#10B981)] text-white hover:opacity-90 disabled:opacity-50"
          >
            <Play size={14} />
            <span>{running ? 'Running...' : dryRun ? 'Run Simulation' : 'Enqueue Test Run'}</span>
          </button>
        </div>

        {result && (
          <div className="p-4 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#2A2A2A)] space-y-3">
            {result.dryRun ? (
              <>
                <p className="text-xs font-bold text-white">
                  Simulated Trace ({result.stepsEvaluated ?? 0} step(s) evaluated)
                </p>
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {(result.trace || []).map((t, idx) => (
                    <div
                      key={`${t.stepKey}-${idx}`}
                      className="p-2.5 rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#262626)] text-xs flex items-center justify-between gap-2"
                    >
                      <div>
                        <p className="font-semibold text-white">
                          {idx + 1}. {t.stepName}
                        </p>
                        <p className="text-[10px] text-[var(--cp-text-3,#777)]">
                          {t.type}
                          {t.actionType ? ` · ${t.actionType}` : ''}
                          {t.operator ? ` · ${t.operator}` : ''}
                        </p>
                      </div>
                      {t.branchTaken && (
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            t.branchTaken === 'TRUE'
                              ? 'bg-emerald-500/15 text-emerald-400'
                              : 'bg-red-500/15 text-red-400'
                          }`}
                        >
                          {t.branchTaken}
                        </span>
                      )}
                      {typeof t.simulatedDelayMs === 'number' && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-400">
                          Wait {formatDelayLabel(t.simulatedDelayMs)}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <p className="text-xs text-[var(--cp-primary,#10B981)]">
                Live test execution enqueued
                {result.execution?.id ? ` (ID: ${result.execution.id})` : ''}. Check Execution History to view step logs.
              </p>
            )}
          </div>
        )}
      </form>
    </Dialog>
  )
}
