'use client'

import { useState, useEffect } from 'react'
import { ArrowDown, ArrowUp, Edit2, Plus, Trash2, Check, X } from 'lucide-react'
import { toast } from 'sonner'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import { Dialog } from '@/components/cp/shared/Dialog'
import type { CpPipeline, CpPipelineStage, CpPipelineStageCategory } from '@/lib/types/cp'

interface PipelineManagerModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  pipelines: CpPipeline[]
  activePipelineId: string | null
  onSelectPipeline: (pipelineId: string) => void
  onChanged: () => void
}

const STAGE_COLORS = ['#6366F1', '#3B82F6', '#F59E0B', '#8B5CF6', '#10B981', '#EF4444']

export function PipelineManagerModal({
  open,
  onOpenChange,
  pipelines,
  activePipelineId,
  onSelectPipeline,
  onChanged,
}: PipelineManagerModalProps) {
  const [selectedId, setSelectedId] = useState<string>(activePipelineId || pipelines[0]?.id || '')
  const [submitting, setSubmitting] = useState(false)

  // New pipeline form
  const [showNewPipeline, setShowNewPipeline] = useState(false)
  const [newPipelineName, setNewPipelineName] = useState('')
  const [newPipelineDesc, setNewPipelineDesc] = useState('')

  // Edit active pipeline
  const [editingPipeline, setEditingPipeline] = useState(false)
  const [editPipelineName, setEditPipelineName] = useState('')
  const [editPipelineDesc, setEditPipelineDesc] = useState('')

  // Add stage form
  const [newStageName, setNewStageName] = useState('')
  const [newStageColor, setNewStageColor] = useState('#6366F1')
  const [newStageProb, setNewStageProb] = useState('50')
  const [newStageCategory, setNewStageCategory] = useState<CpPipelineStageCategory>('OPEN')

  // Edit stage inline
  const [editingStageId, setEditingStageId] = useState<string | null>(null)
  const [editStageName, setEditStageName] = useState('')
  const [editStageColor, setEditStageColor] = useState('#6366F1')
  const [editStageProb, setEditStageProb] = useState('50')
  const [editStageCategory, setEditStageCategory] = useState<CpPipelineStageCategory>('OPEN')

  // Reassignment modal state for deleting stage/pipeline with leads
  const [deleteStageTarget, setDeleteStageTarget] = useState<CpPipelineStage | null>(null)
  const [moveLeadsToStageId, setMoveLeadsToStageId] = useState('')
  const [deletePipelineReassignStageId, setDeletePipelineReassignStageId] = useState('')
  const [showDeletePipelineConfirm, setShowDeletePipelineConfirm] = useState(false)

  useEffect(() => {
    if (activePipelineId && pipelines.some((p) => p.id === activePipelineId)) {
      setSelectedId(activePipelineId)
    } else if (pipelines[0]?.id) {
      setSelectedId(pipelines[0].id)
    }
  }, [activePipelineId, pipelines])

  const currentPipeline = pipelines.find((p) => p.id === selectedId) || pipelines[0]

  async function handleCreatePipeline(e: React.FormEvent) {
    e.preventDefault()
    if (!newPipelineName.trim()) return
    setSubmitting(true)
    try {
      const res = await cpApi.post<CpPipeline>(URLS.pipelines.create, {
        name: newPipelineName.trim(),
        description: newPipelineDesc.trim() || undefined,
      })
      toast.success('Pipeline created')
      setNewPipelineName('')
      setNewPipelineDesc('')
      setShowNewPipeline(false)
      if (res.data?.id) {
        setSelectedId(res.data.id)
        onSelectPipeline(res.data.id)
      }
      onChanged()
    } catch (err: any) {
      toast.error(err.message || 'Failed to create pipeline')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleUpdatePipeline(e: React.FormEvent) {
    e.preventDefault()
    if (!currentPipeline || !editPipelineName.trim()) return
    setSubmitting(true)
    try {
      await cpApi.patch(URLS.pipelines.update.replace('{pipelineId}', currentPipeline.id), {
        name: editPipelineName.trim(),
        description: editPipelineDesc.trim() || undefined,
      })
      toast.success('Pipeline updated')
      setEditingPipeline(false)
      onChanged()
    } catch (err: any) {
      toast.error(err.message || 'Failed to update pipeline')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleSetDefault() {
    if (!currentPipeline) return
    setSubmitting(true)
    try {
      await cpApi.patch(URLS.pipelines.update.replace('{pipelineId}', currentPipeline.id), {
        isDefault: true,
      })
      toast.success(`"${currentPipeline.name}" set as default pipeline`)
      onChanged()
    } catch (err: any) {
      toast.error(err.message || 'Failed to set default pipeline')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDeletePipeline() {
    if (!currentPipeline) return
    setSubmitting(true)
    try {
      const baseUrl = URLS.pipelines.delete.replace('{pipelineId}', currentPipeline.id)
      const url = deletePipelineReassignStageId
        ? `${baseUrl}?reassignToStageId=${encodeURIComponent(deletePipelineReassignStageId)}`
        : baseUrl
      await cpApi.delete(url)
      toast.success('Pipeline deleted')
      setShowDeletePipelineConfirm(false)
      setDeletePipelineReassignStageId('')
      onChanged()
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete pipeline (reassign active leads first)')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleAddStage(e: React.FormEvent) {
    e.preventDefault()
    if (!currentPipeline || !newStageName.trim()) return
    setSubmitting(true)
    try {
      await cpApi.post(
        URLS.pipelines.create_stage.replace('{pipelineId}', currentPipeline.id),
        {
          name: newStageName.trim(),
          color: newStageColor,
          winProbability: Math.min(100, Math.max(0, Number(newStageProb) || 0)),
          category: newStageCategory,
        },
      )
      toast.success('Stage added')
      setNewStageName('')
      onChanged()
    } catch (err: any) {
      toast.error(err.message || 'Failed to add stage')
    } finally {
      setSubmitting(false)
    }
  }

  function startEditStage(stage: CpPipelineStage) {
    setEditingStageId(stage.id)
    setEditStageName(stage.name)
    setEditStageColor(stage.color || '#6366F1')
    setEditStageProb(String(stage.winProbability))
    setEditStageCategory(stage.category)
  }

  async function handleSaveStage(stageId: string) {
    if (!currentPipeline || !editStageName.trim()) return
    setSubmitting(true)
    try {
      const url = URLS.pipelines.update_stage
        .replace('{pipelineId}', currentPipeline.id)
        .replace('{stageId}', stageId)
      await cpApi.patch(url, {
        name: editStageName.trim(),
        color: editStageColor,
        winProbability: Math.min(100, Math.max(0, Number(editStageProb) || 0)),
        category: editStageCategory,
      })
      toast.success('Stage updated')
      setEditingStageId(null)
      onChanged()
    } catch (err: any) {
      toast.error(err.message || 'Failed to update stage')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleMoveStage(index: number, direction: -1 | 1) {
    if (!currentPipeline) return
    const stages = [...currentPipeline.stages]
    const targetIndex = index + direction
    if (targetIndex < 0 || targetIndex >= stages.length) return
    const [moved] = stages.splice(index, 1)
    stages.splice(targetIndex, 0, moved)

    setSubmitting(true)
    try {
      await cpApi.patch(
        URLS.pipelines.reorder_stages.replace('{pipelineId}', currentPipeline.id),
        { stageIds: stages.map((s) => s.id) },
      )
      onChanged()
    } catch (err: any) {
      toast.error(err.message || 'Failed to reorder stages')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleConfirmDeleteStage() {
    if (!currentPipeline || !deleteStageTarget) return
    setSubmitting(true)
    try {
      const base = URLS.pipelines.delete_stage
        .replace('{pipelineId}', currentPipeline.id)
        .replace('{stageId}', deleteStageTarget.id)
      const url = moveLeadsToStageId
        ? `${base}?moveLeadsToStageId=${encodeURIComponent(moveLeadsToStageId)}`
        : base
      await cpApi.delete(url)
      toast.success('Stage deleted')
      setDeleteStageTarget(null)
      setMoveLeadsToStageId('')
      onChanged()
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete stage')
    } finally {
      setSubmitting(false)
    }
  }

  const otherPipelineStages = pipelines
    .filter((p) => p.id !== currentPipeline?.id)
    .flatMap((p) => p.stages.map((s) => ({ ...s, pipelineName: p.name })))

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Manage Sales Pipelines"
      description="Configure pipelines, stages, win probabilities, and stage order"
      className="max-w-2xl"
    >
      <div className="space-y-5">
        {/* Pipeline selector & create */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-1 min-w-[200px]">
            <select
              value={currentPipeline?.id || ''}
              onChange={(e) => {
                setSelectedId(e.target.value)
                onSelectPipeline(e.target.value)
                setEditingPipeline(false)
                setShowDeletePipelineConfirm(false)
              }}
              className="flex-1 px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-white outline-none"
            >
              {pipelines.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} {p.isDefault ? '(Default)' : ''}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setShowNewPipeline((v) => !v)}
              className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold rounded-lg bg-[var(--cp-primary,#10B981)] text-white hover:opacity-90"
            >
              <Plus size={14} />
              <span>New Pipeline</span>
            </button>
          </div>
        </div>

        {showNewPipeline && (
          <form
            onSubmit={handleCreatePipeline}
            className="p-3.5 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] space-y-3"
          >
            <p className="text-xs font-bold text-white">Create Pipeline</p>
            <input
              type="text"
              required
              placeholder="Pipeline name (e.g. Enterprise Deals)"
              value={newPipelineName}
              onChange={(e) => setNewPipelineName(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-white"
            />
            <input
              type="text"
              placeholder="Description (optional)"
              value={newPipelineDesc}
              onChange={(e) => setNewPipelineDesc(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-white"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowNewPipeline(false)}
                className="px-3 py-1.5 text-xs rounded-lg bg-[var(--cp-surface,#141414)] text-[var(--cp-text-2,#AAA)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-[var(--cp-primary,#10B981)] text-white"
              >
                Create
              </button>
            </div>
          </form>
        )}

        {currentPipeline && (
          <>
            {/* Active Pipeline controls */}
            <div className="p-3.5 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] space-y-3">
              {editingPipeline ? (
                <form onSubmit={handleUpdatePipeline} className="space-y-2.5">
                  <input
                    type="text"
                    required
                    value={editPipelineName}
                    onChange={(e) => setEditPipelineName(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-white"
                  />
                  <input
                    type="text"
                    placeholder="Description"
                    value={editPipelineDesc}
                    onChange={(e) => setEditPipelineDesc(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-white"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingPipeline(false)}
                      className="px-3 py-1.5 text-xs rounded-lg bg-[var(--cp-surface,#141414)] text-[var(--cp-text-2,#AAA)]"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-[var(--cp-primary,#10B981)] text-white"
                    >
                      Save Pipeline
                    </button>
                  </div>
                </form>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-white">
                      {currentPipeline.name}{' '}
                      {currentPipeline.isDefault && (
                        <span className="ml-1.5 px-2 py-0.5 rounded-full text-[10px] bg-[var(--cp-primary,#10B981)]/15 text-[var(--cp-primary,#10B981)]">
                          Default
                        </span>
                      )}
                    </p>
                    {currentPipeline.description && (
                      <p className="text-[11px] text-[var(--cp-text-3,#777)] mt-0.5">
                        {currentPipeline.description}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {!currentPipeline.isDefault && (
                      <button
                        type="button"
                        onClick={handleSetDefault}
                        disabled={submitting}
                        className="px-2.5 py-1 text-[11px] font-semibold rounded-lg border border-[var(--cp-border,#333)] text-[var(--cp-text-2,#AAA)] hover:text-white"
                      >
                        Set Default
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setEditPipelineName(currentPipeline.name)
                        setEditPipelineDesc(currentPipeline.description || '')
                        setEditingPipeline(true)
                      }}
                      className="p-1.5 rounded-lg text-[var(--cp-text-2,#AAA)] hover:text-white hover:bg-white/5"
                      title="Edit pipeline"
                    >
                      <Edit2 size={14} />
                    </button>
                    {pipelines.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setShowDeletePipelineConfirm((v) => !v)}
                        className="p-1.5 rounded-lg text-[var(--cp-text-3,#666)] hover:text-red-400 hover:bg-red-500/10"
                        title="Delete pipeline"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              )}

              {showDeletePipelineConfirm && (
                <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/25 space-y-2.5">
                  <p className="text-xs text-red-300 font-semibold">
                    Delete &ldquo;{currentPipeline.name}&rdquo;? If it contains leads, pick a destination stage in another pipeline:
                  </p>
                  <select
                    value={deletePipelineReassignStageId}
                    onChange={(e) => setDeletePipelineReassignStageId(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-white"
                  >
                    <option value="">No reassignment (fails if pipeline has leads)</option>
                    {otherPipelineStages.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.pipelineName} → {s.name}
                      </option>
                    ))}
                  </select>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowDeletePipelineConfirm(false)}
                      className="px-3 py-1 text-xs rounded-lg bg-[var(--cp-surface,#141414)] text-[var(--cp-text-2,#AAA)]"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleDeletePipeline}
                      disabled={submitting}
                      className="px-3 py-1 text-xs font-semibold rounded-lg bg-red-500 text-white"
                    >
                      Confirm Delete
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Stages List */}
            <div className="space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--cp-text-3,#777)]">
                Pipeline Stages ({currentPipeline.stages.length})
              </p>

              {currentPipeline.stages.map((stage, idx) => (
                <div
                  key={stage.id}
                  className="p-2.5 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)]"
                >
                  {editingStageId === stage.id ? (
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                      <input
                        type="text"
                        value={editStageName}
                        onChange={(e) => setEditStageName(e.target.value)}
                        className="sm:col-span-4 px-2.5 py-1.5 text-xs rounded bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-white"
                      />
                      <select
                        value={editStageCategory}
                        onChange={(e) =>
                          setEditStageCategory(e.target.value as CpPipelineStageCategory)
                        }
                        className="sm:col-span-3 px-2 py-1.5 text-xs rounded bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-white"
                      >
                        <option value="OPEN">OPEN</option>
                        <option value="WON">WON</option>
                        <option value="LOST">LOST</option>
                      </select>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={editStageProb}
                        onChange={(e) => setEditStageProb(e.target.value)}
                        className="sm:col-span-2 px-2 py-1.5 text-xs rounded bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-white"
                        title="Win %"
                      />
                      <input
                        type="color"
                        value={editStageColor}
                        onChange={(e) => setEditStageColor(e.target.value)}
                        className="sm:col-span-1 w-8 h-7 rounded bg-transparent cursor-pointer"
                      />
                      <div className="sm:col-span-2 flex justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => handleSaveStage(stage.id)}
                          disabled={submitting}
                          className="p-1.5 rounded-lg bg-[var(--cp-primary,#10B981)]/15 text-[var(--cp-primary,#10B981)]"
                        >
                          <Check size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingStageId(null)}
                          className="p-1.5 rounded-lg text-[var(--cp-text-3,#666)] hover:text-white"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: stage.color }}
                        />
                        <span className="text-xs font-semibold text-white truncate">
                          {stage.name}
                        </span>
                        <span className="px-1.5 py-0.5 rounded text-[10px] bg-white/5 text-[var(--cp-text-3,#888)]">
                          {stage.category} · {stage.winProbability}%
                        </span>
                        {typeof stage.leadCount === 'number' && (
                          <span className="text-[10px] text-[var(--cp-text-3,#666)]">
                            ({stage.leadCount} leads)
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0 || submitting}
                          onClick={() => handleMoveStage(idx, -1)}
                          className="p-1 rounded text-[var(--cp-text-3,#666)] hover:text-white disabled:opacity-30"
                          title="Move up"
                        >
                          <ArrowUp size={13} />
                        </button>
                        <button
                          type="button"
                          disabled={idx === currentPipeline.stages.length - 1 || submitting}
                          onClick={() => handleMoveStage(idx, 1)}
                          className="p-1 rounded text-[var(--cp-text-3,#666)] hover:text-white disabled:opacity-30"
                          title="Move down"
                        >
                          <ArrowDown size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => startEditStage(stage)}
                          className="p-1 rounded text-[var(--cp-text-3,#666)] hover:text-white"
                          title="Edit stage"
                        >
                          <Edit2 size={13} />
                        </button>
                        {currentPipeline.stages.length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              setDeleteStageTarget(stage)
                              const fallback = currentPipeline.stages.find(
                                (s) => s.id !== stage.id,
                              )
                              setMoveLeadsToStageId(fallback?.id || '')
                            }}
                            className="p-1 rounded text-[var(--cp-text-3,#666)] hover:text-red-400"
                            title="Delete stage"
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

            {/* Delete stage confirmation */}
            {deleteStageTarget && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/25 space-y-2.5">
                <p className="text-xs font-semibold text-red-300">
                  Delete stage &ldquo;{deleteStageTarget.name}&rdquo;? Move any leads in this stage to:
                </p>
                <select
                  value={moveLeadsToStageId}
                  onChange={(e) => setMoveLeadsToStageId(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-white"
                >
                  {currentPipeline.stages
                    .filter((s) => s.id !== deleteStageTarget.id)
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                </select>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setDeleteStageTarget(null)}
                    className="px-3 py-1 text-xs rounded-lg bg-[var(--cp-surface,#141414)] text-[var(--cp-text-2,#AAA)]"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmDeleteStage}
                    disabled={submitting}
                    className="px-3 py-1 text-xs font-semibold rounded-lg bg-red-500 text-white"
                  >
                    Delete Stage
                  </button>
                </div>
              </div>
            )}

            {/* Add Stage Form */}
            <form
              onSubmit={handleAddStage}
              className="p-3.5 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] space-y-2.5"
            >
              <p className="text-xs font-bold text-white">Add Stage</p>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <input
                  type="text"
                  placeholder="Stage name (e.g. Negotiation)"
                  value={newStageName}
                  onChange={(e) => setNewStageName(e.target.value)}
                  className="sm:col-span-5 px-2.5 py-2 text-xs rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-white"
                />
                <select
                  value={newStageCategory}
                  onChange={(e) =>
                    setNewStageCategory(e.target.value as CpPipelineStageCategory)
                  }
                  className="sm:col-span-3 px-2.5 py-2 text-xs rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-white"
                >
                  <option value="OPEN">OPEN</option>
                  <option value="WON">WON</option>
                  <option value="LOST">LOST</option>
                </select>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={newStageProb}
                  onChange={(e) => setNewStageProb(e.target.value)}
                  placeholder="Win %"
                  className="sm:col-span-2 px-2.5 py-2 text-xs rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-white"
                  title="Win probability %"
                />
                <button
                  type="submit"
                  disabled={submitting || !newStageName.trim()}
                  className="sm:col-span-2 px-3 py-2 text-xs font-semibold rounded-lg bg-[var(--cp-primary,#10B981)] text-white disabled:opacity-50"
                >
                  Add
                </button>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-[var(--cp-text-3,#666)]">Color:</span>
                {STAGE_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setNewStageColor(c)}
                    className={`w-4 h-4 rounded-full border-2 ${
                      newStageColor === c ? 'border-white scale-110' : 'border-transparent opacity-70'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </form>
          </>
        )}
      </div>
    </Dialog>
  )
}
