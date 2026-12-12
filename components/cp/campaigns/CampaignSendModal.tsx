'use client'

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import {
  AlertTriangle,
  CalendarClock,
  Send,
  ShieldCheck,
  Users,
} from 'lucide-react'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import { Dialog } from '@/components/cp/shared/Dialog'
import { isQuotaExceededError } from '@/components/cp/messaging/messaging-constants'
import type {
  CpCampaignAudiencePreview,
  CpEmailCampaign,
} from '@/lib/types/cp'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  campaign: CpEmailCampaign | null
  onSent: () => void
  onOpenMetering: () => void
}

export function CampaignSendModal({
  open,
  onOpenChange,
  campaign,
  onSent,
  onOpenMetering,
}: Props) {
  const [loadingPreview, setLoadingPreview] = useState(false)
  const [preview, setPreview] = useState<CpCampaignAudiencePreview | null>(null)
  const [scheduleMode, setScheduleMode] = useState<'NOW' | 'SCHEDULE'>('NOW')
  const [scheduledAt, setScheduledAt] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [quotaError, setQuotaError] = useState<string | null>(null)

  useEffect(() => {
    if (!open || !campaign) return
    setQuotaError(null)
    setScheduleMode('NOW')
    setScheduledAt('')
    setPreview(null)
    setLoadingPreview(true)

    const url = URLS.campaigns.preview_audience.replace(
      '{campaignId}',
      campaign.id,
    )
    cpApi
      .post<CpCampaignAudiencePreview>(url)
      .then((res) => setPreview(res.data))
      .catch((err: unknown) => {
        toast.error(
          err instanceof Error ? err.message : 'Failed to preview audience',
        )
      })
      .finally(() => setLoadingPreview(false))
  }, [open, campaign])

  async function handleSend() {
    if (!campaign) return
    if (scheduleMode === 'SCHEDULE') {
      if (!scheduledAt) {
        toast.error('Choose a scheduled date and time')
        return
      }
      if (new Date(scheduledAt).getTime() <= Date.now()) {
        toast.error('Scheduled send time must be in the future')
        return
      }
    }

    setSubmitting(true)
    setQuotaError(null)
    try {
      const url = URLS.campaigns.send.replace('{campaignId}', campaign.id)
      const payload =
        scheduleMode === 'SCHEDULE'
          ? { scheduledAt: new Date(scheduledAt).toISOString() }
          : {}
      await cpApi.post(url, payload)
      toast.success(
        scheduleMode === 'SCHEDULE'
          ? 'Campaign scheduled successfully'
          : 'Campaign queued for dispatch',
      )
      onOpenChange(false)
      onSent()
    } catch (err: unknown) {
      if (isQuotaExceededError(err)) {
        setQuotaError(
          err instanceof Error
            ? err.message
            : 'Insufficient email allowance or credit balance for this campaign.',
        )
      } else {
        toast.error(
          err instanceof Error ? err.message : 'Failed to send campaign',
        )
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={campaign ? `Send "${campaign.name}"` : 'Send Campaign'}
      description="Preview eligible recipients and dispatch immediately or schedule for later."
    >
      <div className="space-y-4">
        {quotaError && (
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-2.5">
            <AlertTriangle size={16} className="text-amber-400 shrink-0 mt-0.5" />
            <div className="flex-1 space-y-1.5">
              <p className="text-xs font-medium text-amber-200">{quotaError}</p>
              <button
                type="button"
                onClick={() => {
                  onOpenChange(false)
                  onOpenMetering()
                }}
                className="px-2.5 py-1 rounded-md bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-[11px] font-semibold"
              >
                Open Usage & Credits
              </button>
            </div>
          </div>
        )}

        {/* Audience Preview */}
        {loadingPreview ? (
          <div className="h-28 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] animate-pulse" />
        ) : preview ? (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)]">
                <div className="flex items-center gap-1.5 text-[11px] text-[var(--cp-text-3,#888)]">
                  <Users size={13} className="text-[#10B981]" />
                  Eligible Recipients
                </div>
                <p className="text-xl font-bold text-[var(--cp-text-1,#FFF)] mt-1">
                  {preview.eligibleCount}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)]">
                <div className="flex items-center gap-1.5 text-[11px] text-[var(--cp-text-3,#888)]">
                  <ShieldCheck size={13} className="text-amber-400" />
                  Suppressed / Unsubscribed
                </div>
                <p className="text-xl font-bold text-[var(--cp-text-1,#FFF)] mt-1">
                  {preview.suppressedCount}
                </p>
              </div>
            </div>

            {preview.eligibleCount === 0 && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/25 text-xs text-red-300">
                No eligible recipients match this campaign&apos;s audience filter
                (or all matching emails are unsubscribed).
              </div>
            )}

            {preview.sample.length > 0 && (
              <div className="rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] p-3 space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--cp-text-3,#777)]">
                  Sample Recipients
                </p>
                <div className="max-h-36 overflow-y-auto divide-y divide-[var(--cp-border,#222)]">
                  {preview.sample.map((rec, i) => (
                    <div
                      key={`${rec.email}-${i}`}
                      className="py-1.5 flex items-center justify-between text-xs"
                    >
                      <span className="text-[var(--cp-text-1,#FFF)] truncate">
                        {rec.name ? `${rec.name} — ` : ''}
                        <span className="text-[var(--cp-text-2,#999)]">
                          {rec.email}
                        </span>
                      </span>
                      {rec.source && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-neutral-800 text-neutral-300 shrink-0">
                          {rec.source}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : null}

        {/* Delivery Timing */}
        <div className="space-y-2.5 pt-2 border-t border-[var(--cp-border,#222)]">
          <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)]">
            Delivery Timing
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setScheduleMode('NOW')}
              className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border text-xs font-semibold ${
                scheduleMode === 'NOW'
                  ? 'bg-[var(--cp-primary,#10B981)]/15 border-[var(--cp-primary,#10B981)] text-[#10B981]'
                  : 'bg-[var(--cp-surface-2,#1A1A1A)] border-[var(--cp-border,#222)] text-[var(--cp-text-2,#999)]'
              }`}
            >
              <Send size={13} /> Send Immediately
            </button>
            <button
              type="button"
              onClick={() => setScheduleMode('SCHEDULE')}
              className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border text-xs font-semibold ${
                scheduleMode === 'SCHEDULE'
                  ? 'bg-[var(--cp-primary,#10B981)]/15 border-[var(--cp-primary,#10B981)] text-[#10B981]'
                  : 'bg-[var(--cp-surface-2,#1A1A1A)] border-[var(--cp-border,#222)] text-[var(--cp-text-2,#999)]'
              }`}
            >
              <CalendarClock size={13} /> Schedule Later
            </button>
          </div>

          {scheduleMode === 'SCHEDULE' && (
            <input
              type="datetime-local"
              value={scheduledAt}
              onChange={(e) => setScheduledAt(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-[var(--cp-text-1,#FFF)] focus:outline-none focus:border-[var(--cp-primary,#10B981)]"
            />
          )}
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--cp-border,#222)]">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="px-4 py-2 rounded-lg text-xs font-medium text-[var(--cp-text-2,#AAA)] hover:bg-[var(--cp-surface-2,#1A1A1A)]"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={
              submitting || loadingPreview || (preview?.eligibleCount ?? 0) === 0
            }
            onClick={handleSend}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--cp-primary,#10B981)] hover:opacity-90 text-white text-xs font-semibold disabled:opacity-40"
          >
            <Send size={13} />
            {submitting
              ? 'Dispatching...'
              : scheduleMode === 'SCHEDULE'
                ? 'Schedule Campaign'
                : 'Confirm & Send'}
          </button>
        </div>
      </div>
    </Dialog>
  )
}
