'use client'

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { BarChart3 } from 'lucide-react'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import { Dialog } from '@/components/cp/shared/Dialog'
import { CpStatusBadge } from '@/components/cp/shared/CpStatusBadge'
import type {
  CpCampaignAnalytics,
  CpEmailCampaign,
  CpEmailEventType,
} from '@/lib/types/cp'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  campaign: CpEmailCampaign | null
}

const EVENT_ROWS: Array<{
  key: CpEmailEventType
  label: string
  barClass: string
}> = [
  { key: 'SENT', label: 'Sent', barClass: 'bg-blue-500' },
  { key: 'DELIVERED', label: 'Delivered', barClass: 'bg-emerald-500' },
  { key: 'OPENED', label: 'Opened', barClass: 'bg-cp-primary' },
  { key: 'CLICKED', label: 'Clicked', barClass: 'bg-cyan-500' },
  { key: 'BOUNCED', label: 'Bounced', barClass: 'bg-orange-500' },
  { key: 'COMPLAINED', label: 'Complained', barClass: 'bg-red-500' },
  { key: 'UNSUBSCRIBED', label: 'Unsubscribed', barClass: 'bg-neutral-500' },
  { key: 'FAILED', label: 'Failed', barClass: 'bg-red-600' },
]

export function CampaignAnalyticsModal({
  open,
  onOpenChange,
  campaign,
}: Props) {
  const [loading, setLoading] = useState(false)
  const [analytics, setAnalytics] = useState<CpCampaignAnalytics | null>(null)

  useEffect(() => {
    if (!open || !campaign) return
    setLoading(true)
    setAnalytics(null)
    const url = URLS.campaigns.analytics.replace('{campaignId}', campaign.id)
    cpApi
      .get<CpCampaignAnalytics>(url)
      .then((res) => setAnalytics(res.data))
      .catch((err: unknown) => {
        toast.error(
          err instanceof Error
            ? err.message
            : 'Failed to load campaign analytics',
        )
      })
      .finally(() => setLoading(false))
  }, [open, campaign])

  const maxCount = analytics
    ? Math.max(1, ...Object.values(analytics.events))
    : 1

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={campaign ? `Analytics — ${campaign.name}` : 'Campaign Analytics'}
      description="Delivery funnel, engagement rates, and bounce tracking."
      className="lg:max-w-2xl"
    >
      {loading ? (
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-20 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] animate-pulse"
              />
            ))}
          </div>
          <div className="h-44 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] animate-pulse" />
        </div>
      ) : !analytics ? (
        <div className="py-10 text-center space-y-2">
          <BarChart3
            size={28}
            className="mx-auto text-[var(--cp-text-3,#666)]"
          />
          <p className="text-xs text-[var(--cp-text-3,#888)]">
            Analytics data unavailable.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[var(--cp-text-2,#999)]">
              Campaign Status
            </span>
            <CpStatusBadge status={analytics.status} />
          </div>

          {/* KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="p-3 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)]">
              <span className="text-[11px] text-[var(--cp-text-3,#888)]">
                Total Recipients
              </span>
              <p className="text-lg font-bold text-[var(--cp-text-1,#FFF)] mt-0.5">
                {analytics.totalRecipients}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)]">
              <span className="text-[11px] text-[var(--cp-text-3,#888)]">
                Sent / Failed
              </span>
              <p className="text-lg font-bold text-[var(--cp-text-1,#FFF)] mt-0.5">
                {analytics.sentCount}{' '}
                <span className="text-xs font-normal text-red-400">
                  / {analytics.failedCount}
                </span>
              </p>
            </div>
            <div className="p-3 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)]">
              <span className="text-[11px] text-[var(--cp-text-3,#888)]">
                Open Rate
              </span>
              <p className="text-lg font-bold text-cp-primary mt-0.5">
                {analytics.rates.openRate}%
              </p>
            </div>
            <div className="p-3 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)]">
              <span className="text-[11px] text-[var(--cp-text-3,#888)]">
                Click Rate
              </span>
              <p className="text-lg font-bold text-cyan-400 mt-0.5">
                {analytics.rates.clickRate}%
              </p>
            </div>
            <div className="p-3 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)]">
              <span className="text-[11px] text-[var(--cp-text-3,#888)]">
                Bounce Rate
              </span>
              <p className="text-lg font-bold text-orange-400 mt-0.5">
                {analytics.rates.bounceRate}%
              </p>
            </div>
          </div>

          {/* Event Breakdown */}
          <div className="p-4 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] space-y-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--cp-text-3,#888)]">
              Delivery & Engagement Events
            </h4>
            {EVENT_ROWS.map((row) => {
              const count = analytics.events[row.key] ?? 0
              const widthPct = Math.round((count / maxCount) * 100)
              return (
                <div key={row.key} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[var(--cp-text-2,#AAA)]">
                      {row.label}
                    </span>
                    <span className="font-mono font-semibold text-[var(--cp-text-1,#FFF)]">
                      {count}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-black/40 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${row.barClass}`}
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </Dialog>
  )
}
