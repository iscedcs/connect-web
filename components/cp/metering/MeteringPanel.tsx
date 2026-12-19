'use client'

import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import {
  ChevronLeft,
  ChevronRight,
  Coins,
  Plus,
  RefreshCw,
  Wallet,
} from 'lucide-react'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import { formatRelativeTime } from '@/lib/cp-utils'
import { Dialog } from '@/components/cp/shared/Dialog'
import { CpStatusBadge } from '@/components/cp/shared/CpStatusBadge'
import { METERING_CHANNEL_META } from '@/components/cp/campaigns/campaign-constants'
import { extractArray } from '@/components/cp/messaging/messaging-constants'
import type {
  CpMeteringSummary,
  CpPaginatedMeta,
  CpUsageChannel,
  CpUsageEntryType,
  CpUsageLedgerEntry,
} from '@/lib/types/cp'

interface Props {
  workspaceId?: string
  canManage: boolean
}

export function MeteringPanel({ workspaceId, canManage }: Props) {
  const [summary, setSummary] = useState<CpMeteringSummary | null>(null)
  const [loadingSummary, setLoadingSummary] = useState(true)

  const [ledger, setLedger] = useState<CpUsageLedgerEntry[]>([])
  const [ledgerMeta, setLedgerMeta] = useState<CpPaginatedMeta | null>(null)
  const [ledgerPage, setLedgerPage] = useState(1)
  const [channelFilter, setChannelFilter] = useState<'ALL' | CpUsageChannel>('ALL')
  const [entryFilter, setEntryFilter] = useState<'ALL' | CpUsageEntryType>('ALL')
  const [loadingLedger, setLoadingLedger] = useState(false)

  const [grantOpen, setGrantOpen] = useState(false)
  const [grantAmount, setGrantAmount] = useState('50')
  const [grantChannel, setGrantChannel] = useState<CpUsageChannel>('SMS')
  const [grantDescription, setGrantDescription] = useState('')
  const [grantRef, setGrantRef] = useState('')
  const [granting, setGranting] = useState(false)

  const loadSummary = useCallback(async () => {
    if (!workspaceId) return
    setLoadingSummary(true)
    try {
      const res = await cpApi.get<CpMeteringSummary>(URLS.metering.summary)
      setSummary(res.data)
    } catch (err: unknown) {
      toast.error(
        err instanceof Error
          ? err.message
          : 'Failed to load communication metering',
      )
    } finally {
      setLoadingSummary(false)
    }
  }, [workspaceId])

  const loadLedger = useCallback(async () => {
    if (!workspaceId || !canManage) return
    setLoadingLedger(true)
    try {
      const res = await cpApi.get<{
        data: CpUsageLedgerEntry[]
        meta?: CpPaginatedMeta
      }>(URLS.metering.ledger, {
        params: {
          page: ledgerPage,
          limit: 15,
          ...(channelFilter !== 'ALL' ? { channel: channelFilter } : {}),
          ...(entryFilter !== 'ALL' ? { entryType: entryFilter } : {}),
        },
      })
      setLedger(extractArray<CpUsageLedgerEntry>(res.data, ['data']))
      setLedgerMeta(res.data?.meta ?? null)
    } catch {
      setLedger([])
    } finally {
      setLoadingLedger(false)
    }
  }, [workspaceId, canManage, ledgerPage, channelFilter, entryFilter])

  useEffect(() => {
    loadSummary()
  }, [loadSummary])

  useEffect(() => {
    loadLedger()
  }, [loadLedger])

  async function handleGrantCredits(e: React.FormEvent) {
    e.preventDefault()
    const amountNum = Number(grantAmount)
    if (!Number.isFinite(amountNum) || amountNum < 0.0001) {
      toast.error('Enter a valid credit amount greater than 0')
      return
    }

    setGranting(true)
    try {
      await cpApi.post(URLS.metering.grant_credits, {
        amount: amountNum,
        channel: grantChannel,
        description: grantDescription.trim() || undefined,
        referenceId: grantRef.trim() || undefined,
      })
      toast.success(`Granted ${amountNum} credits`)
      setGrantOpen(false)
      setGrantAmount('50')
      setGrantDescription('')
      setGrantRef('')
      loadSummary()
      loadLedger()
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to grant credits',
      )
    } finally {
      setGranting(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Plan & Balance Banner */}
      <div className="p-5 rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Wallet size={18} className="text-[#10B981]" />
            <h3 className="text-base font-bold text-[var(--cp-text-1,#FFF)]">
              Communication Quota & Prepaid Credits
            </h3>
            {summary?.plan && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#10B981]/15 text-[#10B981] border border-[#10B981]/30">
                {summary.plan} PLAN
              </span>
            )}
          </div>
          <p className="text-xs text-[var(--cp-text-3,#888)]">
            {summary?.periodStart
              ? `Current billing cycle started ${new Date(summary.periodStart).toLocaleDateString()}`
              : 'Monthly allowances reset at the start of each billing period.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="px-4 py-2 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)]">
            <span className="text-[10px] uppercase tracking-wider text-[var(--cp-text-3,#777)] block">
              Prepaid Credit Balance
            </span>
            <p className="text-lg font-bold text-[#10B981] font-mono">
              {loadingSummary
                ? '...'
                : Number(summary?.creditBalance ?? 0).toFixed(4)}
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              loadSummary()
              loadLedger()
            }}
            className="p-2.5 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] hover:bg-neutral-800 border border-[var(--cp-border,#222)] text-[var(--cp-text-2,#999)] hover:text-white"
            title="Refresh metering"
          >
            <RefreshCw size={15} />
          </button>

          {canManage && (
            <button
              type="button"
              onClick={() => setGrantOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[var(--cp-primary,#10B981)] hover:opacity-90 text-white text-xs font-semibold"
            >
              <Plus size={14} />
              Grant Credits
            </button>
          )}
        </div>
      </div>

      {/* 4 Channel Quota Cards */}
      {loadingSummary ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-36 rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] animate-pulse"
            />
          ))}
        </div>
      ) : summary ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {(['EMAIL', 'SMS', 'WHATSAPP', 'AI_TOKENS'] as CpUsageChannel[]).map(
            (ch) => {
              const stat = summary.channels[ch]
              const meta = METERING_CHANNEL_META[ch]
              const pct =
                stat.monthlyAllowance > 0
                  ? Math.min(
                      100,
                      Math.round(
                        (stat.usedThisMonth / stat.monthlyAllowance) * 100,
                      ),
                    )
                  : stat.usedThisMonth > 0
                    ? 100
                    : 0
              const barColor =
                pct >= 100
                  ? 'bg-red-500'
                  : pct >= 80
                    ? 'bg-amber-500'
                    : meta.barBg

              return (
                <div
                  key={ch}
                  className="p-4 rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-bold ${meta.accentText}`}>
                      {meta.label}
                    </span>
                    <span className="text-[11px] font-mono text-[var(--cp-text-3,#777)]">
                      {pct}%
                    </span>
                  </div>

                  <div>
                    <p className="text-xl font-bold text-[var(--cp-text-1,#FFF)]">
                      {stat.usedThisMonth.toLocaleString()}{' '}
                      <span className="text-xs font-normal text-[var(--cp-text-3,#777)]">
                        / {stat.monthlyAllowance.toLocaleString()} {meta.unitLabel}
                      </span>
                    </p>
                  </div>

                  <div className="h-2 rounded-full bg-[var(--cp-surface-2,#1A1A1A)] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${barColor}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-[var(--cp-text-3,#888)] pt-1 border-t border-[var(--cp-border,#222)]">
                    <span>
                      Remaining: {stat.remainingAllowance.toLocaleString()}
                    </span>
                    <span className="font-mono">
                      Unit: {stat.unitCost}
                    </span>
                  </div>
                </div>
              )
            },
          )}
        </div>
      ) : null}

      {/* Usage & Credit Ledger (CREATOR / WORKSPACE_ADMIN only) */}
      {canManage && (
        <div className="rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] overflow-hidden">
          <div className="p-4 border-b border-[var(--cp-border,#222)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Coins size={16} className="text-[#10B981]" />
              <h4 className="text-sm font-bold text-[var(--cp-text-1,#FFF)]">
                Usage & Credit Ledger
              </h4>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={channelFilter}
                onChange={(e) => {
                  setChannelFilter(e.target.value as 'ALL' | CpUsageChannel)
                  setLedgerPage(1)
                }}
                className="px-2.5 py-1.5 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-[var(--cp-text-1,#FFF)]"
              >
                <option value="ALL">All Channels</option>
                <option value="EMAIL">EMAIL</option>
                <option value="SMS">SMS</option>
                <option value="WHATSAPP">WHATSAPP</option>
                <option value="AI_TOKENS">AI_TOKENS</option>
              </select>

              <select
                value={entryFilter}
                onChange={(e) => {
                  setEntryFilter(e.target.value as 'ALL' | CpUsageEntryType)
                  setLedgerPage(1)
                }}
                className="px-2.5 py-1.5 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-[var(--cp-text-1,#FFF)]"
              >
                <option value="ALL">All Entry Types</option>
                <option value="USAGE_DEBIT">USAGE_DEBIT</option>
                <option value="CREDIT_GRANT">CREDIT_GRANT</option>
                <option value="CREDIT_TOPUP">CREDIT_TOPUP</option>
              </select>
            </div>
          </div>

          {loadingLedger ? (
            <div className="p-6 space-y-2">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-10 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] animate-pulse"
                />
              ))}
            </div>
          ) : ledger.length === 0 ? (
            <p className="p-8 text-center text-xs text-[var(--cp-text-3,#777)]">
              No ledger entries recorded for the selected filters yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--cp-border,#222)] text-[10px] uppercase tracking-wider text-[var(--cp-text-3,#777)]">
                    <th className="px-4 py-3 font-semibold">Date</th>
                    <th className="px-4 py-3 font-semibold">Channel</th>
                    <th className="px-4 py-3 font-semibold">Type</th>
                    <th className="px-4 py-3 font-semibold">Units</th>
                    <th className="px-4 py-3 font-semibold">Cost / Amount</th>
                    <th className="px-4 py-3 font-semibold">Balance After</th>
                    <th className="px-4 py-3 font-semibold">Description</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--cp-border,#222)] text-xs">
                  {ledger.map((entry) => (
                    <tr
                      key={entry.id}
                      className="hover:bg-[var(--cp-surface-2,#1A1A1A)]/60"
                    >
                      <td className="px-4 py-3 text-[var(--cp-text-3,#888)] whitespace-nowrap">
                        {formatRelativeTime(entry.createdAt)}
                      </td>
                      <td className="px-4 py-3 font-semibold text-[var(--cp-text-1,#FFF)]">
                        {entry.channel}
                      </td>
                      <td className="px-4 py-3">
                        <CpStatusBadge status={entry.entryType} />
                      </td>
                      <td className="px-4 py-3 font-mono text-[var(--cp-text-2,#AAA)]">
                        {entry.units}
                      </td>
                      <td className="px-4 py-3 font-mono text-[var(--cp-text-1,#FFF)]">
                        {entry.totalCost}
                      </td>
                      <td className="px-4 py-3 font-mono text-[var(--cp-text-2,#AAA)]">
                        {entry.balanceAfter ?? '-'}
                      </td>
                      <td className="px-4 py-3 text-[var(--cp-text-2,#999)] max-w-xs truncate">
                        {entry.description || '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {ledgerMeta && ledgerMeta.totalPages > 1 && (
            <div className="px-4 py-3 border-t border-[var(--cp-border,#222)] flex items-center justify-between text-xs text-[var(--cp-text-3,#888)]">
              <span>
                Page {ledgerMeta.page} of {ledgerMeta.totalPages} ({ledgerMeta.total}{' '}
                entries)
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={ledgerPage <= 1}
                  onClick={() => setLedgerPage((p) => Math.max(1, p - 1))}
                  className="p-1.5 rounded-lg hover:bg-[var(--cp-surface-2,#1A1A1A)] disabled:opacity-40"
                >
                  <ChevronLeft size={14} />
                </button>
                <button
                  type="button"
                  disabled={ledgerPage >= ledgerMeta.totalPages}
                  onClick={() => setLedgerPage((p) => p + 1)}
                  className="p-1.5 rounded-lg hover:bg-[var(--cp-surface-2,#1A1A1A)] disabled:opacity-40"
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Grant Credits Modal */}
      <Dialog
        open={grantOpen}
        onOpenChange={setGrantOpen}
        title="Grant Communication Credits"
        description="Add prepaid credits to this workspace balance for overage Email, SMS, WhatsApp, or AI usage."
      >
        <form onSubmit={handleGrantCredits} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
                Credit Amount *
              </label>
              <input
                type="number"
                step="0.0001"
                min="0.0001"
                max="1000000"
                required
                value={grantAmount}
                onChange={(e) => setGrantAmount(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-sm text-[var(--cp-text-1,#FFF)] focus:outline-none focus:border-[var(--cp-primary,#10B981)]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
                Target Channel Tag
              </label>
              <select
                value={grantChannel}
                onChange={(e) =>
                  setGrantChannel(e.target.value as CpUsageChannel)
                }
                className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-sm text-[var(--cp-text-1,#FFF)] focus:outline-none focus:border-[var(--cp-primary,#10B981)]"
              >
                <option value="SMS">SMS</option>
                <option value="WHATSAPP">WHATSAPP</option>
                <option value="EMAIL">EMAIL</option>
                <option value="AI_TOKENS">AI_TOKENS</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
              Description (optional)
            </label>
            <input
              type="text"
              value={grantDescription}
              onChange={(e) => setGrantDescription(e.target.value)}
              placeholder="Promotional credit grant"
              className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-sm text-[var(--cp-text-1,#FFF)] focus:outline-none focus:border-[var(--cp-primary,#10B981)]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
              Reference ID (optional)
            </label>
            <input
              type="text"
              value={grantRef}
              onChange={(e) => setGrantRef(e.target.value)}
              placeholder="ADMIN_TOPUP_001"
              className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-sm text-[var(--cp-text-1,#FFF)] focus:outline-none focus:border-[var(--cp-primary,#10B981)]"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--cp-border,#222)]">
            <button
              type="button"
              onClick={() => setGrantOpen(false)}
              className="px-4 py-2 rounded-lg text-xs font-medium text-[var(--cp-text-2,#AAA)] hover:bg-[var(--cp-surface-2,#1A1A1A)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={granting}
              className="px-4 py-2 rounded-lg bg-[var(--cp-primary,#10B981)] hover:opacity-90 text-white text-xs font-semibold disabled:opacity-50"
            >
              {granting ? 'Granting...' : 'Grant Credits'}
            </button>
          </div>
        </form>
      </Dialog>
    </div>
  )
}
