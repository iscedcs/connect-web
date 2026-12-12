'use client'

import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import {
  ArrowDown,
  ArrowUp,
  FilePlus,
  Plus,
  Save,
  Trash2,
} from 'lucide-react'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import { Dialog } from '@/components/cp/shared/Dialog'
import { CpStatusBadge } from '@/components/cp/shared/CpStatusBadge'
import type {
  CpFunnel,
  CpFunnelBlock,
  CpFunnelBlockType,
  CpFunnelPage,
} from '@/lib/types/cp'
import { createDefaultBlock, FUNNEL_BLOCK_TYPES } from './funnel-constants'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  funnelId: string | null
  canManage: boolean
  onUpdated: () => void
}

export function FunnelPagesModal({
  open,
  onOpenChange,
  funnelId,
  canManage,
  onUpdated,
}: Props) {
  const [loading, setLoading] = useState(false)
  const [funnel, setFunnel] = useState<CpFunnel | null>(null)
  const [selectedPageId, setSelectedPageId] = useState<string | null>(null)

  const [title, setTitle] = useState('')
  const [slug, setSlug] = useState('')
  const [path, setPath] = useState('')
  const [stepOrder, setStepOrder] = useState('0')
  const [isPublished, setIsPublished] = useState(true)
  const [blocks, setBlocks] = useState<CpFunnelBlock[]>([])
  const [newBlockType, setNewBlockType] = useState<CpFunnelBlockType>('HERO')
  const [saving, setSaving] = useState(false)
  const [creatingPage, setCreatingPage] = useState(false)

  const selectPage = useCallback((page: CpFunnelPage | null) => {
    if (!page) {
      setSelectedPageId(null)
      return
    }
    setSelectedPageId(page.id)
    setTitle(page.title)
    setSlug(page.slug)
    setPath(page.path)
    setStepOrder(String(page.stepOrder ?? 0))
    setIsPublished(Boolean(page.isPublished))
    setBlocks(Array.isArray(page.blocks) ? page.blocks : [])
  }, [])

  const loadFunnel = useCallback(async () => {
    if (!open || !funnelId) return
    setLoading(true)
    try {
      const url = URLS.funnels.one.replace('{funnelId}', funnelId)
      const res = await cpApi.get<CpFunnel>(url)
      setFunnel(res.data)
      const pages = res.data.pages ?? []
      const existing = pages.find((p) => p.id === selectedPageId) ?? pages[0] ?? null
      selectPage(existing)
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to load funnel pages',
      )
    } finally {
      setLoading(false)
    }
  }, [open, funnelId, selectedPageId, selectPage])

  useEffect(() => {
    if (open) loadFunnel()
  }, [open, funnelId])

  async function handleAddPage() {
    if (!funnelId || !canManage) return
    const nextOrder = (funnel?.pages?.length ?? 0) + 1
    setCreatingPage(true)
    try {
      const url = URLS.funnels.pages.replace('{funnelId}', funnelId)
      const res = await cpApi.post<CpFunnelPage>(url, {
        title: `Step ${nextOrder}`,
        stepOrder: nextOrder - 1,
        isPublished: true,
        blocks: [createDefaultBlock('HERO')],
      })
      toast.success('Page step added')
      await loadFunnel()
      selectPage(res.data)
      onUpdated()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to add page')
    } finally {
      setCreatingPage(false)
    }
  }

  async function handleSavePage(e: React.FormEvent) {
    e.preventDefault()
    if (!funnelId || !selectedPageId || !canManage) return
    setSaving(true)
    try {
      const url = URLS.funnels.page_one
        .replace('{funnelId}', funnelId)
        .replace('{pageId}', selectedPageId)
      await cpApi.patch(url, {
        title: title.trim(),
        slug: slug.trim() || undefined,
        path: path.trim() || undefined,
        stepOrder: Math.max(0, Number(stepOrder) || 0),
        isPublished,
        blocks,
      })
      toast.success('Page saved')
      await loadFunnel()
      onUpdated()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to save page')
    } finally {
      setSaving(false)
    }
  }

  async function handleDeletePage(pageId: string) {
    if (!funnelId || !canManage) return
    try {
      const url = URLS.funnels.page_one
        .replace('{funnelId}', funnelId)
        .replace('{pageId}', pageId)
      await cpApi.delete(url)
      toast.success('Page deleted')
      setSelectedPageId(null)
      await loadFunnel()
      onUpdated()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete page')
    }
  }

  function updateBlockProp(idx: number, key: string, val: unknown) {
    setBlocks((prev) =>
      prev.map((b, i) =>
        i === idx ? { ...b, props: { ...b.props, [key]: val } } : b,
      ),
    )
  }

  function moveBlock(idx: number, dir: -1 | 1) {
    const target = idx + dir
    if (target < 0 || target >= blocks.length) return
    setBlocks((prev) => {
      const copy = [...prev]
      const temp = copy[idx]
      copy[idx] = copy[target]
      copy[target] = temp
      return copy
    })
  }

  const pages = funnel?.pages ?? []

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={funnel ? `Page Builder — ${funnel.name}` : 'Funnel Page Builder'}
      description="Create funnel steps, manage URL paths, and arrange structured landing page blocks."
      className="lg:max-w-5xl"
    >
      {loading ? (
        <div className="h-64 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] animate-pulse" />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-4 min-h-[420px]">
          {/* Left Page Steps */}
          <div className="p-3 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] space-y-2">
            <div className="flex items-center justify-between pb-2 border-b border-[var(--cp-border,#222)]">
              <span className="text-xs font-bold text-white">
                Pages ({pages.length})
              </span>
              {canManage && (
                <button
                  type="button"
                  disabled={creatingPage}
                  onClick={handleAddPage}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[var(--cp-primary,#10B981)] text-white text-[11px] font-semibold disabled:opacity-50"
                >
                  <FilePlus size={12} /> Add
                </button>
              )}
            </div>

            {pages.length === 0 ? (
              <p className="text-xs text-[var(--cp-text-3,#777)] py-6 text-center">
                No pages yet. Add your first step above.
              </p>
            ) : (
              <div className="space-y-1.5">
                {pages.map((pg, idx) => (
                  <button
                    key={pg.id}
                    type="button"
                    onClick={() => selectPage(pg)}
                    className={`w-full text-left p-2.5 rounded-lg border transition-colors ${
                      selectedPageId === pg.id
                        ? 'bg-[var(--cp-primary,#10B981)]/15 border-[var(--cp-primary,#10B981)] text-white'
                        : 'bg-[var(--cp-surface,#141414)] border-[var(--cp-border,#222)] text-[var(--cp-text-2,#AAA)] hover:text-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-semibold truncate">
                        {idx + 1}. {pg.title}
                      </span>
                      <CpStatusBadge
                        status={pg.isPublished ? 'PUBLISHED' : 'DRAFT'}
                        className="text-[9px] px-1.5 py-0"
                      />
                    </div>
                    <p className="text-[10px] font-mono opacity-75 truncate mt-0.5">
                      {pg.path}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Page Editor */}
          <div className="p-4 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)]">
            {!selectedPageId ? (
              <p className="text-xs text-[var(--cp-text-3,#777)] text-center py-16">
                Select a page on the left or click &ldquo;Add&rdquo; to create one.
              </p>
            ) : (
              <form onSubmit={handleSavePage} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-medium text-[var(--cp-text-2,#AAA)] mb-1">
                      Page Title *
                    </label>
                    <input
                      type="text"
                      required
                      disabled={!canManage}
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-[var(--cp-text-2,#AAA)] mb-1">
                      Path
                    </label>
                    <input
                      type="text"
                      disabled={!canManage}
                      value={path}
                      onChange={(e) => setPath(e.target.value)}
                      placeholder="/offer"
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] text-xs font-mono text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-[var(--cp-text-2,#AAA)] mb-1">
                      Order
                    </label>
                    <input
                      type="number"
                      min="0"
                      disabled={!canManage}
                      value={stepOrder}
                      onChange={(e) => setStepOrder(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] text-xs text-white"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--cp-border,#222)]">
                  <label className="flex items-center gap-2 text-xs text-white cursor-pointer">
                    <input
                      type="checkbox"
                      disabled={!canManage}
                      checked={isPublished}
                      onChange={(e) => setIsPublished(e.target.checked)}
                      className="rounded text-[#10B981]"
                    />
                    Page Published
                  </label>

                  {canManage && (
                    <div className="flex items-center gap-2">
                      <select
                        value={newBlockType}
                        onChange={(e) =>
                          setNewBlockType(e.target.value as CpFunnelBlockType)
                        }
                        className="px-2.5 py-1 rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] text-xs text-white"
                      >
                        {FUNNEL_BLOCK_TYPES.map((bt) => (
                          <option key={bt.type} value={bt.type}>
                            {bt.label}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() =>
                          setBlocks((prev) => [
                            ...prev,
                            createDefaultBlock(newBlockType),
                          ])
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--cp-primary,#10B981)]/15 text-[#10B981] text-xs font-semibold border border-[var(--cp-primary,#10B981)]/30"
                      >
                        <Plus size={12} /> Add Block
                      </button>
                    </div>
                  )}
                </div>

                {/* Blocks List */}
                <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                  {blocks.length === 0 ? (
                    <p className="text-xs text-[var(--cp-text-3,#777)] text-center py-8">
                      No content blocks on this page yet.
                    </p>
                  ) : (
                    blocks.map((blk, idx) => (
                      <div
                        key={blk.id || idx}
                        className="p-3 rounded-xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] space-y-2"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold text-[#10B981]">
                            #{idx + 1} • {blk.type}
                          </span>
                          {canManage && (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => moveBlock(idx, -1)}
                                className="p-1 rounded text-[var(--cp-text-3,#888)] hover:text-white disabled:opacity-30"
                              >
                                <ArrowUp size={12} />
                              </button>
                              <button
                                type="button"
                                disabled={idx === blocks.length - 1}
                                onClick={() => moveBlock(idx, 1)}
                                className="p-1 rounded text-[var(--cp-text-3,#888)] hover:text-white disabled:opacity-30"
                              >
                                <ArrowDown size={12} />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setBlocks((prev) =>
                                    prev.filter((_, i) => i !== idx),
                                  )
                                }
                                className="p-1 rounded text-red-400 hover:bg-red-500/10"
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {('headline' in blk.props ||
                            blk.type === 'HERO' ||
                            blk.type === 'CTA' ||
                            blk.type === 'BOOKING_CTA') && (
                            <input
                              type="text"
                              disabled={!canManage}
                              value={String(blk.props.headline ?? '')}
                              onChange={(e) =>
                                updateBlockProp(idx, 'headline', e.target.value)
                              }
                              placeholder="Headline"
                              className="px-2.5 py-1.5 rounded bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-white"
                            />
                          )}
                          {('heading' in blk.props ||
                            blk.type === 'FEATURES' ||
                            blk.type === 'TEXT') && (
                            <input
                              type="text"
                              disabled={!canManage}
                              value={String(blk.props.heading ?? '')}
                              onChange={(e) =>
                                updateBlockProp(idx, 'heading', e.target.value)
                              }
                              placeholder="Heading"
                              className="px-2.5 py-1.5 rounded bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-white"
                            />
                          )}
                          {('subheadline' in blk.props ||
                            blk.type === 'HERO' ||
                            blk.type === 'CTA' ||
                            blk.type === 'BOOKING_CTA') && (
                            <input
                              type="text"
                              disabled={!canManage}
                              value={String(blk.props.subheadline ?? '')}
                              onChange={(e) =>
                                updateBlockProp(
                                  idx,
                                  'subheadline',
                                  e.target.value,
                                )
                              }
                              placeholder="Subheadline"
                              className="px-2.5 py-1.5 rounded bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-white"
                            />
                          )}
                          {('body' in blk.props || blk.type === 'TEXT') && (
                            <textarea
                              rows={2}
                              disabled={!canManage}
                              value={String(blk.props.body ?? '')}
                              onChange={(e) =>
                                updateBlockProp(idx, 'body', e.target.value)
                              }
                              placeholder="Body copy"
                              className="sm:col-span-2 px-2.5 py-1.5 rounded bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-white"
                            />
                          )}
                          {('buttonText' in blk.props ||
                            blk.type === 'HERO' ||
                            blk.type === 'CTA' ||
                            blk.type === 'BOOKING_CTA') && (
                            <>
                              <input
                                type="text"
                                disabled={!canManage}
                                value={String(blk.props.buttonText ?? '')}
                                onChange={(e) =>
                                  updateBlockProp(
                                    idx,
                                    'buttonText',
                                    e.target.value,
                                  )
                                }
                                placeholder="Button text"
                                className="px-2.5 py-1.5 rounded bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-white"
                              />
                              <input
                                type="text"
                                disabled={!canManage}
                                value={String(blk.props.buttonUrl ?? '')}
                                onChange={(e) =>
                                  updateBlockProp(
                                    idx,
                                    'buttonUrl',
                                    e.target.value,
                                  )
                                }
                                placeholder="Button URL (e.g. https://...)"
                                className="px-2.5 py-1.5 rounded bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-white"
                              />
                            </>
                          )}
                          {blk.type === 'FEATURES' && (
                            <input
                              type="text"
                              disabled={!canManage}
                              value={
                                Array.isArray(blk.props.items)
                                  ? (blk.props.items as string[]).join(' | ')
                                  : ''
                              }
                              onChange={(e) =>
                                updateBlockProp(
                                  idx,
                                  'items',
                                  e.target.value
                                    .split('|')
                                    .map((s) => s.trim())
                                    .filter(Boolean),
                                )
                              }
                              placeholder="Feature items separated by |"
                              className="sm:col-span-2 px-2.5 py-1.5 rounded bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-white"
                            />
                          )}
                          {blk.type === 'TESTIMONIAL' && (
                            <>
                              <input
                                type="text"
                                disabled={!canManage}
                                value={String(blk.props.quote ?? '')}
                                onChange={(e) =>
                                  updateBlockProp(idx, 'quote', e.target.value)
                                }
                                placeholder="Quote"
                                className="sm:col-span-2 px-2.5 py-1.5 rounded bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-white"
                              />
                              <input
                                type="text"
                                disabled={!canManage}
                                value={String(blk.props.author ?? '')}
                                onChange={(e) =>
                                  updateBlockProp(idx, 'author', e.target.value)
                                }
                                placeholder="Author name"
                                className="px-2.5 py-1.5 rounded bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-white"
                              />
                              <input
                                type="text"
                                disabled={!canManage}
                                value={String(blk.props.role ?? '')}
                                onChange={(e) =>
                                  updateBlockProp(idx, 'role', e.target.value)
                                }
                                placeholder="Company / Role"
                                className="px-2.5 py-1.5 rounded bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-white"
                              />
                            </>
                          )}
                          {blk.type === 'IMAGE' && (
                            <>
                              <input
                                type="url"
                                disabled={!canManage}
                                value={String(blk.props.imageUrl ?? '')}
                                onChange={(e) =>
                                  updateBlockProp(
                                    idx,
                                    'imageUrl',
                                    e.target.value,
                                  )
                                }
                                placeholder="https://... image URL"
                                className="px-2.5 py-1.5 rounded bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-white"
                              />
                              <input
                                type="text"
                                disabled={!canManage}
                                value={String(blk.props.caption ?? '')}
                                onChange={(e) =>
                                  updateBlockProp(
                                    idx,
                                    'caption',
                                    e.target.value,
                                  )
                                }
                                placeholder="Image caption"
                                className="px-2.5 py-1.5 rounded bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-white"
                              />
                            </>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {canManage && (
                  <div className="flex items-center justify-between pt-2 border-t border-[var(--cp-border,#222)]">
                    <button
                      type="button"
                      onClick={() => handleDeletePage(selectedPageId)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs"
                    >
                      <Trash2 size={13} /> Delete Page
                    </button>
                    <button
                      type="submit"
                      disabled={saving}
                      className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[var(--cp-primary,#10B981)] text-white text-xs font-semibold disabled:opacity-50"
                    >
                      <Save size={13} />
                      {saving ? 'Saving...' : 'Save Page Blocks'}
                    </button>
                  </div>
                )}
              </form>
            )}
          </div>
        </div>
      )}
    </Dialog>
  )
}
