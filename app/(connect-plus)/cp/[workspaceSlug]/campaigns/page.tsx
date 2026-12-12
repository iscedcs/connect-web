'use client'

import { Suspense, useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { toast } from 'sonner'
import {
  Ban,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Edit3,
  FileText,
  Gauge,
  Mail,
  Plus,
  Search,
  Send,
  ShieldAlert,
  ShieldOff,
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
import { CampaignFormModal } from '@/components/cp/campaigns/CampaignFormModal'
import { CampaignSendModal } from '@/components/cp/campaigns/CampaignSendModal'
import { CampaignAnalyticsModal } from '@/components/cp/campaigns/CampaignAnalyticsModal'
import { TemplateFormModal } from '@/components/cp/campaigns/TemplateFormModal'
import { MeteringPanel } from '@/components/cp/metering/MeteringPanel'
import { CAMPAIGN_STATUS_FILTERS } from '@/components/cp/campaigns/campaign-constants'
import { extractArray } from '@/components/cp/messaging/messaging-constants'
import type {
  CpEmailCampaign,
  CpEmailCampaignStatus,
  CpEmailTemplate,
  CpEmailUnsubscribe,
  CpPaginatedMeta,
} from '@/lib/types/cp'

type ActiveTab = 'campaigns' | 'templates' | 'unsubscribes' | 'metering'

function CampaignsPageInner() {
  const searchParams = useSearchParams()
  const { workspaceId } = useCpWorkspaceStore()
  const { isClient, canManageStaff } = useCpRole()

  const initialTab = searchParams.get('tab') as ActiveTab | null
  const [activeTab, setActiveTab] = useState<ActiveTab>(
    initialTab &&
      ['campaigns', 'templates', 'unsubscribes', 'metering'].includes(
        initialTab,
      )
      ? initialTab
      : 'campaigns',
  )

  useEffect(() => {
    const tabParam = searchParams.get('tab') as ActiveTab | null
    if (
      tabParam &&
      ['campaigns', 'templates', 'unsubscribes', 'metering'].includes(tabParam)
    ) {
      setActiveTab(tabParam)
    }
  }, [searchParams])

  // Campaigns state
  const [campaigns, setCampaigns] = useState<CpEmailCampaign[]>([])
  const [campaignsMeta, setCampaignsMeta] = useState<CpPaginatedMeta | null>(null)
  const [campaignPage, setCampaignPage] = useState(1)
  const [statusFilter, setStatusFilter] = useState<'ALL' | CpEmailCampaignStatus>(
    'ALL',
  )
  const [campaignSearch, setCampaignSearch] = useState('')
  const [loadingCampaigns, setLoadingCampaigns] = useState(true)

  // Templates state
  const [templates, setTemplates] = useState<CpEmailTemplate[]>([])
  const [templatesMeta, setTemplatesMeta] = useState<CpPaginatedMeta | null>(null)
  const [templatePage, setTemplatePage] = useState(1)
  const [loadingTemplates, setLoadingTemplates] = useState(false)

  // Suppression list state
  const [unsubscribes, setUnsubscribes] = useState<CpEmailUnsubscribe[]>([])
  const [unsubMeta, setUnsubMeta] = useState<CpPaginatedMeta | null>(null)
  const [unsubPage, setUnsubPage] = useState(1)
  const [loadingUnsub, setLoadingUnsub] = useState(false)

  // Modals
  const [campaignFormOpen, setCampaignFormOpen] = useState(false)
  const [editingCampaign, setEditingCampaign] =
    useState<CpEmailCampaign | null>(null)
  const [prefillTemplate, setPrefillTemplate] =
    useState<CpEmailTemplate | null>(null)
  const [sendModalCampaign, setSendModalCampaign] =
    useState<CpEmailCampaign | null>(null)
  const [analyticsCampaign, setAnalyticsCampaign] =
    useState<CpEmailCampaign | null>(null)
  const [templateModalOpen, setTemplateModalOpen] = useState(false)
  const [editingTemplate, setEditingTemplate] =
    useState<CpEmailTemplate | null>(null)
  const [confirmDeleteCampaignId, setConfirmDeleteCampaignId] = useState<
    string | null
  >(null)
  const [confirmDeleteTemplateId, setConfirmDeleteTemplateId] = useState<
    string | null
  >(null)

  const loadCampaigns = useCallback(async () => {
    if (!workspaceId || isClient) return
    setLoadingCampaigns(true)
    try {
      const res = await cpApi.get<{
        data: CpEmailCampaign[]
        meta?: CpPaginatedMeta
      }>(URLS.campaigns.list, {
        params: {
          page: campaignPage,
          limit: 15,
          ...(statusFilter !== 'ALL' ? { status: statusFilter } : {}),
          ...(campaignSearch.trim() ? { search: campaignSearch.trim() } : {}),
        },
      })
      setCampaigns(extractArray<CpEmailCampaign>(res.data, ['data']))
      setCampaignsMeta(res.data?.meta ?? null)
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to load email campaigns',
      )
    } finally {
      setLoadingCampaigns(false)
    }
  }, [workspaceId, isClient, campaignPage, statusFilter, campaignSearch])

  const loadTemplates = useCallback(async () => {
    if (!workspaceId || isClient) return
    setLoadingTemplates(true)
    try {
      const res = await cpApi.get<{
        data: CpEmailTemplate[]
        meta?: CpPaginatedMeta
      }>(URLS.campaigns.templates, {
        params: { page: templatePage, limit: 20 },
      })
      setTemplates(extractArray<CpEmailTemplate>(res.data, ['data']))
      setTemplatesMeta(res.data?.meta ?? null)
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to load templates',
      )
    } finally {
      setLoadingTemplates(false)
    }
  }, [workspaceId, isClient, templatePage])

  const loadUnsubscribes = useCallback(async () => {
    if (!workspaceId || isClient) return
    setLoadingUnsub(true)
    try {
      const res = await cpApi.get<{
        data: CpEmailUnsubscribe[]
        meta?: CpPaginatedMeta
      }>(URLS.campaigns.unsubscribes, {
        params: { page: unsubPage, limit: 20 },
      })
      setUnsubscribes(extractArray<CpEmailUnsubscribe>(res.data, ['data']))
      setUnsubMeta(res.data?.meta ?? null)
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to load suppression list',
      )
    } finally {
      setLoadingUnsub(false)
    }
  }, [workspaceId, isClient, unsubPage])

  useEffect(() => {
    loadCampaigns()
  }, [loadCampaigns])

  useEffect(() => {
    loadTemplates()
  }, [loadTemplates])

  useEffect(() => {
    if (activeTab === 'unsubscribes') {
      loadUnsubscribes()
    }
  }, [activeTab, loadUnsubscribes])

  async function handleCancelCampaign(campaign: CpEmailCampaign) {
    try {
      const url = URLS.campaigns.cancel.replace('{campaignId}', campaign.id)
      await cpApi.patch(url)
      toast.success('Campaign cancelled')
      loadCampaigns()
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to cancel campaign',
      )
    }
  }

  async function handleDeleteCampaign(campaignId: string) {
    try {
      const url = URLS.campaigns.one.replace('{campaignId}', campaignId)
      await cpApi.delete(url)
      toast.success('Campaign deleted')
      setConfirmDeleteCampaignId(null)
      loadCampaigns()
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to delete campaign',
      )
    }
  }

  async function handleDeleteTemplate(templateId: string) {
    try {
      const url = URLS.campaigns.template_one.replace(
        '{templateId}',
        templateId,
      )
      await cpApi.delete(url)
      toast.success('Template deleted')
      setConfirmDeleteTemplateId(null)
      loadTemplates()
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to delete template',
      )
    }
  }

  if (isClient) {
    return (
      <div className="p-4 lg:p-8 max-w-4xl mx-auto">
        <CpEmptyState
          icon={<ShieldAlert size={28} />}
          title="Staff Access Required"
          description="Email marketing campaigns and communication metering are only available to workspace staff and administrators."
        />
      </div>
    )
  }

  return (
    <div className="p-4 lg:p-6 max-w-7xl mx-auto space-y-5">
      <CpPageHeader
        title="Email Campaigns & Metering"
        subtitle="Create segmented email blasts, track opens/clicks, manage templates, and monitor monthly communication quotas."
        rightAction={
          canManageStaff && (
            <div className="flex items-center gap-2">
              {activeTab === 'templates' ? (
                <button
                  type="button"
                  onClick={() => {
                    setEditingTemplate(null)
                    setTemplateModalOpen(true)
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--cp-primary,#10B981)] hover:opacity-90 text-xs font-semibold text-white"
                >
                  <Plus size={14} /> New Template
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setEditingCampaign(null)
                    setPrefillTemplate(null)
                    setCampaignFormOpen(true)
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--cp-primary,#10B981)] hover:opacity-90 text-xs font-semibold text-white"
                >
                  <Plus size={14} /> New Campaign
                </button>
              )}
            </div>
          )
        }
      />

      {/* Tabs */}
      <div className="flex items-center gap-1.5 border-b border-[var(--cp-border,#222)] overflow-x-auto pb-2">
        {(
          [
            { id: 'campaigns', label: 'Campaigns', icon: Mail },
            { id: 'templates', label: 'Templates', icon: FileText },
            { id: 'unsubscribes', label: 'Suppression List', icon: ShieldOff },
            { id: 'metering', label: 'Usage & Credits', icon: Gauge },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon
          const selected = activeTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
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

      {/* Tab 1: Campaigns */}
      {activeTab === 'campaigns' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 overflow-x-auto">
              {CAMPAIGN_STATUS_FILTERS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    setStatusFilter(opt.value)
                    setCampaignPage(1)
                  }}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold whitespace-nowrap ${
                    statusFilter === opt.value
                      ? 'bg-neutral-800 text-white border border-neutral-600'
                      : 'text-[var(--cp-text-3,#888)] hover:text-white hover:bg-[var(--cp-surface-2,#1A1A1A)]'
                  }`}
                >
                  {opt.label}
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
                value={campaignSearch}
                onChange={(e) => {
                  setCampaignSearch(e.target.value)
                  setCampaignPage(1)
                }}
                placeholder="Search campaigns..."
                className="w-full pl-8 pr-3 py-2 rounded-xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] text-xs text-[var(--cp-text-1,#FFF)] focus:outline-none focus:border-[var(--cp-primary,#10B981)]"
              />
            </div>
          </div>

          {loadingCampaigns ? (
            <div className="space-y-3">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-24 rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] animate-pulse"
                />
              ))}
            </div>
          ) : campaigns.length === 0 ? (
            <CpEmptyState
              icon={<Mail size={26} />}
              title="No email campaigns yet"
              description="Draft an email campaign to engage leads and clients with dynamic merge tags and analytics."
              action={
                canManageStaff && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCampaign(null)
                      setPrefillTemplate(null)
                      setCampaignFormOpen(true)
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--cp-primary,#10B981)] text-white text-xs font-semibold"
                  >
                    <Plus size={14} /> Create First Campaign
                  </button>
                )
              }
            />
          ) : (
            <div className="space-y-3">
              {campaigns.map((camp) => {
                const canSendOrEdit =
                  camp.status === 'DRAFT' || camp.status === 'SCHEDULED'
                const canCancel =
                  camp.status !== 'SENT' && camp.status !== 'CANCELLED'

                return (
                  <div
                    key={camp.id}
                    className="p-4 rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-bold text-[var(--cp-text-1,#FFF)] truncate">
                          {camp.name}
                        </h3>
                        <CpStatusBadge status={camp.status} />
                        {camp.audienceFilter?.entityType && (
                          <span className="text-[10px] px-2 py-0.5 rounded bg-[var(--cp-surface-2,#1A1A1A)] text-[var(--cp-text-2,#999)] border border-[var(--cp-border,#222)]">
                            Audience: {camp.audienceFilter.entityType}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[var(--cp-text-2,#AAA)] truncate">
                        Subject: {camp.subject}
                      </p>
                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--cp-text-3,#777)]">
                        <span>Recipients: {camp.totalRecipients}</span>
                        <span>Sent: {camp.sentCount}</span>
                        <span>Failed: {camp.failedCount}</span>
                        {camp.scheduledAt && (
                          <span>
                            Scheduled:{' '}
                            {new Date(camp.scheduledAt).toLocaleString()}
                          </span>
                        )}
                        <span>Created {formatRelativeTime(camp.createdAt)}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setAnalyticsCampaign(camp)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] hover:bg-neutral-800 border border-[var(--cp-border,#222)] text-xs text-[var(--cp-text-1,#FFF)]"
                      >
                        <BarChart3 size={13} /> Analytics
                      </button>

                      {canManageStaff && canSendOrEdit && (
                        <>
                          <button
                            type="button"
                            onClick={() => setSendModalCampaign(camp)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--cp-primary,#10B981)] hover:opacity-90 text-xs font-semibold text-white"
                          >
                            <Send size={13} /> Preview & Send
                          </button>

                          {camp.status === 'DRAFT' && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingCampaign(camp)
                                setPrefillTemplate(null)
                                setCampaignFormOpen(true)
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] hover:bg-neutral-800 border border-[var(--cp-border,#222)] text-xs text-[var(--cp-text-2,#AAA)]"
                            >
                              <Edit3 size={13} /> Edit
                            </button>
                          )}
                        </>
                      )}

                      {canManageStaff && canCancel && (
                        <button
                          type="button"
                          onClick={() => handleCancelCampaign(camp)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-xs text-amber-300"
                        >
                          <Ban size={13} /> Cancel
                        </button>
                      )}

                      {canManageStaff &&
                        (confirmDeleteCampaignId === camp.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleDeleteCampaign(camp.id)}
                              className="px-2 py-1 rounded bg-red-600 text-white text-[11px] font-semibold"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteCampaignId(null)}
                              className="px-2 py-1 rounded bg-neutral-700 text-neutral-200 text-[11px]"
                            >
                              No
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteCampaignId(camp.id)}
                            className="p-1.5 rounded-lg text-red-400/80 hover:text-red-400 hover:bg-red-500/10"
                            title="Delete campaign"
                          >
                            <Trash2 size={14} />
                          </button>
                        ))}
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {campaignsMeta && campaignsMeta.totalPages > 1 && (
            <div className="flex items-center justify-between text-xs text-[var(--cp-text-3,#888)] pt-2">
              <span>
                Page {campaignsMeta.page} of {campaignsMeta.totalPages}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={campaignPage <= 1}
                  onClick={() => setCampaignPage((p) => Math.max(1, p - 1))}
                  className="p-1.5 rounded-lg hover:bg-[var(--cp-surface,#141414)] disabled:opacity-40"
                >
                  <ChevronLeft size={14} />
                </button>
                <button
                  type="button"
                  disabled={campaignPage >= campaignsMeta.totalPages}
                  onClick={() => setCampaignPage((p) => p + 1)}
                  className="p-1.5 rounded-lg hover:bg-[var(--cp-surface,#141414)] disabled:opacity-40"
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Templates */}
      {activeTab === 'templates' && (
        <div className="space-y-4">
          {loadingTemplates ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-36 rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] animate-pulse"
                />
              ))}
            </div>
          ) : templates.length === 0 ? (
            <CpEmptyState
              icon={<FileText size={26} />}
              title="No email templates yet"
              description="Save reusable HTML templates with merge variables to speed up future campaigns."
              action={
                canManageStaff && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingTemplate(null)
                      setTemplateModalOpen(true)
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--cp-primary,#10B981)] text-white text-xs font-semibold"
                  >
                    <Plus size={14} /> Create Template
                  </button>
                )
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {templates.map((tpl) => (
                <div
                  key={tpl.id}
                  className="p-4 rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-sm font-bold text-[var(--cp-text-1,#FFF)] truncate">
                        {tpl.name}
                      </h4>
                      {tpl.category && (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[var(--cp-surface-2,#1A1A1A)] text-[#10B981] border border-[var(--cp-border,#222)] shrink-0">
                          {tpl.category}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[var(--cp-text-2,#999)] line-clamp-2">
                      {tpl.subject}
                    </p>
                    <p className="text-[10px] text-[var(--cp-text-3,#777)]">
                      Created {formatRelativeTime(tpl.createdAt)}
                    </p>
                  </div>

                  {canManageStaff && (
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--cp-border,#222)]">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCampaign(null)
                          setPrefillTemplate(tpl)
                          setCampaignFormOpen(true)
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--cp-primary,#10B981)]/15 hover:bg-[var(--cp-primary,#10B981)]/25 text-[#10B981] text-[11px] font-semibold"
                      >
                        <Mail size={12} /> Use in Campaign
                      </button>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingTemplate(tpl)
                            setTemplateModalOpen(true)
                          }}
                          className="p-1.5 rounded-lg text-[var(--cp-text-2,#999)] hover:text-white hover:bg-[var(--cp-surface-2,#1A1A1A)]"
                          title="Edit template"
                        >
                          <Edit3 size={13} />
                        </button>
                        {confirmDeleteTemplateId === tpl.id ? (
                          <button
                            type="button"
                            onClick={() => handleDeleteTemplate(tpl.id)}
                            className="px-2 py-1 rounded bg-red-600 text-white text-[10px] font-semibold"
                          >
                            Confirm
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteTemplateId(tpl.id)}
                            className="p-1.5 rounded-lg text-red-400/80 hover:text-red-400 hover:bg-red-500/10"
                            title="Delete template"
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

          {templatesMeta && templatesMeta.totalPages > 1 && (
            <div className="flex items-center justify-between text-xs text-[var(--cp-text-3,#888)] pt-2">
              <span>
                Page {templatesMeta.page} of {templatesMeta.totalPages}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={templatePage <= 1}
                  onClick={() => setTemplatePage((p) => Math.max(1, p - 1))}
                  className="p-1.5 rounded-lg hover:bg-[var(--cp-surface,#141414)] disabled:opacity-40"
                >
                  <ChevronLeft size={14} />
                </button>
                <button
                  type="button"
                  disabled={templatePage >= templatesMeta.totalPages}
                  onClick={() => setTemplatePage((p) => p + 1)}
                  className="p-1.5 rounded-lg hover:bg-[var(--cp-surface,#141414)] disabled:opacity-40"
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Suppression List */}
      {activeTab === 'unsubscribes' && (
        <div className="rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] overflow-hidden">
          <div className="p-4 border-b border-[var(--cp-border,#222)] flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-[var(--cp-text-1,#FFF)]">
                Email Suppression & Unsubscribe List
              </h3>
              <p className="text-xs text-[var(--cp-text-3,#888)]">
                Contacts listed here are automatically excluded from all future
                email campaigns.
              </p>
            </div>
            <span className="text-xs font-mono text-[var(--cp-text-3,#888)]">
              {unsubMeta?.total ?? unsubscribes.length} suppressed
            </span>
          </div>

          {loadingUnsub ? (
            <div className="p-6 space-y-2">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-10 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] animate-pulse"
                />
              ))}
            </div>
          ) : unsubscribes.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-xs text-[var(--cp-text-3,#888)]">
                No suppressed or unsubscribed email addresses yet.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--cp-border,#222)] text-[10px] uppercase tracking-wider text-[var(--cp-text-3,#777)]">
                    <th className="px-4 py-3 font-semibold">Email</th>
                    <th className="px-4 py-3 font-semibold">Reason</th>
                    <th className="px-4 py-3 font-semibold">Source Campaign</th>
                    <th className="px-4 py-3 font-semibold">Unsubscribed</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--cp-border,#222)] text-xs">
                  {unsubscribes.map((u) => (
                    <tr
                      key={u.id}
                      className="hover:bg-[var(--cp-surface-2,#1A1A1A)]/60"
                    >
                      <td className="px-4 py-3 font-medium text-[var(--cp-text-1,#FFF)]">
                        {u.email}
                      </td>
                      <td className="px-4 py-3 text-[var(--cp-text-2,#999)]">
                        {u.reason || 'Recipient unsubscribed'}
                      </td>
                      <td className="px-4 py-3 font-mono text-[var(--cp-text-3,#777)]">
                        {u.sourceCampaignId || '-'}
                      </td>
                      <td className="px-4 py-3 text-[var(--cp-text-3,#888)] whitespace-nowrap">
                        {formatRelativeTime(u.unsubscribedAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {unsubMeta && unsubMeta.totalPages > 1 && (
            <div className="px-4 py-3 border-t border-[var(--cp-border,#222)] flex items-center justify-between text-xs text-[var(--cp-text-3,#888)]">
              <span>
                Page {unsubMeta.page} of {unsubMeta.totalPages}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={unsubPage <= 1}
                  onClick={() => setUnsubPage((p) => Math.max(1, p - 1))}
                  className="p-1.5 rounded-lg hover:bg-[var(--cp-surface-2,#1A1A1A)] disabled:opacity-40"
                >
                  <ChevronLeft size={14} />
                </button>
                <button
                  type="button"
                  disabled={unsubPage >= unsubMeta.totalPages}
                  onClick={() => setUnsubPage((p) => p + 1)}
                  className="p-1.5 rounded-lg hover:bg-[var(--cp-surface-2,#1A1A1A)] disabled:opacity-40"
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 4: Usage & Credits (Metering) */}
      {activeTab === 'metering' && (
        <MeteringPanel workspaceId={workspaceId} canManage={canManageStaff} />
      )}

      {/* Modals */}
      <CampaignFormModal
        open={campaignFormOpen}
        onOpenChange={setCampaignFormOpen}
        campaign={editingCampaign}
        initialTemplate={prefillTemplate}
        templates={templates}
        onSaved={loadCampaigns}
      />

      <CampaignSendModal
        open={Boolean(sendModalCampaign)}
        onOpenChange={(val) => {
          if (!val) setSendModalCampaign(null)
        }}
        campaign={sendModalCampaign}
        onSent={loadCampaigns}
        onOpenMetering={() => setActiveTab('metering')}
      />

      <CampaignAnalyticsModal
        open={Boolean(analyticsCampaign)}
        onOpenChange={(val) => {
          if (!val) setAnalyticsCampaign(null)
        }}
        campaign={analyticsCampaign}
      />

      <TemplateFormModal
        open={templateModalOpen}
        onOpenChange={setTemplateModalOpen}
        template={editingTemplate}
        onSaved={loadTemplates}
      />
    </div>
  )
}

export default function CampaignsPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6 max-w-7xl mx-auto">
          <div className="h-40 rounded-2xl bg-[var(--cp-surface,#141414)] animate-pulse" />
        </div>
      }
    >
      <CampaignsPageInner />
    </Suspense>
  )
}
