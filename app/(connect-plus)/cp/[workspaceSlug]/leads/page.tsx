'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  CheckCircle2,
  Columns3,
  DollarSign,
  Plus,
  Search,
  Settings2,
  Table as TableIcon,
  Tag as TagIcon,
  Trash2,
  TrendingUp,
  Users,
  XCircle,
} from 'lucide-react'
import { toast } from 'sonner'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import { useCpWorkspaceStore } from '@/stores/cp-workspace.store'
import { useCpRole } from '@/hooks/cp/useCpRole'
import { CpPageHeader } from '@/components/cp/shared/CpPageHeader'
import { CpStatCard } from '@/components/cp/shared/CpStatCard'
import { CpStatusBadge } from '@/components/cp/shared/CpStatusBadge'
import { Dialog } from '@/components/cp/shared/Dialog'
import { TagChip } from '@/components/cp/tags/TagChip'
import { TagManagerModal } from '@/components/cp/tags/TagManagerModal'
import { PipelineManagerModal } from '@/components/cp/leads/PipelineManagerModal'
import { LeadFormModal } from '@/components/cp/leads/LeadFormModal'
import { LeadDetailModal } from '@/components/cp/leads/LeadDetailModal'
import type {
  CpLead,
  CpPipeline,
  CpPipelineBoard,
  CpTag,
} from '@/lib/types/cp'

export default function LeadsPipelinePage() {
  const { workspaceId } = useCpWorkspaceStore()
  const { isClient, canManageStaff } = useCpRole()

  const [viewMode, setViewMode] = useState<'kanban' | 'table'>('kanban')
  const [pipelines, setPipelines] = useState<CpPipeline[]>([])
  const [selectedPipelineId, setSelectedPipelineId] = useState<string>('')
  const [board, setBoard] = useState<CpPipelineBoard | null>(null)
  const [leads, setLeads] = useState<CpLead[]>([])
  const [tags, setTags] = useState<CpTag[]>([])
  const [loading, setLoading] = useState(true)

  // Filters
  const [search, setSearch] = useState('')
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([])
  const [tagMatch, setTagMatch] = useState<'any' | 'all'>('any')
  const [statusFilter, setStatusFilter] = useState('')
  const [minDealValue, setMinDealValue] = useState('')
  const [maxDealValue, setMaxDealValue] = useState('')
  const [sortBy, setSortBy] = useState<'createdAt' | 'dealValue' | 'stageEnteredAt' | 'updatedAt'>('createdAt')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc')

  // Bulk selection (Table view)
  const [selectedLeadIds, setSelectedLeadIds] = useState<string[]>([])
  const [bulkTagId, setBulkTagId] = useState('')
  const [bulkBusy, setBulkBusy] = useState(false)

  // Drag state
  const [draggingLeadId, setDraggingLeadId] = useState<string | null>(null)
  const [dragOverStageId, setDragOverStageId] = useState<string | null>(null)

  // Modals
  const [showTagManager, setShowTagManager] = useState(false)
  const [showPipelineManager, setShowPipelineManager] = useState(false)
  const [showLeadForm, setShowLeadForm] = useState(false)
  const [editingLead, setEditingLead] = useState<CpLead | null>(null)
  const [detailLead, setDetailLead] = useState<CpLead | null>(null)
  const [rejectingLead, setRejectingLead] = useState<CpLead | null>(null)
  const [rejectReason, setRejectReason] = useState('')
  const [processing, setProcessing] = useState(false)

  const loadMeta = useCallback(async () => {
    if (!workspaceId || isClient) return
    try {
      const [pipesRes, tagsRes] = await Promise.all([
        cpApi.get<any>(URLS.pipelines.all),
        cpApi.get<any>(URLS.tags.all),
      ])
      const pipeList: CpPipeline[] = Array.isArray(pipesRes.data)
        ? pipesRes.data
        : pipesRes.data?.pipelines || pipesRes.data?.data || []
      const tagList: CpTag[] = Array.isArray(tagsRes.data)
        ? tagsRes.data
        : tagsRes.data?.tags || tagsRes.data?.data || []

      setPipelines(pipeList)
      setTags(tagList)
      setSelectedPipelineId((prev) => {
        if (prev && pipeList.some((p) => p.id === prev)) return prev
        const def = pipeList.find((p) => p.isDefault) || pipeList[0]
        return def?.id || ''
      })
    } catch (err: any) {
      toast.error(err.message || 'Failed to load pipelines and tags')
    }
  }, [workspaceId, isClient])

  const loadData = useCallback(async () => {
    if (!workspaceId || isClient) return
    setLoading(true)
    try {
      if (viewMode === 'kanban') {
        if (!selectedPipelineId) {
          setBoard(null)
          setLoading(false)
          return
        }
        const params = new URLSearchParams()
        if (search.trim()) params.set('search', search.trim())
        if (selectedTagIds.length > 0) {
          params.set('tagIds', selectedTagIds.join(','))
          params.set('tagMatch', tagMatch)
        }
        if (statusFilter) params.set('status', statusFilter)

        const qs = params.toString()
        const url =
          URLS.pipelines.board.replace('{pipelineId}', selectedPipelineId) +
          (qs ? `?${qs}` : '')
        const res = await cpApi.get<CpPipelineBoard>(url)
        setBoard(res.data)
      } else {
        const params = new URLSearchParams()
        if (selectedPipelineId) params.set('pipelineId', selectedPipelineId)
        if (search.trim()) params.set('search', search.trim())
        if (selectedTagIds.length > 0) {
          params.set('tagIds', selectedTagIds.join(','))
          params.set('tagMatch', tagMatch)
        }
        if (statusFilter) params.set('status', statusFilter)
        if (minDealValue.trim()) params.set('minDealValue', minDealValue.trim())
        if (maxDealValue.trim()) params.set('maxDealValue', maxDealValue.trim())
        params.set('sortBy', sortBy)
        params.set('sortOrder', sortOrder)

        const res = await cpApi.get<any>(`${URLS.leads.all}?${params.toString()}`)
        const list: CpLead[] = Array.isArray(res.data)
          ? res.data
          : res.data?.data ?? res.data?.leads ?? []
        setLeads(list)
        setSelectedLeadIds([])
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to load leads')
    } finally {
      setLoading(false)
    }
  }, [
    workspaceId,
    isClient,
    viewMode,
    selectedPipelineId,
    search,
    selectedTagIds,
    tagMatch,
    statusFilter,
    minDealValue,
    maxDealValue,
    sortBy,
    sortOrder,
  ])

  useEffect(() => {
    loadMeta()
  }, [loadMeta])

  useEffect(() => {
    loadData()
  }, [loadData])

  const activePipeline = useMemo(
    () => pipelines.find((p) => p.id === selectedPipelineId) || pipelines[0],
    [pipelines, selectedPipelineId],
  )

  function toggleFilterTag(id: string) {
    setSelectedTagIds((prev) =>
      prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id],
    )
  }

  async function handleMoveStage(leadId: string, targetStageId: string) {
    if (!targetStageId) return

    // Optimistic Kanban update
    const prevBoard = board
    if (board) {
      let movedLead: CpLead | undefined
      const withoutLead = board.stages.map((st) => {
        const found = st.leads.find((l) => l.id === leadId)
        if (found) movedLead = found
        return {
          ...st,
          leads: st.leads.filter((l) => l.id !== leadId),
        }
      })
      if (movedLead) {
        const updatedLead = { ...movedLead, stageId: targetStageId }
        setBoard({
          ...board,
          stages: withoutLead.map((st) =>
            st.id === targetStageId
              ? { ...st, leads: [updatedLead, ...st.leads] }
              : st,
          ),
        })
      }
    }

    try {
      await cpApi.patch(URLS.leads.move_stage.replace('{leadId}', leadId), {
        stageId: targetStageId,
      })
      toast.success('Lead moved')
      loadData()
    } catch (err: any) {
      if (prevBoard) setBoard(prevBoard)
      toast.error(err.message || 'Failed to move lead')
    }
  }

  async function handleValidate(leadId: string) {
    try {
      await cpApi.patch(URLS.leads.validate.replace('{leadId}', leadId))
      toast.success('Lead converted to client!')
      loadData()
    } catch (err: any) {
      toast.error(err.message || 'Failed to validate lead')
    }
  }

  async function handleRejectSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!rejectingLead) return
    setProcessing(true)
    try {
      await cpApi.patch(URLS.leads.reject.replace('{leadId}', rejectingLead.id), {
        reason: rejectReason.trim() || 'Unresponsive / Duplicate',
      })
      toast.success('Lead rejected')
      setRejectingLead(null)
      setRejectReason('')
      loadData()
    } catch (err: any) {
      toast.error(err.message || 'Failed to reject lead')
    } finally {
      setProcessing(false)
    }
  }

  async function handleDelete(leadId: string) {
    if (!confirm('Are you sure you want to delete this lead record?')) return
    try {
      await cpApi.delete(URLS.leads.temporal_delete.replace('{leadId}', leadId))
      toast.success('Lead deleted')
      loadData()
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete lead')
    }
  }

  async function handleBulkTags(action: 'add' | 'remove') {
    if (!bulkTagId || selectedLeadIds.length === 0) return
    setBulkBusy(true)
    try {
      await cpApi.post(URLS.tags.bulk, {
        entityType: 'LEAD',
        entityIds: selectedLeadIds,
        ...(action === 'add'
          ? { addTagIds: [bulkTagId] }
          : { removeTagIds: [bulkTagId] }),
      })
      toast.success(
        action === 'add'
          ? `Tag added to ${selectedLeadIds.length} lead(s)`
          : `Tag removed from ${selectedLeadIds.length} lead(s)`,
      )
      setBulkTagId('')
      loadData()
    } catch (err: any) {
      toast.error(err.message || 'Failed to update tags')
    } finally {
      setBulkBusy(false)
    }
  }

  if (isClient) {
    return (
      <div className="p-4 lg:p-8 max-w-4xl mx-auto">
        <div className="p-8 rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] text-center space-y-2">
          <h2 className="text-base font-bold text-white">Restricted Access</h2>
          <p className="text-xs text-[var(--cp-text-2,#888)]">
            Sales pipelines and leads are only available to workspace staff and administrators.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-4 lg:p-8 max-w-[1400px] mx-auto space-y-6">
      {/* Header & Top Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <CpPageHeader
          title="Sales Pipelines & Leads"
          subtitle="Track deals across customizable stages, apply smart tag filters, and convert leads to clients"
        />

        <div className="flex flex-wrap items-center gap-2">
          {pipelines.length > 0 && (
            <select
              value={selectedPipelineId}
              onChange={(e) => setSelectedPipelineId(e.target.value)}
              className="px-3 py-2 text-xs font-semibold rounded-xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#2A2A2A)] text-white outline-none"
            >
              {pipelines.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          )}

          <div className="inline-flex rounded-xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] p-1">
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                viewMode === 'kanban'
                  ? 'bg-[var(--cp-primary,#10B981)] text-white'
                  : 'text-[var(--cp-text-2,#AAA)] hover:text-white'
              }`}
            >
              <Columns3 size={14} />
              <span>Kanban</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                viewMode === 'table'
                  ? 'bg-[var(--cp-primary,#10B981)] text-white'
                  : 'text-[var(--cp-text-2,#AAA)] hover:text-white'
              }`}
            >
              <TableIcon size={14} />
              <span>Table</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowTagManager(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#2A2A2A)] text-[var(--cp-text-1,#FFF)] hover:bg-[var(--cp-surface-2,#1A1A1A)]"
          >
            <TagIcon size={14} />
            <span>Tags</span>
          </button>

          {canManageStaff && (
            <button
              type="button"
              onClick={() => setShowPipelineManager(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#2A2A2A)] text-[var(--cp-text-1,#FFF)] hover:bg-[var(--cp-surface-2,#1A1A1A)]"
            >
              <Settings2 size={14} />
              <span>Manage Pipelines</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setEditingLead(null)
              setShowLeadForm(true)
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-[var(--cp-primary,#10B981)] text-white hover:opacity-90"
          >
            <Plus size={15} />
            <span>New Lead</span>
          </button>
        </div>
      </div>

      {/* Summary Cards (from board summary) */}
      {board && viewMode === 'kanban' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <CpStatCard
            title="Pipeline Leads"
            value={board.summary.totalLeads}
            icon={Users}
            accent="blue"
          />
          <CpStatCard
            title="Total Deal Value"
            value={`₦${Number(board.summary.totalDealValue || 0).toLocaleString()}`}
            icon={DollarSign}
            accent="green"
          />
          <CpStatCard
            title="Weighted Pipeline Value"
            value={`₦${Number(board.summary.totalWeightedDealValue || 0).toLocaleString()}`}
            icon={TrendingUp}
            accent="purple"
          />
        </div>
      )}

      {/* Smart-List Filter Bar */}
      <div className="p-4 rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--cp-text-3,#666)]"
            />
            <input
              type="text"
              placeholder="Search leads by name, email, or phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] text-white border border-[var(--cp-border,#333)] outline-none focus:border-[var(--cp-primary,#10B981)]"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-white outline-none"
          >
            <option value="">All Statuses</option>
            <option value="NEW">New</option>
            <option value="CONTACTED">Contacted</option>
            <option value="VALIDATED">Validated</option>
            <option value="REJECTED">Rejected</option>
          </select>

          {viewMode === 'table' && (
            <>
              <input
                type="number"
                min={0}
                placeholder="Min Deal"
                value={minDealValue}
                onChange={(e) => setMinDealValue(e.target.value)}
                className="w-28 px-2.5 py-2 text-xs rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-white outline-none"
              />
              <input
                type="number"
                min={0}
                placeholder="Max Deal"
                value={maxDealValue}
                onChange={(e) => setMaxDealValue(e.target.value)}
                className="w-28 px-2.5 py-2 text-xs rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-white outline-none"
              />
              <select
                value={`${sortBy}:${sortOrder}`}
                onChange={(e) => {
                  const [field, ord] = e.target.value.split(':') as [
                    typeof sortBy,
                    typeof sortOrder,
                  ]
                  setSortBy(field)
                  setSortOrder(ord)
                }}
                className="px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-white outline-none"
              >
                <option value="createdAt:desc">Newest first</option>
                <option value="createdAt:asc">Oldest first</option>
                <option value="dealValue:desc">Highest deal value</option>
                <option value="dealValue:asc">Lowest deal value</option>
                <option value="stageEnteredAt:desc">Recently moved stage</option>
                <option value="updatedAt:desc">Recently updated</option>
              </select>
            </>
          )}
        </div>

        {tags.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--cp-border,#222)]">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--cp-text-3,#777)]">
              Filter by Tags:
            </span>
            {tags.map((tag) => (
              <TagChip
                key={tag.id}
                tag={tag}
                selected={selectedTagIds.includes(tag.id)}
                onClick={() => toggleFilterTag(tag.id)}
              />
            ))}
            {selectedTagIds.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setTagMatch((m) => (m === 'any' ? 'all' : 'any'))
                }
                className="ml-auto px-2.5 py-1 text-[10px] font-semibold rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-[var(--cp-text-2,#AAA)] hover:text-white"
              >
                Match: {tagMatch.toUpperCase()}
              </button>
            )}
            {selectedTagIds.length > 0 && (
              <button
                type="button"
                onClick={() => setSelectedTagIds([])}
                className="text-[10px] text-[var(--cp-text-3,#888)] hover:text-white underline"
              >
                Clear tags
              </button>
            )}
          </div>
        )}
      </div>

      {/* Kanban View */}
      {viewMode === 'kanban' ? (
        loading && !board ? (
          <div className="p-12 text-center text-xs text-[var(--cp-text-3,#777)] rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)]">
            Loading Kanban board...
          </div>
        ) : !board || board.stages.length === 0 ? (
          <div className="p-12 text-center text-xs text-[var(--cp-text-3,#777)] rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)]">
            No pipeline stages configured yet.
          </div>
        ) : (
          <div className="flex gap-4 overflow-x-auto pb-4">
            {board.stages.map((stage) => {
              const isDropTarget = dragOverStageId === stage.id
              return (
                <div
                  key={stage.id}
                  onDragOver={(e) => {
                    e.preventDefault()
                    setDragOverStageId(stage.id)
                  }}
                  onDragLeave={() => {
                    if (dragOverStageId === stage.id) setDragOverStageId(null)
                  }}
                  onDrop={(e) => {
                    e.preventDefault()
                    setDragOverStageId(null)
                    const leadId =
                      e.dataTransfer.getData('text/plain') || draggingLeadId
                    setDraggingLeadId(null)
                    if (leadId) handleMoveStage(leadId, stage.id)
                  }}
                  className={`w-[300px] shrink-0 rounded-2xl bg-[var(--cp-surface,#141414)] border transition-colors flex flex-col max-h-[75vh] ${
                    isDropTarget
                      ? 'border-[var(--cp-primary,#10B981)] bg-[var(--cp-primary,#10B981)]/5'
                      : 'border-[var(--cp-border,#222)]'
                  }`}
                >
                  {/* Column header */}
                  <div
                    className="p-3.5 border-b border-[var(--cp-border,#222)] space-y-1.5"
                    style={{ borderTop: `3px solid ${stage.color}` }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white truncate">
                        {stage.name}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--cp-surface-2,#1A1A1A)] text-[var(--cp-text-2,#AAA)]">
                        {stage.leadCount}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-[var(--cp-text-3,#777)]">
                      <span>₦{Number(stage.totalDealValue || 0).toLocaleString()}</span>
                      <span>
                        {stage.winProbability}% · Weighted ₦
                        {Number(stage.weightedDealValue || 0).toLocaleString()}
                      </span>
                    </div>
                  </div>

                  {/* Column cards */}
                  <div className="p-2.5 space-y-2.5 overflow-y-auto flex-1">
                    {stage.leads.length === 0 ? (
                      <div className="py-8 text-center text-[11px] text-[var(--cp-text-3,#555)] border border-dashed border-[var(--cp-border,#222)] rounded-xl">
                        Drop leads here
                      </div>
                    ) : (
                      stage.leads.map((lead) => (
                        <div
                          key={lead.id}
                          draggable
                          onDragStart={(e) => {
                            setDraggingLeadId(lead.id)
                            e.dataTransfer.setData('text/plain', lead.id)
                          }}
                          onDragEnd={() => {
                            setDraggingLeadId(null)
                            setDragOverStageId(null)
                          }}
                          onClick={() => setDetailLead(lead)}
                          className="p-3 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#2A2A2A)] hover:border-[var(--cp-primary,#10B981)]/50 cursor-pointer space-y-2 transition-colors"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-white truncate">
                                {lead.name}
                              </p>
                              <p className="text-[10px] text-[var(--cp-text-3,#777)] truncate">
                                {lead.email || lead.phone || lead.source || 'Direct'}
                              </p>
                            </div>
                            <CpStatusBadge status={lead.status} />
                          </div>

                          {lead.dealValue && (
                            <p className="text-xs font-bold text-[var(--cp-primary,#10B981)]">
                              {lead.currency || 'NGN'}{' '}
                              {Number(lead.dealValue).toLocaleString()}
                            </p>
                          )}

                          {lead.tags && lead.tags.length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {lead.tags.map((t) => (
                                <TagChip key={t.id} tag={t} />
                              ))}
                            </div>
                          )}

                          {/* Accessible stage switcher */}
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="pt-1 border-t border-[var(--cp-border,#262626)]"
                          >
                            <select
                              value={lead.stageId || stage.id}
                              onChange={(e) => handleMoveStage(lead.id, e.target.value)}
                              aria-label={`Move ${lead.name} to stage`}
                              className="w-full px-2 py-1 text-[10px] rounded bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-[var(--cp-text-2,#AAA)] outline-none"
                            >
                              {board.stages.map((opt) => (
                                <option key={opt.id} value={opt.id}>
                                  Move to: {opt.name}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )
      ) : (
        /* Table View */
        <div className="space-y-3">
          {selectedLeadIds.length > 0 && tags.length > 0 && (
            <div className="flex flex-wrap items-center gap-3 p-3 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-primary,#10B981)]/40">
              <span className="text-xs font-semibold text-white">
                {selectedLeadIds.length} selected
              </span>
              <select
                value={bulkTagId}
                onChange={(e) => setBulkTagId(e.target.value)}
                className="px-2.5 py-1.5 text-xs rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-white"
              >
                <option value="">Select tag...</option>
                {tags.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={!bulkTagId || bulkBusy}
                onClick={() => handleBulkTags('add')}
                className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-[var(--cp-primary,#10B981)] text-white disabled:opacity-50"
              >
                Add Tag
              </button>
              <button
                type="button"
                disabled={!bulkTagId || bulkBusy}
                onClick={() => handleBulkTags('remove')}
                className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-red-500/15 text-red-300 disabled:opacity-50"
              >
                Remove Tag
              </button>
            </div>
          )}

          <div className="rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] overflow-hidden">
            {loading ? (
              <div className="p-8 text-center text-xs text-[var(--cp-text-2,#888)]">
                Loading leads...
              </div>
            ) : leads.length === 0 ? (
              <div className="p-8 text-center text-xs text-[var(--cp-text-2,#888)]">
                No leads match the current filters.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[var(--cp-surface-2,#1A1A1A)] text-[var(--cp-text-3,#777)] uppercase text-[10px] font-bold border-b border-[var(--cp-border,#222)]">
                    <tr>
                      <th className="px-3 py-3 w-8">
                        <input
                          type="checkbox"
                          checked={
                            leads.length > 0 &&
                            selectedLeadIds.length === leads.length
                          }
                          onChange={(e) =>
                            setSelectedLeadIds(
                              e.target.checked ? leads.map((l) => l.id) : [],
                            )
                          }
                        />
                      </th>
                      <th className="px-4 py-3">Lead Contact</th>
                      <th className="px-4 py-3">Stage & Deal Value</th>
                      <th className="px-4 py-3">Tags</th>
                      <th className="px-4 py-3">Source</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--cp-border,#222)] text-[var(--cp-text-2,#AAA)]">
                    {leads.map((lead) => (
                      <tr
                        key={lead.id}
                        className="hover:bg-[var(--cp-surface-2,#1A1A1A)]/50 transition-colors cursor-pointer"
                        onClick={() => setDetailLead(lead)}
                      >
                        <td
                          className="px-3 py-3.5"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <input
                            type="checkbox"
                            checked={selectedLeadIds.includes(lead.id)}
                            onChange={(e) =>
                              setSelectedLeadIds((prev) =>
                                e.target.checked
                                  ? [...prev, lead.id]
                                  : prev.filter((id) => id !== lead.id),
                              )
                            }
                          />
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="font-bold text-white">{lead.name}</div>
                          <div className="text-[10px] text-[var(--cp-text-3,#666)]">
                            {lead.email || lead.phone || 'No contact'}
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          {lead.stage ? (
                            <span
                              className="inline-flex items-center gap-1.5 text-[11px] font-semibold"
                              style={{ color: lead.stage.color }}
                            >
                              <span
                                className="w-2 h-2 rounded-full"
                                style={{ backgroundColor: lead.stage.color }}
                              />
                              {lead.stage.name}
                            </span>
                          ) : (
                            <span className="text-[11px] text-[var(--cp-text-3,#666)]">
                              Unstaged
                            </span>
                          )}
                          {lead.dealValue && (
                            <div className="text-[11px] font-bold text-[var(--cp-primary,#10B981)] mt-0.5">
                              {lead.currency || 'NGN'}{' '}
                              {Number(lead.dealValue).toLocaleString()}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex flex-wrap gap-1">
                            {(lead.tags || []).map((t) => (
                              <TagChip key={t.id} tag={t} />
                            ))}
                          </div>
                        </td>
                        <td className="px-4 py-3.5">{lead.source || 'MANUAL'}</td>
                        <td className="px-4 py-3.5">
                          <CpStatusBadge status={lead.status} />
                        </td>
                        <td
                          className="px-4 py-3.5 text-right whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="flex items-center justify-end gap-1.5">
                            {lead.status !== 'VALIDATED' && (
                              <button
                                type="button"
                                onClick={() => handleValidate(lead.id)}
                                className="p-1.5 rounded-lg bg-[var(--cp-primary,#10B981)]/10 text-[var(--cp-primary,#10B981)] hover:bg-[var(--cp-primary,#10B981)]/20"
                                title="Convert to Client"
                              >
                                <CheckCircle2 size={15} />
                              </button>
                            )}
                            {lead.status !== 'REJECTED' && (
                              <button
                                type="button"
                                onClick={() => setRejectingLead(lead)}
                                className="p-1.5 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20"
                                title="Reject Lead"
                              >
                                <XCircle size={15} />
                              </button>
                            )}
                            {canManageStaff && (
                              <button
                                type="button"
                                onClick={() => handleDelete(lead.id)}
                                className="p-1.5 rounded-lg text-[var(--cp-text-3,#666)] hover:text-red-400"
                                title="Delete Lead"
                              >
                                <Trash2 size={15} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modals */}
      <TagManagerModal
        open={showTagManager}
        onOpenChange={setShowTagManager}
        tags={tags}
        onChanged={() => {
          loadMeta()
          loadData()
        }}
      />

      {canManageStaff && (
        <PipelineManagerModal
          open={showPipelineManager}
          onOpenChange={setShowPipelineManager}
          pipelines={pipelines}
          activePipelineId={selectedPipelineId}
          onSelectPipeline={setSelectedPipelineId}
          onChanged={() => {
            loadMeta()
            loadData()
          }}
        />
      )}

      <LeadFormModal
        open={showLeadForm}
        onOpenChange={setShowLeadForm}
        lead={editingLead}
        pipelines={pipelines}
        defaultPipelineId={selectedPipelineId}
        tags={tags}
        onSaved={loadData}
      />

      <LeadDetailModal
        lead={detailLead}
        onOpenChange={(open) => !open && setDetailLead(null)}
        stages={activePipeline?.stages || []}
        allTags={tags}
        onEdit={(lead) => {
          setEditingLead(lead)
          setShowLeadForm(true)
        }}
        onReject={(lead) => setRejectingLead(lead)}
        onChanged={() => {
          loadData()
          setDetailLead(null)
        }}
      />

      <Dialog
        open={!!rejectingLead}
        onOpenChange={(open) => !open && setRejectingLead(null)}
        title="Reject Lead Record"
      >
        <form onSubmit={handleRejectSubmit} className="space-y-4">
          <p className="text-xs text-[var(--cp-text-2,#AAA)]">
            Specify the reason for rejecting lead{' '}
            <strong className="text-white">{rejectingLead?.name}</strong>:
          </p>
          <textarea
            rows={3}
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="e.g. Duplicate entry, spam submission, out of target service area"
            className="w-full p-3 text-xs rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-white outline-none focus:border-[var(--cp-primary,#10B981)]"
          />
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setRejectingLead(null)}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] text-[var(--cp-text-2,#AAA)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={processing}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-red-500 text-white hover:bg-red-600 disabled:opacity-50"
            >
              {processing ? 'Rejecting...' : 'Reject Lead'}
            </button>
          </div>
        </form>
      </Dialog>
    </div>
  )
}
