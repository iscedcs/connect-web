'use client'

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import {
  AlertTriangle,
  Clock,
  MessageSquare,
  Phone,
  Sparkles,
  Volume2,
} from 'lucide-react'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import { Dialog } from '@/components/cp/shared/Dialog'
import { CpStatusBadge } from '@/components/cp/shared/CpStatusBadge'
import type { CpVoiceCall } from '@/lib/types/cp'
import { classifyAiError } from '../ai-constants'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  callId: string | null
  onUpdated: () => void
}

function formatDuration(seconds?: number | null): string {
  if (!seconds || seconds <= 0) return '0s'
  const mins = Math.floor(seconds / 60)
  const rem = seconds % 60
  return mins > 0 ? `${mins}m ${rem}s` : `${rem}s`
}

export function VoiceCallDetailModal({
  open,
  onOpenChange,
  callId,
  onUpdated,
}: Props) {
  const [loading, setLoading] = useState(false)
  const [call, setCall] = useState<CpVoiceCall | null>(null)
  const [summarizing, setSummarizing] = useState(false)

  useEffect(() => {
    if (!open || !callId) return
    setLoading(true)
    setCall(null)
    const url = URLS.voice_ai.call_one.replace('{callId}', callId)
    cpApi
      .get<CpVoiceCall>(url)
      .then((res) => setCall(res.data))
      .catch((err: unknown) => {
        toast.error(
          err instanceof Error ? err.message : 'Failed to load call detail',
        )
      })
      .finally(() => setLoading(false))
  }, [open, callId])

  async function handleSummarize() {
    if (!call) return
    setSummarizing(true)
    try {
      const url = URLS.voice_ai.call_summarize.replace('{callId}', call.id)
      const res = await cpApi.post<CpVoiceCall>(url)
      setCall((prev) => (prev ? { ...prev, ...res.data } : res.data))
      toast.success('Call summary generated')
      onUpdated()
    } catch (err: unknown) {
      const classified = classifyAiError(err)
      toast.error(classified.message)
    } finally {
      setSummarizing(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={call ? `Call — ${call.fromNumber}` : 'Voice Call Detail'}
      description="Call recording, AI sentiment summary, and conversation transcript."
      className="lg:max-w-3xl"
    >
      {loading ? (
        <div className="space-y-3">
          <div className="h-24 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] animate-pulse" />
          <div className="h-44 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] animate-pulse" />
        </div>
      ) : !call ? (
        <p className="text-center text-xs text-[var(--cp-text-3,#888)] py-8">
          Call details unavailable.
        </p>
      ) : (
        <div className="space-y-4">
          {/* Header Meta */}
          <div className="p-3.5 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <Phone size={14} className="text-[#10B981]" />
                <span className="text-xs font-bold text-white">
                  {call.fromNumber} &rarr; {call.toNumber}
                </span>
                <CpStatusBadge status={call.direction} />
                <CpStatusBadge status={call.status} />
                {call.sentiment && <CpStatusBadge status={call.sentiment} />}
              </div>
              <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--cp-text-3,#888)]">
                <span className="inline-flex items-center gap-1">
                  <Clock size={11} />
                  {formatDuration(call.durationSeconds)}
                </span>
                <span>{new Date(call.startedAt).toLocaleString()}</span>
                {call.lead?.name && <span>Lead: {call.lead.name}</span>}
                {call.client?.name && <span>Client: {call.client.name}</span>}
              </div>
            </div>
          </div>

          {call.handedOff && (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center gap-2 text-xs text-amber-200">
              <AlertTriangle size={15} className="text-amber-400 shrink-0" />
              <span>
                Escalated to human:{' '}
                {call.handoffReason || 'Caller requested live agent'}
              </span>
            </div>
          )}

          {call.missedCallTextBackSentAt && (
            <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center gap-2 text-xs text-emerald-300">
              <MessageSquare size={14} className="shrink-0" />
              <span>
                Missed-call text-back sent on{' '}
                {new Date(call.missedCallTextBackSentAt).toLocaleString()}
              </span>
            </div>
          )}

          {/* Audio Player */}
          {call.recordingUrl && (
            <div className="p-3.5 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[var(--cp-text-1,#FFF)] inline-flex items-center gap-1.5">
                  <Volume2 size={14} className="text-[#10B981]" />
                  Call Recording
                </span>
                {call.recordingDurationSeconds ? (
                  <span className="text-[11px] text-[var(--cp-text-3,#888)]">
                    {formatDuration(call.recordingDurationSeconds)}
                  </span>
                ) : null}
              </div>
              <audio controls src={call.recordingUrl} className="w-full h-9" />
            </div>
          )}

          {/* AI Summary */}
          <div className="p-4 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--cp-text-2,#AAA)]">
                AI Call Summary
              </h4>
              <button
                type="button"
                disabled={summarizing || !call.transcript?.trim()}
                onClick={handleSummarize}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--cp-primary,#10B981)]/15 hover:bg-[var(--cp-primary,#10B981)]/25 border border-[var(--cp-primary,#10B981)]/30 text-[#10B981] text-[11px] font-semibold disabled:opacity-40"
              >
                <Sparkles size={12} />
                {summarizing
                  ? 'Summarizing...'
                  : call.aiSummary
                    ? 'Regenerate Summary'
                    : 'Generate Summary'}
              </button>
            </div>
            {call.aiSummary ? (
              <p className="text-xs text-[var(--cp-text-1,#FFF)] leading-relaxed">
                {call.aiSummary}
              </p>
            ) : (
              <p className="text-xs text-[var(--cp-text-3,#777)]">
                {call.transcript?.trim()
                  ? 'Click "Generate Summary" to summarize this transcript with AI.'
                  : 'No transcript captured for this call yet.'}
              </p>
            )}
          </div>

          {/* Turns or Transcript */}
          <div className="p-4 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] space-y-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--cp-text-2,#AAA)]">
              Transcript
            </h4>
            {Array.isArray(call.turns) && call.turns.length > 0 ? (
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {call.turns.map((turn, idx) => (
                  <div
                    key={`${turn.timestamp}-${idx}`}
                    className={`p-2.5 rounded-xl text-xs ${
                      turn.role === 'assistant'
                        ? 'bg-[#10B981]/10 border border-[#10B981]/25 text-white'
                        : 'bg-black/30 border border-[var(--cp-border,#222)] text-neutral-200'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] text-[var(--cp-text-3,#888)] mb-1">
                      <span className="uppercase font-bold">{turn.role}</span>
                      <span>
                        {new Date(turn.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                    <p>{turn.text}</p>
                  </div>
                ))}
              </div>
            ) : call.transcript ? (
              <pre className="whitespace-pre-wrap text-xs text-[var(--cp-text-1,#FFF)] font-sans max-h-64 overflow-y-auto leading-relaxed">
                {call.transcript}
              </pre>
            ) : (
              <p className="text-xs text-[var(--cp-text-3,#777)]">
                No transcript available.
              </p>
            )}
          </div>
        </div>
      )}
    </Dialog>
  )
}
