'use client'

import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import {
  Award,
  GitBranch,
  Layers,
  Plus,
  Settings,
  Trash2,
} from 'lucide-react'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import { Dialog } from '@/components/cp/shared/Dialog'
import { extractArray } from '@/components/cp/reputation/reputation-constants'
import type {
  CpSurveyConditionOperator,
  CpSurveyFieldDef,
  CpSurveyFieldType,
  CpSurveyForm,
  CpSurveyLogicRule,
  CpSurveyPageDef,
  CpSurveyScoreBand,
  CpSurveyScoreRule,
  CpSurveyStatus,
} from '@/lib/types/cp'
import {
  createStarterPages,
  SURVEY_FIELD_TYPES,
  SURVEY_LOGIC_OPERATORS,
} from './survey-constants'

interface PipelineItem {
  id: string
  name: string
  stages?: Array<{ id: string; name: string }>
}

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  survey: CpSurveyForm | null
  onSaved: () => void
}

type BuilderTab = 'general' | 'pages' | 'logic' | 'scoring'

export function SurveyBuilderModal({
  open,
  onOpenChange,
  survey,
  onSaved,
}: Props) {
  const [tab, setTab] = useState<BuilderTab>('general')
  const [pipelines, setPipelines] = useState<PipelineItem[]>([])

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [formType, setFormType] = useState<'SURVEY' | 'QUIZ'>('QUIZ')
  const [status, setStatus] = useState<CpSurveyStatus>('ACTIVE')
  const [isMultiStep, setIsMultiStep] = useState(true)
  const [isVisible, setIsVisible] = useState(true)
  const [defaultPipelineId, setDefaultPipelineId] = useState('')
  const [defaultStageId, setDefaultStageId] = useState('')

  const [pages, setPages] = useState<CpSurveyPageDef[]>([])
  const [logicRules, setLogicRules] = useState<CpSurveyLogicRule[]>([])
  const [scoreRules, setScoreRules] = useState<CpSurveyScoreRule[]>([])
  const [scoreBands, setScoreBands] = useState<CpSurveyScoreBand[]>([])
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    setTab('general')
    cpApi
      .get('/api/cp/pipelines')
      .then((res) =>
        setPipelines(extractArray<PipelineItem>(res.data, ['data', 'pipelines'])),
      )
      .catch(() => setPipelines([]))

    if (survey) {
      setTitle(survey.title)
      setDescription(survey.description || '')
      setFormType(
        (survey.form_type || survey.formType || 'SURVEY').toUpperCase() === 'QUIZ'
          ? 'QUIZ'
          : 'SURVEY',
      )
      setStatus(survey.status || 'ACTIVE')
      setIsMultiStep(survey.isMultiStep ?? true)
      setIsVisible(survey.is_visible ?? true)
      setDefaultPipelineId(survey.defaultPipelineId || '')
      setDefaultStageId(survey.defaultStageId || '')
      setPages(
        Array.isArray(survey.pages) && survey.pages.length > 0
          ? survey.pages
          : createStarterPages(),
      )
      setLogicRules(Array.isArray(survey.logicRules) ? survey.logicRules : [])
      setScoreRules(
        Array.isArray(survey.scoringRules?.rules)
          ? survey.scoringRules!.rules!
          : [],
      )
      setScoreBands(
        Array.isArray(survey.scoringRules?.bands)
          ? survey.scoringRules!.bands!
          : [],
      )
    } else {
      setTitle('')
      setDescription('')
      setFormType('QUIZ')
      setStatus('ACTIVE')
      setIsMultiStep(true)
      setIsVisible(true)
      setDefaultPipelineId('')
      setDefaultStageId('')
      setPages(createStarterPages())
      setLogicRules([])
      setScoreRules([])
      setScoreBands([
        { minScore: 0, tierName: 'Starter Tier', tagNames: ['Cold Lead'] },
      ])
    }
  }, [open, survey])

  const allFields = useMemo(() => {
    return pages.flatMap((p) => p.fields || [])
  }, [pages])

  const activePipeline = pipelines.find((p) => p.id === defaultPipelineId)
  const availableStages = activePipeline?.stages ?? []

  // Page & Field helpers
  function addPage() {
    const nextIdx = pages.length + 1
    setPages((prev) => [
      ...prev,
      {
        id: `page-${Date.now().toString(36)}`,
        title: `Step ${nextIdx}`,
        fields: [
          {
            key: `question_${nextIdx}`,
            label: `Question ${nextIdx}`,
            type: 'text',
            required: false,
          },
        ],
      },
    ])
  }

  function removePage(pageId: string) {
    if (pages.length <= 1) {
      toast.error('At least one page is required')
      return
    }
    setPages((prev) => prev.filter((p) => p.id !== pageId))
  }

  function updatePageTitle(pageId: string, nextTitle: string) {
    setPages((prev) =>
      prev.map((p) => (p.id === pageId ? { ...p, title: nextTitle } : p)),
    )
  }

  function addField(pageId: string) {
    setPages((prev) =>
      prev.map((p) => {
        if (p.id !== pageId) return p
        const idx = (p.fields?.length ?? 0) + 1
        return {
          ...p,
          fields: [
            ...(p.fields ?? []),
            {
              key: `field_${Date.now().toString(36)}_${idx}`,
              label: `New Question ${idx}`,
              type: 'text',
              required: false,
            },
          ],
        }
      }),
    )
  }

  function updateField(
    pageId: string,
    fieldIdx: number,
    patch: Partial<CpSurveyFieldDef>,
  ) {
    setPages((prev) =>
      prev.map((p) => {
        if (p.id !== pageId) return p
        const nextFields = [...(p.fields ?? [])]
        nextFields[fieldIdx] = { ...nextFields[fieldIdx], ...patch }
        return { ...p, fields: nextFields }
      }),
    )
  }

  function removeField(pageId: string, fieldIdx: number) {
    setPages((prev) =>
      prev.map((p) => {
        if (p.id !== pageId) return p
        return {
          ...p,
          fields: (p.fields ?? []).filter((_, i) => i !== fieldIdx),
        }
      }),
    )
  }

  // Logic helpers
  function addLogicRule() {
    setLogicRules((prev) => [
      ...prev,
      {
        id: `rule-${Date.now().toString(36)}`,
        fromPageId: pages[0]?.id || undefined,
        fieldKey: allFields[0]?.key || '',
        operator: 'EQUALS',
        value: '',
        action: 'JUMP_TO_PAGE',
        targetPageId: pages[1]?.id || pages[0]?.id || '',
      },
    ])
  }

  // Scoring helpers
  function addScoreRule() {
    setScoreRules((prev) => [
      ...prev,
      { fieldKey: allFields[0]?.key || '', equals: '', points: 10 },
    ])
  }

  function addScoreBand() {
    setScoreBands((prev) => [
      ...prev,
      { minScore: 20, tierName: 'Hot Lead', tagNames: ['Qualified'] },
    ])
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim()) {
      toast.error('Survey title is required')
      setTab('general')
      return
    }

    const sanitizedPages = pages.map((p) => ({
      id: p.id,
      title: p.title || 'Step',
      fields: (p.fields ?? []).filter((f) => f.key.trim() && f.label.trim()),
    }))
    const flatFields = sanitizedPages.flatMap((p) => p.fields)

    const payload = {
      title: title.trim(),
      description: description.trim() || undefined,
      formType,
      status,
      isMultiStep,
      isVisible,
      fields: flatFields,
      pages: sanitizedPages,
      logicRules: logicRules.filter((r) => r.fieldKey.trim()),
      scoringRules: {
        rules: scoreRules.filter((r) => r.fieldKey.trim()),
        bands: scoreBands.filter((b) => b.tierName.trim()),
      },
      defaultPipelineId: defaultPipelineId || undefined,
      defaultStageId: defaultStageId || undefined,
    }

    setSaving(true)
    try {
      if (survey) {
        const url = URLS.surveys.one.replace('{formId}', survey.id)
        await cpApi.patch(url, payload)
        toast.success('Survey updated')
      } else {
        await cpApi.post(URLS.surveys.create, payload)
        toast.success('Survey created')
      }
      onOpenChange(false)
      onSaved()
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to save survey',
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={survey ? `Edit "${survey.title}"` : 'Create Survey / Quiz Funnel'}
      description="Build multi-step questions, conditional skip/disqualify logic, and lead scoring bands."
      className="lg:max-w-4xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Builder Sub-Tabs */}
        <div className="flex items-center gap-1.5 border-b border-[var(--cp-border,#222)] pb-2 overflow-x-auto">
          {(
            [
              { id: 'general', label: 'General', icon: Settings },
              { id: 'pages', label: `Pages (${pages.length})`, icon: Layers },
              {
                id: 'logic',
                label: `Branching (${logicRules.length})`,
                icon: GitBranch,
              },
              {
                id: 'scoring',
                label: `Scoring (${scoreBands.length})`,
                icon: Award,
              },
            ] as const
          ).map((item) => {
            const Icon = item.icon
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
                  tab === item.id
                    ? 'bg-[var(--cp-primary,#10B981)]/15 text-[#10B981] border border-[var(--cp-primary,#10B981)]/30'
                    : 'text-[var(--cp-text-2,#999)] hover:text-white hover:bg-[var(--cp-surface-2,#1A1A1A)]'
                }`}
              >
                <Icon size={13} /> {item.label}
              </button>
            )
          })}
        </div>

        {/* Tab: General */}
        {tab === 'general' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
                  Title *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Wedding Package Qualifier Quiz"
                  className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
                  Type
                </label>
                <select
                  value={formType}
                  onChange={(e) =>
                    setFormType(e.target.value as 'SURVEY' | 'QUIZ')
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-sm text-white"
                >
                  <option value="QUIZ">QUIZ (Scored Funnel)</option>
                  <option value="SURVEY">SURVEY (Feedback / Intake)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
                Description
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Answer 4 quick questions for a tailored recommendation..."
                className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-white resize-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
                  Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as CpSurveyStatus)}
                  className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-white"
                >
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="INACTIVE">INACTIVE</option>
                </select>
              </div>

              {pipelines.length > 0 && (
                <>
                  <div>
                    <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
                      Default CRM Pipeline (optional)
                    </label>
                    <select
                      value={defaultPipelineId}
                      onChange={(e) => {
                        setDefaultPipelineId(e.target.value)
                        setDefaultStageId('')
                      }}
                      className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-white"
                    >
                      <option value="">-- None --</option>
                      {pipelines.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
                      Default Stage
                    </label>
                    <select
                      disabled={!defaultPipelineId}
                      value={defaultStageId}
                      onChange={(e) => setDefaultStageId(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-white disabled:opacity-40"
                    >
                      <option value="">-- None --</option>
                      {availableStages.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}
            </div>

            <div className="flex flex-wrap gap-5 pt-1">
              <label className="flex items-center gap-2 text-xs text-white cursor-pointer">
                <input
                  type="checkbox"
                  checked={isMultiStep}
                  onChange={(e) => setIsMultiStep(e.target.checked)}
                  className="rounded border-[var(--cp-border,#333)] text-[#10B981]"
                />
                Multi-step step-by-step wizard
              </label>
              <label className="flex items-center gap-2 text-xs text-white cursor-pointer">
                <input
                  type="checkbox"
                  checked={isVisible}
                  onChange={(e) => setIsVisible(e.target.checked)}
                  className="rounded border-[var(--cp-border,#333)] text-[#10B981]"
                />
                Publicly accessible link
              </label>
            </div>
          </div>
        )}

        {/* Tab: Pages & Questions */}
        {tab === 'pages' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-xs text-[var(--cp-text-3,#888)]">
                Organize survey questions across pages for conditional branching.
              </p>
              <button
                type="button"
                onClick={addPage}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[var(--cp-primary,#10B981)]/15 text-[#10B981] text-xs font-semibold border border-[var(--cp-primary,#10B981)]/30"
              >
                <Plus size={13} /> Add Page
              </button>
            </div>

            <div className="space-y-4">
              {pages.map((pg, pIdx) => (
                <div
                  key={pg.id}
                  className="p-3.5 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-1">
                      <span className="px-2 py-0.5 rounded bg-black/40 text-[10px] font-mono text-[var(--cp-text-3,#888)]">
                        #{pIdx + 1} ({pg.id})
                      </span>
                      <input
                        type="text"
                        value={pg.title || ''}
                        onChange={(e) => updatePageTitle(pg.id, e.target.value)}
                        placeholder="Page title"
                        className="flex-1 px-2.5 py-1 rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] text-xs font-semibold text-white"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => removePage(pg.id)}
                      className="p-1.5 rounded-lg text-red-400 hover:bg-red-500/10"
                      title="Remove page"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>

                  <div className="space-y-2">
                    {(pg.fields ?? []).map((field, fIdx) => (
                      <div
                        key={`${pg.id}-${fIdx}`}
                        className="p-2.5 rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] space-y-2"
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                          <input
                            type="text"
                            value={field.key}
                            onChange={(e) =>
                              updateField(pg.id, fIdx, { key: e.target.value })
                            }
                            placeholder="field_key"
                            className="sm:col-span-3 px-2 py-1.5 rounded bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-[11px] font-mono text-white"
                          />
                          <input
                            type="text"
                            value={field.label}
                            onChange={(e) =>
                              updateField(pg.id, fIdx, {
                                label: e.target.value,
                              })
                            }
                            placeholder="Question label"
                            className="sm:col-span-4 px-2 py-1.5 rounded bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-white"
                          />
                          <select
                            value={field.type}
                            onChange={(e) =>
                              updateField(pg.id, fIdx, {
                                type: e.target.value as CpSurveyFieldType,
                              })
                            }
                            className="sm:col-span-3 px-2 py-1.5 rounded bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-white"
                          >
                            {SURVEY_FIELD_TYPES.map((ft) => (
                              <option key={ft.value} value={ft.value}>
                                {ft.label}
                              </option>
                            ))}
                          </select>
                          <div className="sm:col-span-2 flex items-center justify-end gap-2">
                            <label className="flex items-center gap-1 text-[10px] text-[var(--cp-text-2,#AAA)]">
                              <input
                                type="checkbox"
                                checked={Boolean(field.required)}
                                onChange={(e) =>
                                  updateField(pg.id, fIdx, {
                                    required: e.target.checked,
                                  })
                                }
                              />
                              Req
                            </label>
                            <button
                              type="button"
                              onClick={() => removeField(pg.id, fIdx)}
                              className="p-1 text-red-400 hover:bg-red-500/10 rounded"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </div>

                        {(field.type === 'select' ||
                          field.type === 'radio' ||
                          field.type === 'checkbox') && (
                          <input
                            type="text"
                            value={(field.options ?? []).join(', ')}
                            onChange={(e) =>
                              updateField(pg.id, fIdx, {
                                options: e.target.value
                                  .split(',')
                                  .map((s) => s.trim())
                                  .filter(Boolean),
                              })
                            }
                            placeholder="Comma-separated options (e.g. Starter, Pro, Enterprise)"
                            className="w-full px-2.5 py-1.5 rounded bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-[11px] text-white"
                          />
                        )}
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => addField(pg.id)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#10B981] hover:underline"
                  >
                    <Plus size={12} /> Add Question to {pg.title || pg.id}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab: Conditional Logic */}
        {tab === 'logic' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs text-[var(--cp-text-3,#888)]">
                Evaluate respondent answers after each step to jump pages,
                disqualify, or end early.
              </p>
              <button
                type="button"
                onClick={addLogicRule}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[var(--cp-primary,#10B981)]/15 text-[#10B981] text-xs font-semibold border border-[var(--cp-primary,#10B981)]/30"
              >
                <Plus size={13} /> Add Logic Rule
              </button>
            </div>

            {logicRules.length === 0 ? (
              <p className="p-6 text-center text-xs text-[var(--cp-text-3,#777)] border border-dashed border-[var(--cp-border,#222)] rounded-xl">
                No branching rules yet. Without rules, respondents proceed
                linearly from page 1 to the last page.
              </p>
            ) : (
              <div className="space-y-2.5">
                {logicRules.map((rule, idx) => (
                  <div
                    key={rule.id || idx}
                    className="p-3 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
                  >
                    <select
                      value={rule.fromPageId || ''}
                      onChange={(e) =>
                        setLogicRules((prev) =>
                          prev.map((r, i) =>
                            i === idx
                              ? { ...r, fromPageId: e.target.value || undefined }
                              : r,
                          ),
                        )
                      }
                      className="sm:col-span-2 px-2 py-1.5 rounded bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] text-[11px] text-white"
                    >
                      <option value="">Any page</option>
                      {pages.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.title || p.id}
                        </option>
                      ))}
                    </select>

                    <select
                      value={rule.fieldKey}
                      onChange={(e) =>
                        setLogicRules((prev) =>
                          prev.map((r, i) =>
                            i === idx ? { ...r, fieldKey: e.target.value } : r,
                          ),
                        )
                      }
                      className="sm:col-span-2 px-2 py-1.5 rounded bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] text-[11px] font-mono text-white"
                    >
                      <option value="">Field...</option>
                      {allFields.map((f) => (
                        <option key={f.key} value={f.key}>
                          {f.key}
                        </option>
                      ))}
                    </select>

                    <select
                      value={rule.operator}
                      onChange={(e) =>
                        setLogicRules((prev) =>
                          prev.map((r, i) =>
                            i === idx
                              ? {
                                  ...r,
                                  operator: e.target
                                    .value as CpSurveyConditionOperator,
                                }
                              : r,
                          ),
                        )
                      }
                      className="sm:col-span-2 px-2 py-1.5 rounded bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] text-[11px] text-white"
                    >
                      {SURVEY_LOGIC_OPERATORS.map((op) => (
                        <option key={op.value} value={op.value}>
                          {op.label}
                        </option>
                      ))}
                    </select>

                    <input
                      type="text"
                      disabled={rule.operator === 'IS_ANSWERED'}
                      value={String(rule.value ?? '')}
                      onChange={(e) =>
                        setLogicRules((prev) =>
                          prev.map((r, i) =>
                            i === idx ? { ...r, value: e.target.value } : r,
                          ),
                        )
                      }
                      placeholder="Value"
                      className="sm:col-span-2 px-2 py-1.5 rounded bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] text-[11px] text-white disabled:opacity-40"
                    />

                    <select
                      value={rule.action}
                      onChange={(e) =>
                        setLogicRules((prev) =>
                          prev.map((r, i) =>
                            i === idx
                              ? {
                                  ...r,
                                  action: e.target.value as
                                    | 'JUMP_TO_PAGE'
                                    | 'DISQUALIFY'
                                    | 'END_SURVEY',
                                }
                              : r,
                          ),
                        )
                      }
                      className="sm:col-span-2 px-2 py-1.5 rounded bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] text-[11px] text-white"
                    >
                      <option value="JUMP_TO_PAGE">Jump to Page</option>
                      <option value="DISQUALIFY">Disqualify</option>
                      <option value="END_SURVEY">End Survey</option>
                    </select>

                    <div className="sm:col-span-2 flex items-center gap-1">
                      {rule.action === 'JUMP_TO_PAGE' ? (
                        <select
                          value={rule.targetPageId || ''}
                          onChange={(e) =>
                            setLogicRules((prev) =>
                              prev.map((r, i) =>
                                i === idx
                                  ? { ...r, targetPageId: e.target.value }
                                  : r,
                              ),
                            )
                          }
                          className="w-full px-2 py-1.5 rounded bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] text-[11px] text-white"
                        >
                          <option value="">Target...</option>
                          {pages.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.title || p.id}
                            </option>
                          ))}
                        </select>
                      ) : rule.action === 'DISQUALIFY' ? (
                        <input
                          type="text"
                          value={rule.reason || ''}
                          onChange={(e) =>
                            setLogicRules((prev) =>
                              prev.map((r, i) =>
                                i === idx
                                  ? { ...r, reason: e.target.value }
                                  : r,
                              ),
                            )
                          }
                          placeholder="Reason"
                          className="w-full px-2 py-1.5 rounded bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] text-[11px] text-white"
                        />
                      ) : null}

                      <button
                        type="button"
                        onClick={() =>
                          setLogicRules((prev) =>
                            prev.filter((_, i) => i !== idx),
                          )
                        }
                        className="p-1 text-red-400 hover:bg-red-500/10 rounded shrink-0"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab: Quiz Scoring & Tiers */}
        {tab === 'scoring' && (
          <div className="space-y-5">
            {/* Point Rules */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white">
                  Question Point Rules
                </span>
                <button
                  type="button"
                  onClick={addScoreRule}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--cp-primary,#10B981)]/15 text-[#10B981] text-[11px] font-semibold"
                >
                  <Plus size={12} /> Add Point Rule
                </button>
              </div>

              {scoreRules.map((rule, idx) => (
                <div
                  key={idx}
                  className="p-2.5 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
                >
                  <select
                    value={rule.fieldKey}
                    onChange={(e) =>
                      setScoreRules((prev) =>
                        prev.map((r, i) =>
                          i === idx ? { ...r, fieldKey: e.target.value } : r,
                        ),
                      )
                    }
                    className="sm:col-span-4 px-2 py-1.5 rounded bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] text-xs font-mono text-white"
                  >
                    <option value="">Select field...</option>
                    {allFields.map((f) => (
                      <option key={f.key} value={f.key}>
                        {f.key}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={String(rule.equals ?? '')}
                    onChange={(e) =>
                      setScoreRules((prev) =>
                        prev.map((r, i) =>
                          i === idx ? { ...r, equals: e.target.value } : r,
                        ),
                      )
                    }
                    placeholder="Answer equals (optional)"
                    className="sm:col-span-5 px-2.5 py-1.5 rounded bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] text-xs text-white"
                  />
                  <input
                    type="number"
                    value={rule.points}
                    onChange={(e) =>
                      setScoreRules((prev) =>
                        prev.map((r, i) =>
                          i === idx
                            ? { ...r, points: Number(e.target.value) || 0 }
                            : r,
                        ),
                      )
                    }
                    placeholder="Points"
                    className="sm:col-span-2 px-2 py-1.5 rounded bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setScoreRules((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="sm:col-span-1 p-1 text-red-400 hover:bg-red-500/10 rounded justify-self-end"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))}
            </div>

            {/* Score Bands */}
            <div className="space-y-2.5 pt-3 border-t border-[var(--cp-border,#222)]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white">
                  Score Tiers &amp; Auto-Tagging Bands
                </span>
                <button
                  type="button"
                  onClick={addScoreBand}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--cp-primary,#10B981)]/15 text-[#10B981] text-[11px] font-semibold"
                >
                  <Plus size={12} /> Add Tier Band
                </button>
              </div>

              {scoreBands.map((band, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] space-y-2"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                    <input
                      type="text"
                      value={band.tierName}
                      onChange={(e) =>
                        setScoreBands((prev) =>
                          prev.map((b, i) =>
                            i === idx ? { ...b, tierName: e.target.value } : b,
                          ),
                        )
                      }
                      placeholder="Tier Name (e.g. VIP Ready)"
                      className="sm:col-span-4 px-2.5 py-1.5 rounded bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] text-xs text-white"
                    />
                    <input
                      type="number"
                      value={band.minScore}
                      onChange={(e) =>
                        setScoreBands((prev) =>
                          prev.map((b, i) =>
                            i === idx
                              ? { ...b, minScore: Number(e.target.value) || 0 }
                              : b,
                          ),
                        )
                      }
                      placeholder="Min score"
                      className="sm:col-span-2 px-2 py-1.5 rounded bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] text-xs text-white"
                    />
                    <input
                      type="number"
                      value={band.maxScore ?? ''}
                      onChange={(e) =>
                        setScoreBands((prev) =>
                          prev.map((b, i) =>
                            i === idx
                              ? {
                                  ...b,
                                  maxScore:
                                    e.target.value === ''
                                      ? undefined
                                      : Number(e.target.value),
                                }
                              : b,
                          ),
                        )
                      }
                      placeholder="Max (opt)"
                      className="sm:col-span-2 px-2 py-1.5 rounded bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] text-xs text-white"
                    />
                    <input
                      type="text"
                      value={(band.tagNames ?? []).join(', ')}
                      onChange={(e) =>
                        setScoreBands((prev) =>
                          prev.map((b, i) =>
                            i === idx
                              ? {
                                  ...b,
                                  tagNames: e.target.value
                                    .split(',')
                                    .map((s) => s.trim())
                                    .filter(Boolean),
                                }
                              : b,
                          ),
                        )
                      }
                      placeholder="Auto Tags (comma-separated)"
                      className="sm:col-span-3 px-2.5 py-1.5 rounded bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] text-xs text-white"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setScoreBands((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="sm:col-span-1 p-1 text-red-400 hover:bg-red-500/10 rounded justify-self-end"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                  <input
                    type="url"
                    value={band.redirectUrl || ''}
                    onChange={(e) =>
                      setScoreBands((prev) =>
                        prev.map((b, i) =>
                          i === idx
                            ? { ...b, redirectUrl: e.target.value || undefined }
                            : b,
                        ),
                      )
                    }
                    placeholder="Optional Redirect URL on completion (e.g. https://...)"
                    className="w-full px-2.5 py-1.5 rounded bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] text-[11px] text-white"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-3 border-t border-[var(--cp-border,#222)]">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="px-4 py-2 rounded-lg text-xs font-medium text-[var(--cp-text-2,#AAA)] hover:bg-[var(--cp-surface-2,#1A1A1A)]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-lg bg-[var(--cp-primary,#10B981)] text-white text-xs font-semibold disabled:opacity-50"
          >
            {saving
              ? 'Saving...'
              : survey
                ? 'Save Survey'
                : 'Create Survey'}
          </button>
        </div>
      </form>
    </Dialog>
  )
}
