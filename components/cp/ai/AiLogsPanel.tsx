'use client'

import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Activity, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import { formatRelativeTime } from '@/lib/cp-utils'
import { CpEmptyState } from '@/components/cp/shared/CpEmptyState'
import { CpStatusBadge } from '@/components/cp/shared/CpStatusBadge'
import type { CpAiGenerationLog, CpPaginatedMeta } from '@/lib/types/cp'
import { extractArray } from './ai-constants'

interface Props {
  workspaceId?: string
}

export function AiLogsPanel({ workspaceId }: Props) {
  const [logs, setLogs] = useState<CpAiGenerationLog[]>([])
  const [meta, setMeta] = useState<CpPaginatedMeta | null>(null)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)

  const loadLogs = useCallback(async () => {
    if (!workspaceId) return
    setLoading(true)
    try {
      const res = await cpApi.get<{
        data: CpAiGenerationLog[]
        meta?: CpPaginatedMeta
      }>(URLS.ai.logs, { params: { page, limit: 20 } })
      setLogs(extractArray<CpAiGenerationLog>(res.data, ['data']))
      setMeta(res.data?.meta ?? null)
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to load AI logs',
      )
    } finally {
      setLoading(false)
    }
  }, [workspaceId, page])

  useEffect(() => {
    loadLogs()
  }, [loadLogs])

  return (
    <div className="rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] overflow-hidden">
      <div className="p-4 border-b border-[var(--cp-border,#222)] flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-[var(--cp-text-1,#FFF)]">
            AI Generation & Tool Audit Logs
          </h3>
          <p className="text-xs text-[var(--cp-text-3,#888)]">
            Tracks all Content AI, Conversation AI, and Voice AI model runs
            (both Platform & BYOK).
          </p>
        </div>

        <button
          type="button"
          onClick={loadLogs}
          className="p-2 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] hover:bg-neutral-800 border border-[var(--cp-border,#222)] text-[var(--cp-text-2,#999)] hover:text-white"
          title="Refresh logs"
        >
          <RefreshCw size={14} />
        </button>
      </div>

      {loading ? (
        <div className="p-6 space-y-2">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-10 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] animate-pulse"
            />
          ))}
        </div>
      ) : logs.length === 0 ? (
        <CpEmptyState
          icon={<Activity size={26} />}
          title="No AI generations logged yet"
          description="Logs will appear here after Content AI drafts or Conversation AI replies run."
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--cp-border,#222)] text-[10px] uppercase tracking-wider text-[var(--cp-text-3,#777)]">
                <th className="px-4 py-3 font-semibold">Time</th>
                <th className="px-4 py-3 font-semibold">Kind / Type</th>
                <th className="px-4 py-3 font-semibold">Model</th>
                <th className="px-4 py-3 font-semibold">Prompt / Comp / Total</th>
                <th className="px-4 py-3 font-semibold">Tools / Handoff</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--cp-border,#222)] text-xs">
              {logs.map((log) => (
                <tr
                  key={log.id}
                  className="hover:bg-[var(--cp-surface-2,#1A1A1A)]/60"
                >
                  <td className="px-4 py-3 text-[var(--cp-text-3,#888)] whitespace-nowrap">
                    {formatRelativeTime(log.createdAt)}
                  </td>
                  <td className="px-4 py-3 font-semibold text-[var(--cp-text-1,#FFF)]">
                    {log.kind}
                    {log.contentType ? (
                      <span className="ml-1.5 text-[10px] font-normal text-[var(--cp-text-3,#888)]">
                        ({log.contentType})
                      </span>
                    ) : null}
                  </td>
                  <td className="px-4 py-3 font-mono text-cp-primary">
                    {log.model}
                  </td>
                  <td className="px-4 py-3 font-mono text-[var(--cp-text-2,#AAA)]">
                    {log.promptTokens} / {log.completionTokens} /{' '}
                    <span className="text-white font-semibold">
                      {log.totalTokens}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      {Array.isArray(log.toolCallsUsed) &&
                        log.toolCallsUsed.length > 0 && (
                          <span className="px-2 py-0.5 rounded bg-blue-500/15 text-blue-400 text-[10px] font-semibold">
                            {log.toolCallsUsed.length} tool call(s)
                          </span>
                        )}
                      {log.handedOff && <CpStatusBadge status="HANDED_OFF" />}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {meta && meta.totalPages > 1 && (
        <div className="px-4 py-3 border-t border-[var(--cp-border,#222)] flex items-center justify-between text-xs text-[var(--cp-text-3,#888)]">
          <span>
            Page {meta.page} of {meta.totalPages} ({meta.total} entries)
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="p-1.5 rounded-lg hover:bg-[var(--cp-surface-2,#1A1A1A)] disabled:opacity-40"
            >
              <ChevronLeft size={14} />
            </button>
            <button
              type="button"
              disabled={page >= meta.totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="p-1.5 rounded-lg hover:bg-[var(--cp-surface-2,#1A1A1A)] disabled:opacity-40"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
