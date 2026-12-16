'use client'

import { useCallback, useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { toast } from 'sonner'
import {
  ChevronLeft,
  ChevronRight,
  PhoneCall,
  PhoneIncoming,
  PhoneMissed,
  Search,
  Settings,
  ShieldAlert,
  Volume2,
} from 'lucide-react'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import { getCpSocket } from '@/lib/cp-socket'
import { formatRelativeTime } from '@/lib/cp-utils'
import { useCpRole } from '@/hooks/cp/useCpRole'
import { useCpWorkspaceStore } from '@/stores/cp-workspace.store'
import { CpPageHeader } from '@/components/cp/shared/CpPageHeader'
import { CpEmptyState } from '@/components/cp/shared/CpEmptyState'
import { CpStatusBadge } from '@/components/cp/shared/CpStatusBadge'
import { VoiceConfigPanel } from '@/components/cp/ai/voice/VoiceConfigPanel'
import { VoiceCallDetailModal } from '@/components/cp/ai/voice/VoiceCallDetailModal'
import { extractArray } from '@/components/cp/ai/ai-constants'
import type {
  CpPaginatedMeta,
  CpVoiceCall,
  CpVoiceCallDirection,
  CpVoiceCallStatus,
} from '@/lib/types/cp'

type VoiceTab = 'calls' | 'config'

export default function VoiceAiPage() {
  const params = useParams()
  const slug = (params?.workspaceSlug || params?.slug || '') as string
  const { workspaceId } = useCpWorkspaceStore()
  const { isClient, canManageStaff } = useCpRole()

  const [activeTab, setActiveTab] = useState<VoiceTab>('calls')
  const [calls, setCalls] = useState<CpVoiceCall[]>([])
  const [meta, setMeta] = useState<CpPaginatedMeta | null>(null)
  const [page, setPage] = useState(1)
  const [statusFilter, setStatusFilter] = useState<'ALL' | CpVoiceCallStatus>(
    'ALL',
  )
  const [directionFilter, setDirectionFilter] = useState<
    'ALL' | CpVoiceCallDirection
  >('ALL')
  const [search, setSearch] = useState('')
  const [loadingCalls, setLoadingCalls] = useState(true)
  const [selectedCallId, setSelectedCallId] = useState<string | null>(null)

  const loadCalls = useCallback(async () => {
    if (!workspaceId || isClient) return
    setLoadingCalls(true)
    try {
      const res = await cpApi.get<{
        data: CpVoiceCall[]
        meta?: CpPaginatedMeta
      }>(URLS.voice_ai.calls, {
        params: {
          page,
          limit: 20,
          ...(statusFilter !== 'ALL' ? { status: statusFilter } : {}),
          ...(directionFilter !== 'ALL' ? { direction: directionFilter } : {}),
          ...(search.trim() ? { search: search.trim() } : {}),
        },
      })
      setCalls(extractArray<CpVoiceCall>(res.data, ['data']))
      setMeta(res.data?.meta ?? null)
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to load voice call logs',
      )
    } finally {
      setLoadingCalls(false)
    }
  }, [workspaceId, isClient, page, statusFilter, directionFilter, search])

  useEffect(() => {
    loadCalls()
  }, [loadCalls])

  useEffect(() => {
    if (!workspaceId || isClient) return
    const socket = getCpSocket()
    if (!socket.connected) socket.connect()

    const handleVoiceHandoff = (payload: {
      callId?: string
      fromNumber?: string
      reason?: string
    }) => {
      toast.warning(
        `Voice AI handoff requested (${payload?.fromNumber ?? 'Caller'}): ${
          payload?.reason ?? 'Human assistance requested'
        }`,
      )
      loadCalls()
    }

    socket.on('cp:voice-call-handoff', handleVoiceHandoff)
    return () => {
      socket.off('cp:voice-call-handoff', handleVoiceHandoff)
    }
  }, [workspaceId, isClient, loadCalls])

  if (isClient) {
    return (
      <div className="p-4 lg:p-8 max-w-4xl mx-auto">
        <CpEmptyState
          icon={<ShieldAlert size={28} />}
          title="Staff Access Required"
          description="Voice AI call tracking and Twilio receptionist settings are only accessible to staff and administrators."
        />
      </div>
    )
  }

  return (
    <div className="p-4 lg:p-6 max-w-7xl mx-auto space-y-5">
      <CpPageHeader
        title="Voice AI Reception & Call Logs"
        subtitle="Track inbound/outbound calls, listen to recordings, review AI summaries, and configure Twilio Voice AI."
        backHref={`/cp/${slug}/ai`}
      />

      {/* Tabs */}
      <div className="flex items-center gap-1.5 border-b border-[var(--cp-border,#222)] pb-2">
        <button
          type="button"
          onClick={() => setActiveTab('calls')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold ${
            activeTab === 'calls'
              ? 'bg-[var(--cp-primary,#10B981)]/15 text-[#10B981] border border-[var(--cp-primary,#10B981)]/30'
              : 'text-[var(--cp-text-2,#999)] hover:text-white hover:bg-[var(--cp-surface-2,#1A1A1A)]'
          }`}
        >
          <PhoneIncoming size={14} /> Call Logs
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('config')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold ${
            activeTab === 'config'
              ? 'bg-[var(--cp-primary,#10B981)]/15 text-[#10B981] border border-[var(--cp-primary,#10B981)]/30'
              : 'text-[var(--cp-text-2,#999)] hover:text-white hover:bg-[var(--cp-surface-2,#1A1A1A)]'
          }`}
        >
          <Settings size={14} /> Receptionist Settings
        </button>
      </div>

      {activeTab === 'calls' ? (
        <div className="space-y-4">
          {/* Filters */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as 'ALL' | CpVoiceCallStatus)
                  setPage(1)
                }}
                className="px-3 py-2 rounded-xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] text-xs text-white"
              >
                <option value="ALL">All Statuses</option>
                <option value="COMPLETED">COMPLETED</option>
                <option value="MISSED">MISSED</option>
                <option value="NO_ANSWER">NO_ANSWER</option>
                <option value="IN_PROGRESS">IN_PROGRESS</option>
                <option value="VOICEMAIL">VOICEMAIL</option>
                <option value="FAILED">FAILED</option>
              </select>

              <select
                value={directionFilter}
                onChange={(e) => {
                  setDirectionFilter(
                    e.target.value as 'ALL' | CpVoiceCallDirection,
                  )
                  setPage(1)
                }}
                className="px-3 py-2 rounded-xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] text-xs text-white"
              >
                <option value="ALL">All Directions</option>
                <option value="INBOUND">INBOUND</option>
                <option value="OUTBOUND">OUTBOUND</option>
              </select>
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
                placeholder="Search number or transcript..."
                className="w-full pl-8 pr-3 py-2 rounded-xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] text-xs text-white focus:outline-none focus:border-[var(--cp-primary,#10B981)]"
              />
            </div>
          </div>

          {/* Calls Table */}
          <div className="rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] overflow-hidden">
            {loadingCalls ? (
              <div className="p-6 space-y-2">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-12 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] animate-pulse"
                  />
                ))}
              </div>
            ) : calls.length === 0 ? (
              <CpEmptyState
                icon={<PhoneMissed size={26} />}
                title="No voice calls recorded yet"
                description="Once Twilio webhooks point to this workspace, inbound and missed calls will appear here."
                action={
                  <button
                    type="button"
                    onClick={() => setActiveTab('config')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--cp-primary,#10B981)] text-white text-xs font-semibold"
                  >
                    <PhoneCall size={14} /> View Twilio Webhooks
                  </button>
                }
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--cp-border,#222)] text-[10px] uppercase tracking-wider text-[var(--cp-text-3,#777)]">
                      <th className="px-4 py-3 font-semibold">Caller</th>
                      <th className="px-4 py-3 font-semibold">Direction</th>
                      <th className="px-4 py-3 font-semibold">Status</th>
                      <th className="px-4 py-3 font-semibold">Sentiment</th>
                      <th className="px-4 py-3 font-semibold">Duration</th>
                      <th className="px-4 py-3 font-semibold">Recording</th>
                      <th className="px-4 py-3 font-semibold">Started</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--cp-border,#222)] text-xs">
                    {calls.map((c) => (
                      <tr
                        key={c.id}
                        onClick={() => setSelectedCallId(c.id)}
                        className="hover:bg-[var(--cp-surface-2,#1A1A1A)] cursor-pointer transition-colors"
                      >
                        <td className="px-4 py-3">
                          <p className="font-semibold text-[var(--cp-text-1,#FFF)]">
                            {c.lead?.name || c.client?.name || c.fromNumber}
                          </p>
                          <p className="text-[11px] text-[var(--cp-text-3,#777)]">
                            {c.fromNumber} &rarr; {c.toNumber}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <CpStatusBadge status={c.direction} />
                        </td>
                        <td className="px-4 py-3">
                          <CpStatusBadge status={c.status} />
                        </td>
                        <td className="px-4 py-3">
                          {c.sentiment ? (
                            <CpStatusBadge status={c.sentiment} />
                          ) : (
                            <span className="text-[var(--cp-text-3,#666)]">-</span>
                          )}
                        </td>
                        <td className="px-4 py-3 font-mono text-[var(--cp-text-2,#AAA)]">
                          {c.durationSeconds ? `${c.durationSeconds}s` : '0s'}
                        </td>
                        <td className="px-4 py-3">
                          {c.recordingUrl ? (
                            <span className="inline-flex items-center gap-1 text-[#10B981]">
                              <Volume2 size={13} /> Audio
                            </span>
                          ) : (
                            <span className="text-[var(--cp-text-3,#666)]">-</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-[var(--cp-text-3,#888)] whitespace-nowrap">
                          {formatRelativeTime(c.startedAt)}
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
                  Page {meta.page} of {meta.totalPages} ({meta.total} calls)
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
        </div>
      ) : (
        <VoiceConfigPanel
          workspaceId={workspaceId}
          canManage={canManageStaff}
        />
      )}

      <VoiceCallDetailModal
        open={Boolean(selectedCallId)}
        onOpenChange={(val) => {
          if (!val) setSelectedCallId(null)
        }}
        callId={selectedCallId}
        onUpdated={loadCalls}
      />
    </div>
  )
}
