'use client'

import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Award, ChevronLeft, ChevronRight, Inbox } from 'lucide-react'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import { formatRelativeTime } from '@/lib/cp-utils'
import { Dialog } from '@/components/cp/shared/Dialog'
import { CpEmptyState } from '@/components/cp/shared/CpEmptyState'
import { extractArray } from '@/components/cp/reputation/reputation-constants'
import type {
  CpPaginatedMeta,
  CpSurveyForm,
  CpSurveySubmission,
} from '@/lib/types/cp'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  survey: CpSurveyForm | null
}

export function SurveySubmissionsModal({ open, onOpenChange, survey }: Props) {
  const [submissions, setSubmissions] = useState<CpSurveySubmission[]>([])
  const [meta, setMeta] = useState<CpPaginatedMeta | null>(null)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)

  const loadSubmissions = useCallback(async () => {
    if (!open || !survey) return
    setLoading(true)
    try {
      const url = URLS.surveys.submissions.replace('{formId}', survey.id)
      const res = await cpApi.get<{
        data: CpSurveySubmission[]
        meta?: CpPaginatedMeta
      }>(url, { params: { page, limit: 15 } })
      setSubmissions(extractArray<CpSurveySubmission>(res.data, ['data']))
      setMeta(res.data?.meta ?? null)
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to load submissions',
      )
    } finally {
      setLoading(false)
    }
  }, [open, survey, page])

  useEffect(() => {
    setPage(1)
  }, [survey?.id])

  useEffect(() => {
    loadSubmissions()
  }, [loadSubmissions])

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={survey ? `Submissions — ${survey.title}` : 'Survey Submissions'}
      description="Scored responses, auto-matched lead tags, and captured answers."
      className="lg:max-w-3xl"
    >
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-24 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] animate-pulse"
            />
          ))}
        </div>
      ) : submissions.length === 0 ? (
        <CpEmptyState
          icon={<Inbox size={26} />}
          title="No submissions yet"
          description="Share the public survey link to start collecting scored responses."
        />
      ) : (
        <div className="space-y-3">
          {submissions.map((sub) => (
            <div
              key={sub.id}
              className="p-3.5 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  {typeof sub.score === 'number' && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-purple-500/15 text-purple-300 text-[11px] font-bold">
                      <Award size={11} /> Score: {sub.score}
                    </span>
                  )}
                  {sub.scoreTier && (
                    <span className="px-2 py-0.5 rounded-full bg-cp-primary/15 text-cp-primary text-[11px] font-semibold">
                      {sub.scoreTier}
                    </span>
                  )}
                  {(sub.matchedTags ?? []).map((t) => (
                    <span
                      key={t}
                      className="px-2 py-0.5 rounded bg-neutral-800 text-neutral-300 text-[10px]"
                    >
                      #{t}
                    </span>
                  ))}
                </div>
                <span className="text-[11px] text-[var(--cp-text-3,#888)]">
                  {formatRelativeTime(sub.submitted_at)}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs pt-1 border-t border-[var(--cp-border,#222)]">
                {Object.entries(sub.answers || {}).map(([key, val]) => (
                  <div key={key} className="truncate">
                    <span className="font-mono text-[11px] text-[var(--cp-text-3,#888)]">
                      {key}:
                    </span>{' '}
                    <span className="text-white">
                      {Array.isArray(val) ? val.join(', ') : String(val ?? '')}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}

          {meta && meta.totalPages > 1 && (
            <div className="flex items-center justify-between text-xs text-[var(--cp-text-3,#888)] pt-2">
              <span>
                Page {meta.page} of {meta.totalPages} ({meta.total} total)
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
      )}
    </Dialog>
  )
}
