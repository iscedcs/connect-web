'use client'

import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Edit3,
  ExternalLink,
  Link2,
  MessageSquarePlus,
  Plus,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Star,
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
import { ReputationSourceModal } from '@/components/cp/reputation/ReputationSourceModal'
import { IngestReviewModal } from '@/components/cp/reputation/IngestReviewModal'
import { ReviewReplyModal } from '@/components/cp/reputation/ReviewReplyModal'
import { SendReviewRequestModal } from '@/components/cp/reputation/SendReviewRequestModal'
import { extractArray } from '@/components/cp/reputation/reputation-constants'
import type {
  CpExternalReview,
  CpPaginatedMeta,
  CpReputationOverview,
  CpReputationProvider,
  CpReputationSource,
  CpReviewRequest,
  CpReviewStatus,
} from '@/lib/types/cp'

type RepTab = 'reviews' | 'sources' | 'requests'

export default function ReputationPage() {
  const { workspaceId } = useCpWorkspaceStore()
  const { isClient, canManageStaff } = useCpRole()

  const [activeTab, setActiveTab] = useState<RepTab>('reviews')
  const [overview, setOverview] = useState<CpReputationOverview | null>(null)
  const [sources, setSources] = useState<CpReputationSource[]>([])

  // Reviews state
  const [reviews, setReviews] = useState<CpExternalReview[]>([])
  const [reviewsMeta, setReviewsMeta] = useState<CpPaginatedMeta | null>(null)
  const [reviewsPage, setReviewsPage] = useState(1)
  const [providerFilter, setProviderFilter] = useState<
    'ALL' | CpReputationProvider
  >('ALL')
  const [statusFilter, setStatusFilter] = useState<'ALL' | CpReviewStatus>('ALL')
  const [minRatingFilter, setMinRatingFilter] = useState<string>('')
  const [search, setSearch] = useState('')
  const [loadingReviews, setLoadingReviews] = useState(true)

  // Requests state
  const [requests, setRequests] = useState<CpReviewRequest[]>([])
  const [requestsMeta, setRequestsMeta] = useState<CpPaginatedMeta | null>(null)
  const [requestsPage, setRequestsPage] = useState(1)
  const [loadingRequests, setLoadingRequests] = useState(false)

  // Modals
  const [sourceModalOpen, setSourceModalOpen] = useState(false)
  const [editingSource, setEditingSource] = useState<CpReputationSource | null>(
    null,
  )
  const [ingestOpen, setIngestOpen] = useState(false)
  const [replyReview, setReplyReview] = useState<CpExternalReview | null>(null)
  const [requestOpen, setRequestOpen] = useState(false)
  const [syncingId, setSyncingId] = useState<string | null>(null)
  const [confirmDeleteSourceId, setConfirmDeleteSourceId] = useState<
    string | null
  >(null)

  const loadOverviewAndSources = useCallback(async () => {
    if (!workspaceId || isClient) return
    try {
      const [ovRes, srcRes] = await Promise.all([
        cpApi.get<CpReputationOverview>(URLS.reputation.overview),
        cpApi.get<CpReputationSource[]>(URLS.reputation.sources),
      ])
      setOverview(ovRes.data)
      setSources(extractArray<CpReputationSource>(srcRes.data))
    } catch {
      // ignore initial failures cleanly
    }
  }, [workspaceId, isClient])

  const loadReviews = useCallback(async () => {
    if (!workspaceId || isClient) return
    setLoadingReviews(true)
    try {
      const res = await cpApi.get<{
        data: CpExternalReview[]
        meta?: CpPaginatedMeta
      }>(URLS.reputation.reviews, {
        params: {
          page: reviewsPage,
          limit: 15,
          ...(providerFilter !== 'ALL' ? { provider: providerFilter } : {}),
          ...(statusFilter !== 'ALL' ? { status: statusFilter } : {}),
          ...(minRatingFilter ? { minRating: Number(minRatingFilter) } : {}),
          ...(search.trim() ? { search: search.trim() } : {}),
        },
      })
      setReviews(extractArray<CpExternalReview>(res.data, ['data']))
      setReviewsMeta(res.data?.meta ?? null)
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to load reviews',
      )
    } finally {
      setLoadingReviews(false)
    }
  }, [
    workspaceId,
    isClient,
    reviewsPage,
    providerFilter,
    statusFilter,
    minRatingFilter,
    search,
  ])

  const loadRequests = useCallback(async () => {
    if (!workspaceId || isClient) return
    setLoadingRequests(true)
    try {
      const res = await cpApi.get<{
        data: CpReviewRequest[]
        meta?: CpPaginatedMeta
      }>(URLS.reputation.requests, {
        params: { page: requestsPage, limit: 20 },
      })
      setRequests(extractArray<CpReviewRequest>(res.data, ['data']))
      setRequestsMeta(res.data?.meta ?? null)
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to load review invites',
      )
    } finally {
      setLoadingRequests(false)
    }
  }, [workspaceId, isClient, requestsPage])

  useEffect(() => {
    loadOverviewAndSources()
  }, [loadOverviewAndSources])

  useEffect(() => {
    loadReviews()
  }, [loadReviews])

  useEffect(() => {
    if (activeTab === 'requests') {
      loadRequests()
    }
  }, [activeTab, loadRequests])

  async function handleSyncSource(sourceId: string) {
    setSyncingId(sourceId)
    try {
      const url = URLS.reputation.source_sync.replace('{sourceId}', sourceId)
      const res = await cpApi.post<{ syncedCount?: number; message?: string }>(
        url,
      )
      toast.success(
        res.data?.message ||
          `Synced ${res.data?.syncedCount ?? 0} external review(s)`,
      )
      loadOverviewAndSources()
      loadReviews()
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to sync review source',
      )
    } finally {
      setSyncingId(null)
    }
  }

  async function handleDeleteSource(sourceId: string) {
    try {
      const url = URLS.reputation.source_one.replace('{sourceId}', sourceId)
      await cpApi.delete(url)
      toast.success('Review source removed')
      setConfirmDeleteSourceId(null)
      loadOverviewAndSources()
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to delete review source',
      )
    }
  }

  if (isClient) {
    return (
      <div className="p-4 lg:p-8 max-w-4xl mx-auto">
        <CpEmptyState
          icon={<ShieldAlert size={28} />}
          title="Staff Access Required"
          description="Reputation management and review invitations are available only to workspace staff and administrators."
        />
      </div>
    )
  }

  const maxStarBucket = overview
    ? Math.max(1, ...Object.values(overview.starDistribution || {}))
    : 1

  return (
    <div className="p-4 lg:p-6 max-w-7xl mx-auto space-y-5">
      <CpPageHeader
        title="Reputation Management"
        subtitle="Monitor Google & Facebook ratings, draft AI review replies, and send customer review invitations."
        rightAction={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setRequestOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--cp-surface,#141414)] hover:bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs font-semibold text-white"
            >
              <Send size={13} className="text-[#10B981]" />
              Send Invite
            </button>
            {canManageStaff && (
              <button
                type="button"
                onClick={() => {
                  setEditingSource(null)
                  setSourceModalOpen(true)
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--cp-primary,#10B981)] hover:opacity-90 text-xs font-semibold text-white"
              >
                <Plus size={14} /> Add Source
              </button>
            )}
          </div>
        }
      />

      {/* Overview KPIs & Star Breakdown */}
      {overview && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-4 rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)]">
              <span className="text-[11px] text-[var(--cp-text-3,#888)]">
                Avg Rating
              </span>
              <div className="flex items-center gap-1.5 mt-1">
                <p className="text-2xl font-bold text-white">
                  {overview.averageRating.toFixed(1)}
                </p>
                <Star size={18} className="text-amber-400 fill-amber-400" />
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)]">
              <span className="text-[11px] text-[var(--cp-text-3,#888)]">
                Total Reviews
              </span>
              <p className="text-2xl font-bold text-white mt-1">
                {overview.totalReviews}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)]">
              <span className="text-[11px] text-[var(--cp-text-3,#888)]">
                Reply Rate
              </span>
              <p className="text-2xl font-bold text-[#10B981] mt-1">
                {Math.round(overview.replyRate * 100)}%
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)]">
              <span className="text-[11px] text-[var(--cp-text-3,#888)]">
                Invites Sent
              </span>
              <p className="text-2xl font-bold text-white mt-1">
                {overview.requestsSent}
              </p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] space-y-1.5">
            {[5, 4, 3, 2, 1].map((star) => {
              const count = overview.starDistribution?.[star] ?? 0
              const pct = Math.round((count / maxStarBucket) * 100)
              return (
                <div key={star} className="flex items-center gap-2 text-[11px]">
                  <span className="w-7 text-[var(--cp-text-2,#AAA)] font-medium">
                    {star}★
                  </span>
                  <div className="flex-1 h-1.5 rounded-full bg-[var(--cp-surface-2,#1A1A1A)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-amber-400"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-7 text-right font-mono text-[var(--cp-text-3,#777)]">
                    {count}
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-1.5 border-b border-[var(--cp-border,#222)] pb-2 overflow-x-auto">
        {(
          [
            { id: 'reviews', label: 'Reviews Feed', icon: Star },
            { id: 'sources', label: 'Review Sources', icon: Link2 },
            { id: 'requests', label: 'Review Invitations', icon: Send },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon
          const selected = activeTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap ${
                selected
                  ? 'bg-[var(--cp-primary,#10B981)]/15 text-[#10B981] border border-[var(--cp-primary,#10B981)]/30'
                  : 'text-[var(--cp-text-2,#999)] hover:text-white hover:bg-[var(--cp-surface-2,#1A1A1A)]'
              }`}
            >
              <Icon size={14} />
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* Tab 1: Reviews Feed */}
      {activeTab === 'reviews' && (
        <div className="space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={providerFilter}
                onChange={(e) => {
                  setProviderFilter(
                    e.target.value as 'ALL' | CpReputationProvider,
                  )
                  setReviewsPage(1)
                }}
                className="px-3 py-2 rounded-xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] text-xs text-white"
              >
                <option value="ALL">All Providers</option>
                <option value="GOOGLE">GOOGLE</option>
                <option value="FACEBOOK">FACEBOOK</option>
                <option value="MANUAL">MANUAL</option>
              </select>

              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as 'ALL' | CpReviewStatus)
                  setReviewsPage(1)
                }}
                className="px-3 py-2 rounded-xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] text-xs text-white"
              >
                <option value="ALL">All Statuses</option>
                <option value="NEW">NEW</option>
                <option value="REPLIED">REPLIED</option>
                <option value="IGNORED">IGNORED</option>
                <option value="FLAGGED">FLAGGED</option>
              </select>

              <select
                value={minRatingFilter}
                onChange={(e) => {
                  setMinRatingFilter(e.target.value)
                  setReviewsPage(1)
                }}
                className="px-3 py-2 rounded-xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] text-xs text-white"
              >
                <option value="">Any Rating</option>
                <option value="5">5 Stars</option>
                <option value="4">4+ Stars</option>
                <option value="3">3+ Stars</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative flex-1 sm:w-60">
                <Search
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--cp-text-3,#666)]"
                />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value)
                    setReviewsPage(1)
                  }}
                  placeholder="Search reviewer or text..."
                  className="w-full pl-8 pr-3 py-2 rounded-xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] text-xs text-white focus:outline-none focus:border-[var(--cp-primary,#10B981)]"
                />
              </div>

              <button
                type="button"
                onClick={() => setIngestOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--cp-surface,#141414)] hover:bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs font-semibold text-white shrink-0"
              >
                <MessageSquarePlus size={14} className="text-[#10B981]" />
                Log Review
              </button>
            </div>
          </div>

          {loadingReviews ? (
            <div className="space-y-3">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-28 rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] animate-pulse"
                />
              ))}
            </div>
          ) : reviews.length === 0 ? (
            <CpEmptyState
              icon={<Star size={26} />}
              title="No external reviews yet"
              description="Sync a connected Google/Facebook source or log a customer review manually."
            />
          ) : (
            <div className="space-y-3">
              {reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="p-4 rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="text-sm font-bold text-white">
                          {rev.reviewerName}
                        </h4>
                        <CpStatusBadge status={rev.provider} />
                        <CpStatusBadge status={rev.status} />
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-0.5">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              size={13}
                              className={
                                star <= rev.rating
                                  ? 'text-amber-400 fill-amber-400'
                                  : 'text-neutral-600'
                              }
                            />
                          ))}
                        </div>
                        <span className="text-[11px] text-[var(--cp-text-3,#777)]">
                          {rev.source?.displayName ? `${rev.source.displayName} • ` : ''}
                          {formatRelativeTime(rev.reviewCreatedAt)}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setReplyReview(rev)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--cp-primary,#10B981)]/15 hover:bg-[var(--cp-primary,#10B981)]/25 border border-[var(--cp-primary,#10B981)]/30 text-[#10B981] text-xs font-semibold shrink-0"
                    >
                      {rev.replyText ? 'Edit Reply' : 'Reply / AI Draft'}
                    </button>
                  </div>

                  {rev.comment && (
                    <p className="text-xs text-[var(--cp-text-1,#FFF)] leading-relaxed">
                      {rev.comment}
                    </p>
                  )}

                  {rev.replyText && (
                    <div className="p-3 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] space-y-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#10B981]">
                        Your Response
                      </span>
                      <p className="text-xs text-[var(--cp-text-2,#CCC)]">
                        {rev.replyText}
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {reviewsMeta && reviewsMeta.totalPages > 1 && (
            <div className="flex items-center justify-between text-xs text-[var(--cp-text-3,#888)] pt-2">
              <span>
                Page {reviewsMeta.page} of {reviewsMeta.totalPages}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={reviewsPage <= 1}
                  onClick={() => setReviewsPage((p) => Math.max(1, p - 1))}
                  className="p-1.5 rounded-lg hover:bg-[var(--cp-surface,#141414)] disabled:opacity-40"
                >
                  <ChevronLeft size={14} />
                </button>
                <button
                  type="button"
                  disabled={reviewsPage >= reviewsMeta.totalPages}
                  onClick={() => setReviewsPage((p) => p + 1)}
                  className="p-1.5 rounded-lg hover:bg-[var(--cp-surface,#141414)] disabled:opacity-40"
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Sources */}
      {activeTab === 'sources' && (
        <div className="space-y-4">
          {sources.length === 0 ? (
            <CpEmptyState
              icon={<Link2 size={26} />}
              title="No review sources configured"
              description="Add your Google Business Profile, Facebook Page, or custom review link to start tracking reviews."
              action={
                canManageStaff && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingSource(null)
                      setSourceModalOpen(true)
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--cp-primary,#10B981)] text-white text-xs font-semibold"
                  >
                    <Plus size={14} /> Connect Review Source
                  </button>
                )
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {sources.map((src) => (
                <div
                  key={src.id}
                  className="p-4 rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="text-sm font-bold text-white truncate">
                          {src.displayName}
                        </h4>
                        <CpStatusBadge status={src.provider} />
                        <CpStatusBadge
                          status={src.isActive ? 'ACTIVE' : 'INACTIVE'}
                        />
                      </div>
                      <p className="text-[11px] text-[var(--cp-text-3,#888)] truncate">
                        {src.reviewUrl}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard
                            .writeText(src.reviewUrl)
                            .then(() => toast.success('Review link copied'))
                        }}
                        className="p-1.5 rounded-lg text-[var(--cp-text-2,#999)] hover:text-white hover:bg-[var(--cp-surface-2,#1A1A1A)]"
                        title="Copy review URL"
                      >
                        <Copy size={13} />
                      </button>
                      <a
                        href={src.reviewUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1.5 rounded-lg text-[var(--cp-text-2,#999)] hover:text-white hover:bg-[var(--cp-surface-2,#1A1A1A)]"
                        title="Open review URL"
                      >
                        <ExternalLink size={13} />
                      </a>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--cp-text-3,#888)]">
                    {src.hasOAuthTokens && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400">
                        <ShieldCheck size={11} /> OAuth Connected
                      </span>
                    )}
                    {src.lastSyncedAt && (
                      <span>
                        Last synced {formatRelativeTime(src.lastSyncedAt)}
                      </span>
                    )}
                  </div>

                  {canManageStaff && (
                    <div className="flex items-center justify-between pt-2 border-t border-[var(--cp-border,#222)]">
                      <button
                        type="button"
                        disabled={syncingId === src.id || src.provider === 'MANUAL'}
                        onClick={() => handleSyncSource(src.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] hover:bg-neutral-800 border border-[var(--cp-border,#222)] text-xs text-white disabled:opacity-40"
                      >
                        <RefreshCw
                          size={12}
                          className={syncingId === src.id ? 'animate-spin' : ''}
                        />
                        {syncingId === src.id ? 'Syncing...' : 'Sync Reviews'}
                      </button>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingSource(src)
                            setSourceModalOpen(true)
                          }}
                          className="p-1.5 rounded-lg text-[var(--cp-text-2,#999)] hover:text-white hover:bg-[var(--cp-surface-2,#1A1A1A)]"
                        >
                          <Edit3 size={13} />
                        </button>
                        {confirmDeleteSourceId === src.id ? (
                          <button
                            type="button"
                            onClick={() => handleDeleteSource(src.id)}
                            className="px-2 py-1 rounded bg-red-600 text-white text-[10px] font-semibold"
                          >
                            Confirm
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteSourceId(src.id)}
                            className="p-1.5 rounded-lg text-red-400/80 hover:text-red-400 hover:bg-red-500/10"
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Review Invitations */}
      {activeTab === 'requests' && (
        <div className="rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] overflow-hidden">
          {loadingRequests ? (
            <div className="p-6 space-y-2">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-10 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] animate-pulse"
                />
              ))}
            </div>
          ) : requests.length === 0 ? (
            <CpEmptyState
              icon={<Send size={26} />}
              title="No review invitations sent yet"
              description="Send Email, SMS, or WhatsApp review requests directly to happy clients."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--cp-border,#222)] text-[10px] uppercase tracking-wider text-[var(--cp-text-3,#777)]">
                    <th className="px-4 py-3 font-semibold">Channel</th>
                    <th className="px-4 py-3 font-semibold">Recipient</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Message</th>
                    <th className="px-4 py-3 font-semibold">Sent</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--cp-border,#222)] text-xs">
                  {requests.map((req) => (
                    <tr
                      key={req.id}
                      className="hover:bg-[var(--cp-surface-2,#1A1A1A)]/60"
                    >
                      <td className="px-4 py-3">
                        <CpStatusBadge status={req.channel} />
                      </td>
                      <td className="px-4 py-3 font-medium text-white">
                        {req.recipient}
                      </td>
                      <td className="px-4 py-3">
                        <CpStatusBadge status={req.status} />
                      </td>
                      <td className="px-4 py-3 text-[var(--cp-text-2,#999)] max-w-xs truncate">
                        {req.message || req.subject || '-'}
                      </td>
                      <td className="px-4 py-3 text-[var(--cp-text-3,#888)] whitespace-nowrap">
                        {formatRelativeTime(req.sentAt || req.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {requestsMeta && requestsMeta.totalPages > 1 && (
            <div className="px-4 py-3 border-t border-[var(--cp-border,#222)] flex items-center justify-between text-xs text-[var(--cp-text-3,#888)]">
              <span>
                Page {requestsMeta.page} of {requestsMeta.totalPages}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={requestsPage <= 1}
                  onClick={() => setRequestsPage((p) => Math.max(1, p - 1))}
                  className="p-1.5 rounded-lg hover:bg-[var(--cp-surface-2,#1A1A1A)] disabled:opacity-40"
                >
                  <ChevronLeft size={14} />
                </button>
                <button
                  type="button"
                  disabled={requestsPage >= requestsMeta.totalPages}
                  onClick={() => setRequestsPage((p) => p + 1)}
                  className="p-1.5 rounded-lg hover:bg-[var(--cp-surface-2,#1A1A1A)] disabled:opacity-40"
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modals */}
      <ReputationSourceModal
        open={sourceModalOpen}
        onOpenChange={setSourceModalOpen}
        source={editingSource}
        onSaved={loadOverviewAndSources}
      />

      <IngestReviewModal
        open={ingestOpen}
        onOpenChange={setIngestOpen}
        sources={sources}
        onIngested={() => {
          loadOverviewAndSources()
          loadReviews()
        }}
      />

      <ReviewReplyModal
        open={Boolean(replyReview)}
        onOpenChange={(val) => {
          if (!val) setReplyReview(null)
        }}
        review={replyReview}
        onReplied={() => {
          loadOverviewAndSources()
          loadReviews()
        }}
      />

      <SendReviewRequestModal
        open={requestOpen}
        onOpenChange={setRequestOpen}
        sources={sources}
        onSent={() => {
          loadOverviewAndSources()
          loadRequests()
        }}
      />
    </div>
  )
}
