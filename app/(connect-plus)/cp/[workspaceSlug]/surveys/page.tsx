'use client'

import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import {
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Copy,
  Edit3,
  ExternalLink,
  Inbox,
  Plus,
  Search,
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
import { SurveyBuilderModal } from '@/components/cp/surveys/SurveyBuilderModal'
import { SurveySubmissionsModal } from '@/components/cp/surveys/SurveySubmissionsModal'
import { extractArray } from '@/components/cp/reputation/reputation-constants'
import type {
  CpPaginatedMeta,
  CpSurveyForm,
  CpSurveyStatus,
} from '@/lib/types/cp'

export default function SurveysPage() {
  const { workspaceId } = useCpWorkspaceStore()
  const { isClient, canManageStaff } = useCpRole()

  const [surveys, setSurveys] = useState<CpSurveyForm[]>([])
  const [meta, setMeta] = useState<CpPaginatedMeta | null>(null)
  const [page, setPage] = useState(1)
  const [statusFilter, setStatusFilter] = useState<'ALL' | CpSurveyStatus>('ALL')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)

  const [builderOpen, setBuilderOpen] = useState(false)
  const [editingSurvey, setEditingSurvey] = useState<CpSurveyForm | null>(null)
  const [submissionsSurvey, setSubmissionsSurvey] =
    useState<CpSurveyForm | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  const loadSurveys = useCallback(async () => {
    if (!workspaceId || isClient) return
    setLoading(true)
    try {
      const res = await cpApi.get<{
        data: CpSurveyForm[]
        meta?: CpPaginatedMeta
      }>(URLS.surveys.list, {
        params: {
          page,
          limit: 15,
          ...(statusFilter !== 'ALL' ? { status: statusFilter } : {}),
          ...(search.trim() ? { search: search.trim() } : {}),
        },
      })
      setSurveys(extractArray<CpSurveyForm>(res.data, ['data']))
      setMeta(res.data?.meta ?? null)
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to load surveys',
      )
    } finally {
      setLoading(false)
    }
  }, [workspaceId, isClient, page, statusFilter, search])

  useEffect(() => {
    loadSurveys()
  }, [loadSurveys])

  function getPublicUrl(formId: string): string {
    if (typeof window === 'undefined') return `/cp/public/surveys/${formId}`
    return `${window.location.origin}/cp/public/surveys/${formId}`
  }

  async function handleDelete(formId: string) {
    try {
      const url = URLS.surveys.one.replace('{formId}', formId)
      await cpApi.delete(url)
      toast.success('Survey deleted')
      setConfirmDeleteId(null)
      loadSurveys()
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to delete survey',
      )
    }
  }

  if (isClient) {
    return (
      <div className="p-4 lg:p-8 max-w-4xl mx-auto">
        <CpEmptyState
          icon={<ShieldAlert size={28} />}
          title="Staff Access Required"
          description="Conditional surveys and scored quiz funnels are restricted to workspace staff and administrators."
        />
      </div>
    )
  }

  return (
    <div className="p-4 lg:p-6 max-w-7xl mx-auto space-y-5">
      <CpPageHeader
        title="Conditional Surveys & Quiz Funnels"
        subtitle="Qualify leads with branching questions, automatic score bands, and CRM auto-tagging."
        rightAction={
          canManageStaff && (
            <button
              type="button"
              onClick={() => {
                setEditingSurvey(null)
                setBuilderOpen(true)
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--cp-primary,#10B981)] hover:opacity-90 text-xs font-semibold text-white"
            >
              <Plus size={14} /> New Survey / Quiz
            </button>
          )
        }
      />

      {/* Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          {(['ALL', 'ACTIVE', 'INACTIVE'] as const).map((st) => (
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

        <div className="relative w-full sm:w-64">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--cp-text-3,#666)]"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder="Search surveys & quizzes..."
            className="w-full pl-8 pr-3 py-2 rounded-xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] text-xs text-white focus:outline-none focus:border-[var(--cp-primary,#10B981)]"
          />
        </div>
      </div>

      {/* List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-24 rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] animate-pulse"
            />
          ))}
        </div>
      ) : surveys.length === 0 ? (
        <CpEmptyState
          icon={<ClipboardList size={26} />}
          title="No surveys or quiz funnels yet"
          description="Create a multi-step qualifier quiz or customer feedback survey with conditional logic and automatic CRM lead tagging."
          action={
            canManageStaff && (
              <button
                type="button"
                onClick={() => {
                  setEditingSurvey(null)
                  setBuilderOpen(true)
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--cp-primary,#10B981)] text-white text-xs font-semibold"
              >
                <Plus size={14} /> Create First Survey
              </button>
            )
          }
        />
      ) : (
        <div className="space-y-3">
          {surveys.map((sv) => {
            const typeLabel =
              (sv.form_type || sv.formType || 'SURVEY').toUpperCase() === 'QUIZ'
                ? 'QUIZ'
                : 'SURVEY'
            const pageCount = Array.isArray(sv.pages) ? sv.pages.length : 0
            const ruleCount = Array.isArray(sv.logicRules)
              ? sv.logicRules.length
              : 0
            const bandCount = Array.isArray(sv.scoringRules?.bands)
              ? sv.scoringRules!.bands!.length
              : 0

            return (
              <div
                key={sv.id}
                className="p-4 rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-bold text-white truncate">
                      {sv.title}
                    </h3>
                    <CpStatusBadge status={typeLabel} />
                    <CpStatusBadge status={sv.status} />
                  </div>
                  {sv.description && (
                    <p className="text-xs text-[var(--cp-text-2,#AAA)] truncate">
                      {sv.description}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--cp-text-3,#777)]">
                    <span>{pageCount} step(s)</span>
                    <span>{ruleCount} branch rule(s)</span>
                    <span>{bandCount} score tier(s)</span>
                    <span>Created {formatRelativeTime(sv.createdAt)}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard
                        .writeText(getPublicUrl(sv.id))
                        .then(() => toast.success('Public survey URL copied'))
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] hover:bg-neutral-800 border border-[var(--cp-border,#222)] text-xs text-white"
                  >
                    <Copy size={12} /> Copy Link
                  </button>

                  <a
                    href={`/cp/public/surveys/${sv.id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] hover:bg-neutral-800 border border-[var(--cp-border,#222)] text-xs text-white"
                  >
                    <ExternalLink size={12} /> Open Runner
                  </a>

                  <button
                    type="button"
                    onClick={() => setSubmissionsSurvey(sv)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--cp-primary,#10B981)]/15 hover:bg-[var(--cp-primary,#10B981)]/25 border border-[var(--cp-primary,#10B981)]/30 text-[#10B981] text-xs font-semibold"
                  >
                    <Inbox size={12} /> Submissions
                  </button>

                  {canManageStaff && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingSurvey(sv)
                          setBuilderOpen(true)
                        }}
                        className="p-1.5 rounded-lg text-[var(--cp-text-2,#999)] hover:text-white hover:bg-[var(--cp-surface-2,#1A1A1A)]"
                        title="Edit survey"
                      >
                        <Edit3 size={14} />
                      </button>

                      {confirmDeleteId === sv.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleDelete(sv.id)}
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
                          onClick={() => setConfirmDeleteId(sv.id)}
                          className="p-1.5 rounded-lg text-red-400/80 hover:text-red-400 hover:bg-red-500/10"
                          title="Delete survey"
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

      <SurveyBuilderModal
        open={builderOpen}
        onOpenChange={setBuilderOpen}
        survey={editingSurvey}
        onSaved={loadSurveys}
      />

      <SurveySubmissionsModal
        open={Boolean(submissionsSurvey)}
        onOpenChange={(val) => {
          if (!val) setSubmissionsSurvey(null)
        }}
        survey={submissionsSurvey}
      />
    </div>
  )
}
