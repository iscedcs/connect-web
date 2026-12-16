'use client'

import { useEffect, useState } from 'react'
import {
  Clock,
  GitBranch,
  Globe,
  Play,
  Plus,
  ShieldCheck,
  Trash2,
  Zap,
} from 'lucide-react'
import { toast } from 'sonner'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import { useCpRole } from '@/hooks/cp/useCpRole'
import { Dialog } from '@/components/cp/shared/Dialog'
import {
  CONDITION_OPERATORS,
  WORKFLOW_ACTIONS,
  WORKFLOW_TRIGGERS,
} from './workflow-constants'
import type {
  CpStaffMember,
  CpWorkflow,
  CpWorkflowActionType,
  CpWorkflowConditionOperator,
  CpWorkflowStep,
  CpWorkflowStepType,
  CpWorkflowTriggerType,
} from '@/lib/types/cp'

interface LookupPipeline {
  id: string
  name: string
  stages: Array<{ id: string; name: string }>
}

interface LookupTag {
  id: string
  name: string
  color: string
}

interface WorkflowBuilderModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  workflow?: CpWorkflow | null
  onSaved: () => void
}

const STEP_TYPE_META: Record<
  CpWorkflowStepType,
  { label: string; badgeCls: string; icon: any }
> = {
  ACTION: {
    label: 'Action',
    badgeCls: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
    icon: Zap,
  },
  DELAY: {
    label: 'Delay',
    badgeCls: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
    icon: Clock,
  },
  CONDITION_IF_ELSE: {
    label: 'If / Else',
    badgeCls: 'bg-purple-500/15 text-purple-400 border-purple-500/30',
    icon: GitBranch,
  },
  WEBHOOK: {
    label: 'Webhook',
    badgeCls: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
    icon: Globe,
  },
}

const DELAY_UNITS = [
  { key: 'delayMinutes', label: 'Minutes' },
  { key: 'delayHours', label: 'Hours' },
  { key: 'delayDays', label: 'Days' },
  { key: 'delaySeconds', label: 'Seconds' },
] as const

type DelayUnitKey = (typeof DELAY_UNITS)[number]['key']

function extractDelayUnitAndValue(config: Record<string, unknown>): {
  unit: DelayUnitKey
  amount: string
} {
  for (const u of DELAY_UNITS) {
    if (config[u.key] !== undefined && config[u.key] !== null) {
      return { unit: u.key, amount: String(config[u.key]) }
    }
  }
  return { unit: 'delayHours', amount: '1' }
}

export function WorkflowBuilderModal({
  open,
  onOpenChange,
  workflow,
  onSaved,
}: WorkflowBuilderModalProps) {
  const { canManageStaff } = useCpRole()
  const readOnly = !canManageStaff
  const isEdit = Boolean(workflow)

  const [staffList, setStaffList] = useState<CpStaffMember[]>([])
  const [pipelines, setPipelines] = useState<LookupPipeline[]>([])
  const [tags, setTags] = useState<LookupTag[]>([])

  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [triggerType, setTriggerType] =
    useState<CpWorkflowTriggerType>('LEAD_CREATED')
  const [allowReEntry, setAllowReEntry] = useState(false)
  const [entryStepKey, setEntryStepKey] = useState('')
  const [steps, setSteps] = useState<CpWorkflowStep[]>([])
  const [selectedKey, setSelectedKey] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    Promise.all([
      cpApi.get<any>(URLS.staffs.staff).catch(() => ({ data: [] })),
      cpApi.get<any>('/api/cp/pipelines').catch(() => ({ data: [] })),
      cpApi.get<any>('/api/cp/tags').catch(() => ({ data: [] })),
    ]).then(([staffRes, pipeRes, tagRes]) => {
      const sList: CpStaffMember[] = Array.isArray(staffRes.data)
        ? staffRes.data
        : staffRes.data?.data ?? staffRes.data?.staff ?? []
      const pList: LookupPipeline[] = Array.isArray(pipeRes.data)
        ? pipeRes.data
        : pipeRes.data?.pipelines ?? pipeRes.data?.data ?? []
      const tList: LookupTag[] = Array.isArray(tagRes.data)
        ? tagRes.data
        : tagRes.data?.tags ?? tagRes.data?.data ?? []
      setStaffList(sList)
      setPipelines(pList)
      setTags(tList)
    })
  }, [open])

  useEffect(() => {
    if (!open) return
    if (workflow) {
      setName(workflow.name || '')
      setDescription(workflow.description || '')
      setTriggerType(workflow.triggerType || 'LEAD_CREATED')
      setAllowReEntry(Boolean(workflow.allowReEntry))
      const loadedSteps: CpWorkflowStep[] = (workflow.steps || []).map((s) => ({
        ...s,
        config:
          s.config && typeof s.config === 'object' ? { ...s.config } : {},
      }))
      setSteps(loadedSteps)
      setEntryStepKey(workflow.entryStepKey || loadedSteps[0]?.clientKey || '')
      setSelectedKey(loadedSteps[0]?.clientKey || null)
    } else {
      setName('')
      setDescription('')
      setTriggerType('LEAD_CREATED')
      setAllowReEntry(false)
      setSteps([])
      setEntryStepKey('')
      setSelectedKey(null)
    }
  }, [open, workflow])

  function generateClientKey(prefix: string): string {
    const existing = new Set(steps.map((s) => s.clientKey))
    let idx = steps.length + 1
    while (existing.has(`${prefix}_${idx}`)) {
      idx += 1
    }
    return `${prefix}_${idx}`
  }

  function handleAddStep(type: CpWorkflowStepType) {
    if (readOnly) return
    const key = generateClientKey(
      type === 'CONDITION_IF_ELSE' ? 'cond' : type.toLowerCase(),
    )
    const defaultConfig: Record<string, unknown> =
      type === 'DELAY'
        ? { delayHours: 1 }
        : type === 'CONDITION_IF_ELSE'
          ? { operator: 'EXISTS', field: 'entity.email' }
          : type === 'WEBHOOK'
            ? { url: 'https://' }
            : { subject: 'Welcome to {{workspace.name}}', body: 'Hello {{entity.name}},' }

    const newStep: CpWorkflowStep = {
      clientKey: key,
      name:
        type === 'ACTION'
          ? 'Send Email'
          : type === 'DELAY'
            ? 'Wait 1 Hour'
            : type === 'CONDITION_IF_ELSE'
              ? 'Check Condition'
              : 'Outgoing Webhook',
      type,
      actionType: type === 'ACTION' ? 'SEND_EMAIL' : null,
      config: defaultConfig,
      nextStepKey: null,
      trueStepKey: null,
      falseStepKey: null,
      positionX: 0,
      positionY: steps.length * 120,
    }

    setSteps((prev) => {
      if (prev.length === 0) {
        return [newStep]
      }
      // Chain previous last non-branching leaf step to the newly added step for convenience
      const nextSteps = [...prev]
      const last = nextSteps[nextSteps.length - 1]
      if (
        last &&
        last.type !== 'CONDITION_IF_ELSE' &&
        !last.nextStepKey
      ) {
        nextSteps[nextSteps.length - 1] = { ...last, nextStepKey: key }
      }
      return [...nextSteps, newStep]
    })

    if (!entryStepKey) {
      setEntryStepKey(key)
    }
    setSelectedKey(key)
  }

  function updateStep(key: string, patch: Partial<CpWorkflowStep>) {
    setSteps((prev) =>
      prev.map((s) => (s.clientKey === key ? { ...s, ...patch } : s)),
    )
  }

  function updateStepConfig(key: string, patch: Record<string, unknown>) {
    setSteps((prev) =>
      prev.map((s) =>
        s.clientKey === key
          ? { ...s, config: { ...(s.config || {}), ...patch } }
          : s,
      ),
    )
  }

  function handleDeleteStep(key: string) {
    if (readOnly) return
    const remaining = steps
      .filter((s) => s.clientKey !== key)
      .map((s) => ({
        ...s,
        nextStepKey: s.nextStepKey === key ? null : s.nextStepKey,
        trueStepKey: s.trueStepKey === key ? null : s.trueStepKey,
        falseStepKey: s.falseStepKey === key ? null : s.falseStepKey,
      }))
    setSteps(remaining)
    if (entryStepKey === key) {
      setEntryStepKey(remaining[0]?.clientKey || '')
    }
    if (selectedKey === key) {
      setSelectedKey(remaining[0]?.clientKey || null)
    }
  }

  const selectedStep = steps.find((s) => s.clientKey === selectedKey) || null
  const allStages = pipelines.flatMap((p) =>
    p.stages.map((st) => ({
      id: st.id,
      label: `${p.name} → ${st.name}`,
    })),
  )

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (readOnly || !name.trim()) return

    setSaving(true)
    try {
      const sanitizedSteps = steps.map((s) => ({
        clientKey: s.clientKey,
        name: s.name.trim() || s.clientKey,
        type: s.type,
        actionType: s.type === 'ACTION' ? s.actionType || 'SEND_EMAIL' : null,
        config: s.config || {},
        nextStepKey: s.type !== 'CONDITION_IF_ELSE' ? s.nextStepKey || null : null,
        trueStepKey: s.type === 'CONDITION_IF_ELSE' ? s.trueStepKey || null : null,
        falseStepKey: s.type === 'CONDITION_IF_ELSE' ? s.falseStepKey || null : null,
        positionX: s.positionX ?? 0,
        positionY: s.positionY ?? 0,
      }))

      const payload = {
        name: name.trim(),
        description: description.trim() || undefined,
        triggerType,
        allowReEntry,
        entryStepKey: entryStepKey || sanitizedSteps[0]?.clientKey || null,
        steps: sanitizedSteps,
      }

      if (isEdit && workflow) {
        await cpApi.patch(
          URLS.workflows.update.replace('{workflowId}', workflow.id),
          payload,
        )
        toast.success('Workflow updated')
      } else {
        await cpApi.post(URLS.workflows.create, payload)
        toast.success('Workflow draft created')
      }
      onOpenChange(false)
      onSaved()
    } catch (err: any) {
      toast.error(err.message || 'Failed to save workflow')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={
        readOnly
          ? `Workflow · ${workflow?.name || ''}`
          : isEdit
            ? `Edit Workflow · ${workflow?.name || ''}`
            : 'Create Visual Workflow'
      }
      description="Configure trigger, DAG steps (actions, delays, if/else branches, webhooks), and entry node"
      className="max-w-5xl"
    >
      <form onSubmit={handleSave} className="space-y-5">
        {/* Top Metadata */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 p-3.5 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#262626)]">
          <div className="sm:col-span-5">
            <label className="block text-[11px] font-semibold text-[var(--cp-text-2,#AAA)] mb-1">
              Workflow Name *
            </label>
            <input
              type="text"
              required
              disabled={readOnly}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Speed-to-Lead Welcome Flow"
              className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-white outline-none"
            />
          </div>

          <div className="sm:col-span-4">
            <label className="block text-[11px] font-semibold text-[var(--cp-text-2,#AAA)] mb-1">
              Trigger Event *
            </label>
            <select
              disabled={readOnly}
              value={triggerType}
              onChange={(e) =>
                setTriggerType(e.target.value as CpWorkflowTriggerType)
              }
              className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-white outline-none"
            >
              {WORKFLOW_TRIGGERS.map((t) => (
                <option key={t.value} value={t.value}>
                  [{t.category}] {t.label}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-3">
            <label className="block text-[11px] font-semibold text-[var(--cp-text-2,#AAA)] mb-1">
              Entry Step
            </label>
            <select
              disabled={readOnly || steps.length === 0}
              value={entryStepKey}
              onChange={(e) => setEntryStepKey(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-white outline-none"
            >
              <option value="">None</option>
              {steps.map((s) => (
                <option key={s.clientKey} value={s.clientKey}>
                  {s.name} ({s.clientKey})
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-8">
            <input
              type="text"
              disabled={readOnly}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Description (optional)..."
              className="w-full px-3 py-1.5 text-xs rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-white outline-none"
            />
          </div>

          <div className="sm:col-span-4 flex items-center">
            <label className="flex items-center gap-2 text-xs text-[var(--cp-text-2,#CCC)] cursor-pointer">
              <input
                type="checkbox"
                disabled={readOnly}
                checked={allowReEntry}
                onChange={(e) => setAllowReEntry(e.target.checked)}
              />
              <span>Allow entity re-entry</span>
            </label>
          </div>
        </div>

        {/* 2-Column DAG Builder */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left: Step Graph List */}
          <div className="lg:col-span-5 space-y-3">
            {!readOnly && (
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => handleAddStep('ACTION')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold rounded-lg bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/25"
                >
                  <Plus size={12} />
                  <span>Action</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleAddStep('DELAY')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold rounded-lg bg-amber-500/15 text-amber-300 border border-amber-500/30 hover:bg-amber-500/25"
                >
                  <Plus size={12} />
                  <span>Delay</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleAddStep('CONDITION_IF_ELSE')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold rounded-lg bg-purple-500/15 text-purple-300 border border-purple-500/30 hover:bg-purple-500/25"
                >
                  <Plus size={12} />
                  <span>If / Else</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleAddStep('WEBHOOK')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold rounded-lg bg-blue-500/15 text-blue-300 border border-blue-500/30 hover:bg-blue-500/25"
                >
                  <Plus size={12} />
                  <span>Webhook</span>
                </button>
              </div>
            )}

            <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
              {steps.length === 0 ? (
                <div className="p-6 text-center text-xs text-[var(--cp-text-3,#666)] rounded-xl border border-dashed border-[var(--cp-border,#333)]">
                  Add an Action, Delay, If/Else branch, or Webhook step to start building the DAG.
                </div>
              ) : (
                steps.map((step) => {
                  const meta = STEP_TYPE_META[step.type]
                  const Icon = meta.icon
                  const isSelected = step.clientKey === selectedKey
                  const isEntry = step.clientKey === entryStepKey
                  return (
                    <div
                      key={step.clientKey}
                      onClick={() => setSelectedKey(step.clientKey)}
                      className={`p-3 rounded-xl border cursor-pointer transition-colors space-y-1.5 ${
                        isSelected
                          ? 'bg-[var(--cp-surface-2,#1A1A1A)] border-[var(--cp-primary,#10B981)]'
                          : 'bg-[var(--cp-surface-2,#1A1A1A)]/60 border-[var(--cp-border,#262626)] hover:border-[#444]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${meta.badgeCls}`}
                          >
                            <Icon size={10} />
                            {meta.label}
                          </span>
                          {isEntry && (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-bold bg-white/10 text-white">
                              <Play size={8} /> ENTRY
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] font-mono text-[var(--cp-text-3,#666)]">
                          {step.clientKey}
                        </span>
                      </div>

                      <p className="text-xs font-bold text-white truncate">
                        {step.name}
                      </p>

                      <div className="text-[10px] text-[var(--cp-text-3,#888)] flex flex-wrap gap-2">
                        {step.type === 'ACTION' && step.actionType && (
                          <span>{step.actionType}</span>
                        )}
                        {step.type === 'CONDITION_IF_ELSE' ? (
                          <>
                            <span className="text-emerald-400">
                              TRUE → {step.trueStepKey || 'End'}
                            </span>
                            <span className="text-red-400">
                              FALSE → {step.falseStepKey || 'End'}
                            </span>
                          </>
                        ) : (
                          <span>Next → {step.nextStepKey || 'End'}</span>
                        )}
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </div>

          {/* Right: Selected Step Inspector */}
          <div className="lg:col-span-7 p-4 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#262626)]">
            {!selectedStep ? (
              <div className="h-full min-h-[260px] flex items-center justify-center text-xs text-[var(--cp-text-3,#666)]">
                Select a step on the left to configure it.
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--cp-border,#2A2A2A)]">
                  <div>
                    <p className="text-xs font-bold text-white">
                      Configure Step
                    </p>
                    <p className="text-[10px] font-mono text-[var(--cp-text-3,#777)]">
                      Key: {selectedStep.clientKey} · Type: {selectedStep.type}
                    </p>
                  </div>
                  {!readOnly && (
                    <div className="flex items-center gap-2">
                      {entryStepKey !== selectedStep.clientKey && (
                        <button
                          type="button"
                          onClick={() =>
                            setEntryStepKey(selectedStep.clientKey)
                          }
                          className="px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-white hover:bg-white/10"
                        >
                          Set as Entry
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDeleteStep(selectedStep.clientKey)}
                        className="p-1.5 rounded-lg text-[var(--cp-text-3,#777)] hover:text-red-400 hover:bg-red-500/10"
                        title="Delete step"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[var(--cp-text-2,#AAA)] mb-1">
                    Step Name *
                  </label>
                  <input
                    type="text"
                    disabled={readOnly}
                    value={selectedStep.name}
                    onChange={(e) =>
                      updateStep(selectedStep.clientKey, {
                        name: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-white"
                  />
                </div>

                {/* ACTION config */}
                {selectedStep.type === 'ACTION' && (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-[var(--cp-text-2,#AAA)] mb-1">
                        Action Type
                      </label>
                      <select
                        disabled={readOnly}
                        value={selectedStep.actionType || 'SEND_EMAIL'}
                        onChange={(e) =>
                          updateStep(selectedStep.clientKey, {
                            actionType: e.target.value as CpWorkflowActionType,
                            config: {},
                          })
                        }
                        className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-white"
                      >
                        {WORKFLOW_ACTIONS.map((a) => (
                          <option key={a.value} value={a.value}>
                            {a.label} — {a.description}
                          </option>
                        ))}
                      </select>
                    </div>

                    {selectedStep.actionType === 'SEND_EMAIL' && (
                      <>
                        <input
                          type="text"
                          disabled={readOnly}
                          value={String(selectedStep.config.to ?? '')}
                          onChange={(e) =>
                            updateStepConfig(selectedStep.clientKey, {
                              to: e.target.value,
                            })
                          }
                          placeholder="To email (optional — defaults to entity email)"
                          className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-white"
                        />
                        <input
                          type="text"
                          disabled={readOnly}
                          value={String(selectedStep.config.subject ?? '')}
                          onChange={(e) =>
                            updateStepConfig(selectedStep.clientKey, {
                              subject: e.target.value,
                            })
                          }
                          placeholder="Subject (supports {{entity.name}}, {{workspace.name}})"
                          className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-white"
                        />
                        <textarea
                          rows={3}
                          disabled={readOnly}
                          value={String(selectedStep.config.body ?? '')}
                          onChange={(e) =>
                            updateStepConfig(selectedStep.clientKey, {
                              body: e.target.value,
                            })
                          }
                          placeholder="Email body..."
                          className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-white"
                        />
                      </>
                    )}

                    {selectedStep.actionType === 'SEND_NOTIFICATION' && (
                      <>
                        <select
                          disabled={readOnly}
                          value={String(selectedStep.config.staffId ?? '')}
                          onChange={(e) =>
                            updateStepConfig(selectedStep.clientKey, {
                              staffId: e.target.value || undefined,
                            })
                          }
                          className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-white"
                        >
                          <option value="">Assigned Staff (auto-resolve)</option>
                          {staffList.map((st) => (
                            <option key={st.id} value={st.id}>
                              {st.name || st.email}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          disabled={readOnly}
                          value={String(selectedStep.config.title ?? '')}
                          onChange={(e) =>
                            updateStepConfig(selectedStep.clientKey, {
                              title: e.target.value,
                            })
                          }
                          placeholder="Notification title"
                          className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-white"
                        />
                        <textarea
                          rows={2}
                          disabled={readOnly}
                          value={String(selectedStep.config.message ?? '')}
                          onChange={(e) =>
                            updateStepConfig(selectedStep.clientKey, {
                              message: e.target.value,
                            })
                          }
                          placeholder="Notification message (supports {{entity.name}})"
                          className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-white"
                        />
                      </>
                    )}

                    {selectedStep.actionType === 'ASSIGN_STAFF' && (
                      <select
                        disabled={readOnly}
                        value={String(selectedStep.config.staffId ?? '')}
                        onChange={(e) =>
                          updateStepConfig(selectedStep.clientKey, {
                            staffId: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-white"
                      >
                        <option value="">Select staff member *</option>
                        {staffList.map((st) => (
                          <option key={st.id} value={st.id}>
                            {st.name || st.email}
                          </option>
                        ))}
                      </select>
                    )}

                    {selectedStep.actionType === 'MOVE_PIPELINE_STAGE' && (
                      <select
                        disabled={readOnly}
                        value={String(selectedStep.config.stageId ?? '')}
                        onChange={(e) =>
                          updateStepConfig(selectedStep.clientKey, {
                            stageId: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-white"
                      >
                        <option value="">Select destination stage *</option>
                        {allStages.map((st) => (
                          <option key={st.id} value={st.id}>
                            {st.label}
                          </option>
                        ))}
                      </select>
                    )}

                    {(selectedStep.actionType === 'ADD_TAG' ||
                      selectedStep.actionType === 'REMOVE_TAG') && (
                      <div className="space-y-1.5">
                        <span className="block text-[11px] font-semibold text-[var(--cp-text-2,#AAA)]">
                          Select Tags *
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {tags.map((t) => {
                            const currentIds = Array.isArray(
                              selectedStep.config.tagIds,
                            )
                              ? (selectedStep.config.tagIds as string[])
                              : []
                            const active = currentIds.includes(t.id)
                            return (
                              <button
                                key={t.id}
                                type="button"
                                disabled={readOnly}
                                onClick={() => {
                                  const next = active
                                    ? currentIds.filter((id) => id !== t.id)
                                    : [...currentIds, t.id]
                                  updateStepConfig(selectedStep.clientKey, {
                                    tagIds: next,
                                  })
                                }}
                                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                                  active
                                    ? 'bg-[var(--cp-primary,#10B981)] border-[var(--cp-primary,#10B981)] text-white'
                                    : 'bg-[var(--cp-surface,#141414)] border-[var(--cp-border,#333)] text-[var(--cp-text-2,#AAA)]'
                                }`}
                              >
                                {t.name}
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    )}

                    {(selectedStep.actionType === 'SEND_SMS' ||
                      selectedStep.actionType === 'SEND_WHATSAPP') && (
                      <>
                        <input
                          type="text"
                          disabled={readOnly}
                          value={String(selectedStep.config.to ?? '')}
                          onChange={(e) =>
                            updateStepConfig(selectedStep.clientKey, {
                              to: e.target.value,
                            })
                          }
                          placeholder="Recipient phone (optional — defaults to contact phone)"
                          className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-white"
                        />
                        <textarea
                          rows={3}
                          disabled={readOnly}
                          value={String(selectedStep.config.message ?? '')}
                          onChange={(e) =>
                            updateStepConfig(selectedStep.clientKey, {
                              message: e.target.value,
                            })
                          }
                          placeholder="Message text..."
                          className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-white"
                        />
                      </>
                    )}

                    {selectedStep.actionType === 'REQUEST_REVIEW' && (
                      <>
                        <select
                          disabled={readOnly}
                          value={String(
                            selectedStep.config.channel ?? 'EMAIL',
                          )}
                          onChange={(e) =>
                            updateStepConfig(selectedStep.clientKey, {
                              channel: e.target.value,
                            })
                          }
                          className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-white"
                        >
                          <option value="EMAIL">Email</option>
                          <option value="SMS">SMS</option>
                          <option value="WHATSAPP">WhatsApp</option>
                        </select>
                        <input
                          type="url"
                          disabled={readOnly}
                          value={String(selectedStep.config.reviewUrl ?? '')}
                          onChange={(e) =>
                            updateStepConfig(selectedStep.clientKey, {
                              reviewUrl: e.target.value,
                            })
                          }
                          placeholder="Custom review URL (optional — uses active Reputation source)"
                          className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-white"
                        />
                        <textarea
                          rows={2}
                          disabled={readOnly}
                          value={String(selectedStep.config.message ?? '')}
                          onChange={(e) =>
                            updateStepConfig(selectedStep.clientKey, {
                              message: e.target.value,
                            })
                          }
                          placeholder="Review invite message (supports {{reviewUrl}})"
                          className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-white"
                        />
                      </>
                    )}
                  </div>
                )}

                {/* DELAY config */}
                {selectedStep.type === 'DELAY' && (() => {
                  const { unit, amount } = extractDelayUnitAndValue(
                    selectedStep.config,
                  )
                  return (
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-[var(--cp-text-2,#AAA)] mb-1">
                          Wait Duration *
                        </label>
                        <input
                          type="number"
                          min={1}
                          disabled={readOnly}
                          value={amount}
                          onChange={(e) => {
                            const val = Math.max(1, Number(e.target.value) || 1)
                            updateStep(selectedStep.clientKey, {
                              config: { [unit]: val },
                            })
                          }}
                          className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[var(--cp-text-2,#AAA)] mb-1">
                          Unit
                        </label>
                        <select
                          disabled={readOnly}
                          value={unit}
                          onChange={(e) => {
                            const nextUnit = e.target.value as DelayUnitKey
                            updateStep(selectedStep.clientKey, {
                              config: { [nextUnit]: Number(amount) || 1 },
                            })
                          }}
                          className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-white"
                        >
                          {DELAY_UNITS.map((u) => (
                            <option key={u.key} value={u.key}>
                              {u.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  )
                })()}

                {/* CONDITION_IF_ELSE config */}
                {selectedStep.type === 'CONDITION_IF_ELSE' && (() => {
                  const op = String(
                    selectedStep.config.operator ?? 'EXISTS',
                  ) as CpWorkflowConditionOperator
                  return (
                    <div className="space-y-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-[var(--cp-text-2,#AAA)] mb-1">
                          Condition Operator
                        </label>
                        <select
                          disabled={readOnly}
                          value={op}
                          onChange={(e) =>
                            updateStep(selectedStep.clientKey, {
                              config: {
                                operator: e.target.value,
                              },
                            })
                          }
                          className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-white"
                        >
                          {CONDITION_OPERATORS.map((o) => (
                            <option key={o.value} value={o.value}>
                              {o.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      {op === 'HAS_TAG' ? (
                        <select
                          disabled={readOnly}
                          value={String(selectedStep.config.tagId ?? '')}
                          onChange={(e) =>
                            updateStepConfig(selectedStep.clientKey, {
                              tagId: e.target.value,
                            })
                          }
                          className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-white"
                        >
                          <option value="">Select tag...</option>
                          {tags.map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.name}
                            </option>
                          ))}
                        </select>
                      ) : op === 'IN_STAGE' ? (
                        <select
                          disabled={readOnly}
                          value={String(selectedStep.config.stageId ?? '')}
                          onChange={(e) =>
                            updateStepConfig(selectedStep.clientKey, {
                              stageId: e.target.value,
                            })
                          }
                          className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-white"
                        >
                          <option value="">Select stage...</option>
                          {allStages.map((st) => (
                            <option key={st.id} value={st.id}>
                              {st.label}
                            </option>
                          ))}
                        </select>
                      ) : op === 'IN_PIPELINE' ? (
                        <select
                          disabled={readOnly}
                          value={String(selectedStep.config.pipelineId ?? '')}
                          onChange={(e) =>
                            updateStepConfig(selectedStep.clientKey, {
                              pipelineId: e.target.value,
                            })
                          }
                          className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-white"
                        >
                          <option value="">Select pipeline...</option>
                          {pipelines.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <input
                            type="text"
                            disabled={readOnly}
                            value={String(selectedStep.config.field ?? '')}
                            onChange={(e) =>
                              updateStepConfig(selectedStep.clientKey, {
                                field: e.target.value,
                              })
                            }
                            placeholder="Field path (e.g. lead.dealValue)"
                            className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-white"
                          />
                          {op !== 'EXISTS' && (
                            <input
                              type="text"
                              disabled={readOnly}
                              value={String(selectedStep.config.value ?? '')}
                              onChange={(e) =>
                                updateStepConfig(selectedStep.clientKey, {
                                  value: e.target.value,
                                })
                              }
                              placeholder="Expected value"
                              className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-white"
                            />
                          )}
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-[var(--cp-border,#2A2A2A)]">
                        <div>
                          <label className="block text-[11px] font-semibold text-emerald-400 mb-1">
                            If TRUE → Go to
                          </label>
                          <select
                            disabled={readOnly}
                            value={selectedStep.trueStepKey || ''}
                            onChange={(e) =>
                              updateStep(selectedStep.clientKey, {
                                trueStepKey: e.target.value || null,
                              })
                            }
                            className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-white"
                          >
                            <option value="">End workflow</option>
                            {steps
                              .filter((s) => s.clientKey !== selectedStep.clientKey)
                              .map((s) => (
                                <option key={s.clientKey} value={s.clientKey}>
                                  {s.name} ({s.clientKey})
                                </option>
                              ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-red-400 mb-1">
                            If FALSE → Go to
                          </label>
                          <select
                            disabled={readOnly}
                            value={selectedStep.falseStepKey || ''}
                            onChange={(e) =>
                              updateStep(selectedStep.clientKey, {
                                falseStepKey: e.target.value || null,
                              })
                            }
                            className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-white"
                          >
                            <option value="">End workflow</option>
                            {steps
                              .filter((s) => s.clientKey !== selectedStep.clientKey)
                              .map((s) => (
                                <option key={s.clientKey} value={s.clientKey}>
                                  {s.name} ({s.clientKey})
                                </option>
                              ))}
                          </select>
                        </div>
                      </div>
                    </div>
                  )
                })()}

                {/* WEBHOOK config */}
                {selectedStep.type === 'WEBHOOK' && (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-[var(--cp-text-2,#AAA)] mb-1">
                        Webhook URL (HTTPS) *
                      </label>
                      <input
                        type="url"
                        disabled={readOnly}
                        value={String(selectedStep.config.url ?? '')}
                        onChange={(e) =>
                          updateStepConfig(selectedStep.clientKey, {
                            url: e.target.value,
                          })
                        }
                        placeholder="https://hooks.example.com/lyncon"
                        className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-white"
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-[11px] font-semibold text-[var(--cp-text-2,#AAA)]">
                          HMAC Signing Secret (X-LYNCON-Signature)
                        </label>
                        {selectedStep.config.hasSigningSecret === true && (
                          <span className="inline-flex items-center gap-1 text-[10px] text-emerald-400">
                            <ShieldCheck size={11} /> Secret Saved
                          </span>
                        )}
                      </div>
                      <input
                        type="password"
                        disabled={readOnly}
                        value={String(selectedStep.config.signingSecret ?? '')}
                        onChange={(e) =>
                          updateStepConfig(selectedStep.clientKey, {
                            signingSecret: e.target.value,
                            clearSigningSecret: false,
                          })
                        }
                        placeholder={
                          selectedStep.config.hasSigningSecret
                            ? 'Leave blank to keep saved secret'
                            : 'Optional signing secret'
                        }
                        className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-white"
                      />
                      {selectedStep.config.hasSigningSecret === true && !readOnly && (
                        <label className="flex items-center gap-1.5 text-[11px] text-[var(--cp-text-3,#888)] mt-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={selectedStep.config.clearSigningSecret === true}
                            onChange={(e) =>
                              updateStepConfig(selectedStep.clientKey, {
                                clearSigningSecret: e.target.checked,
                              })
                            }
                          />
                          <span>Clear saved HMAC signing secret</span>
                        </label>
                      )}
                    </div>
                  </div>
                )}

                {/* Next Step selector for linear step types */}
                {selectedStep.type !== 'CONDITION_IF_ELSE' && (
                  <div className="pt-2 border-t border-[var(--cp-border,#2A2A2A)]">
                    <label className="block text-[11px] font-semibold text-[var(--cp-text-2,#AAA)] mb-1">
                      Next Step
                    </label>
                    <select
                      disabled={readOnly}
                      value={selectedStep.nextStepKey || ''}
                      onChange={(e) =>
                        updateStep(selectedStep.clientKey, {
                          nextStepKey: e.target.value || null,
                        })
                      }
                      className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-white"
                    >
                      <option value="">End workflow</option>
                      {steps
                        .filter((s) => s.clientKey !== selectedStep.clientKey)
                        .map((s) => (
                          <option key={s.clientKey} value={s.clientKey}>
                            {s.name} ({s.clientKey})
                          </option>
                        ))}
                    </select>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-[var(--cp-border,#222)]">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] text-[var(--cp-text-2,#AAA)]"
          >
            {readOnly ? 'Close' : 'Cancel'}
          </button>
          {!readOnly && (
            <button
              type="submit"
              disabled={saving || !name.trim()}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-[var(--cp-primary,#10B981)] text-white hover:opacity-90 disabled:opacity-50"
            >
              {saving
                ? 'Saving...'
                : isEdit
                  ? 'Save Workflow'
                  : 'Create Draft'}
            </button>
          )}
        </div>
      </form>
    </Dialog>
  )
}
