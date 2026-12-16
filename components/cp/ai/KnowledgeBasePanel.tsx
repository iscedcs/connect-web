'use client'

import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Plus,
  Search,
  Trash2,
} from 'lucide-react'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import { formatRelativeTime } from '@/lib/cp-utils'
import { Dialog } from '@/components/cp/shared/Dialog'
import { CpStatusBadge } from '@/components/cp/shared/CpStatusBadge'
import { CpEmptyState } from '@/components/cp/shared/CpEmptyState'
import type { CpAiKnowledgeItem, CpPaginatedMeta } from '@/lib/types/cp'
import { extractArray } from './ai-constants'

interface Props {
  workspaceId?: string
  canManage: boolean
}

export function KnowledgeBasePanel({ workspaceId, canManage }: Props) {
  const [items, setItems] = useState<CpAiKnowledgeItem[]>([])
  const [meta, setMeta] = useState<CpPaginatedMeta | null>(null)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [activeFilter, setActiveFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>(
    'ALL',
  )
  const [loading, setLoading] = useState(true)

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<CpAiKnowledgeItem | null>(null)
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('')
  const [content, setContent] = useState('')
  const [isActive, setIsActive] = useState(true)
  const [saving, setSaving] = useState(false)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  const loadKnowledge = useCallback(async () => {
    if (!workspaceId) return
    setLoading(true)
    try {
      const res = await cpApi.get<{
        data: CpAiKnowledgeItem[]
        meta?: CpPaginatedMeta
      }>(URLS.ai.knowledge, {
        params: {
          page,
          limit: 15,
          ...(activeFilter !== 'ALL'
            ? { isActive: activeFilter === 'ACTIVE' }
            : {}),
          ...(search.trim() ? { search: search.trim() } : {}),
        },
      })
      setItems(extractArray<CpAiKnowledgeItem>(res.data, ['data']))
      setMeta(res.data?.meta ?? null)
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to load knowledge base',
      )
    } finally {
      setLoading(false)
    }
  }, [workspaceId, page, search, activeFilter])

  useEffect(() => {
    loadKnowledge()
  }, [loadKnowledge])

  function openCreate() {
    setEditing(null)
    setTitle('')
    setCategory('FAQ')
    setContent('')
    setIsActive(true)
    setModalOpen(true)
  }

  function openEdit(item: CpAiKnowledgeItem) {
    setEditing(item)
    setTitle(item.title)
    setCategory(item.category || '')
    setContent(item.content)
    setIsActive(item.isActive)
    setModalOpen(true)
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim() || !content.trim()) {
      toast.error('Title and content are required')
      return
    }
    setSaving(true)
    try {
      const payload = {
        title: title.trim(),
        category: category.trim() || undefined,
        content: content.trim(),
        isActive,
      }
      if (editing) {
        const url = URLS.ai.knowledge_one.replace('{itemId}', editing.id)
        await cpApi.patch(url, payload)
        toast.success('Knowledge item updated')
      } else {
        await cpApi.post(URLS.ai.knowledge, payload)
        toast.success('Knowledge item added')
      }
      setModalOpen(false)
      loadKnowledge()
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to save knowledge item',
      )
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(itemId: string) {
    try {
      const url = URLS.ai.knowledge_one.replace('{itemId}', itemId)
      await cpApi.delete(url)
      toast.success('Knowledge item deleted')
      setConfirmDeleteId(null)
      loadKnowledge()
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to delete knowledge item',
      )
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          {(['ALL', 'ACTIVE', 'INACTIVE'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => {
                setActiveFilter(st)
                setPage(1)
              }}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold ${
                activeFilter === st
                  ? 'bg-neutral-800 text-white border border-neutral-600'
                  : 'text-[var(--cp-text-3,#888)] hover:text-white hover:bg-[var(--cp-surface-2,#1A1A1A)]'
              }`}
            >
              {st === 'ALL' ? 'All' : st === 'ACTIVE' ? 'Active' : 'Inactive'}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-64">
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
              placeholder="Search FAQs & policies..."
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] text-xs text-[var(--cp-text-1,#FFF)] focus:outline-none focus:border-[var(--cp-primary,#10B981)]"
            />
          </div>

          {canManage && (
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--cp-primary,#10B981)] hover:opacity-90 text-white text-xs font-semibold shrink-0"
            >
              <Plus size={14} /> Add Knowledge
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-24 rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] animate-pulse"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <CpEmptyState
          icon={<BookOpen size={26} />}
          title="No knowledge base entries yet"
          description="Add FAQs, pricing notes, and business policies so Conversation & Voice AI can answer accurately."
          action={
            canManage && (
              <button
                type="button"
                onClick={openCreate}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--cp-primary,#10B981)] text-white text-xs font-semibold"
              >
                <Plus size={14} /> Add First Knowledge Item
              </button>
            )
          }
        />
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <div
              key={item.id}
              className="p-4 rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] flex flex-col sm:flex-row sm:items-start justify-between gap-3"
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="text-sm font-bold text-[var(--cp-text-1,#FFF)]">
                    {item.title}
                  </h4>
                  <CpStatusBadge status={item.isActive ? 'ACTIVE' : 'INACTIVE'} />
                  {item.category && (
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[var(--cp-surface-2,#1A1A1A)] text-[#10B981] border border-[var(--cp-border,#222)]">
                      {item.category}
                    </span>
                  )}
                </div>
                <p className="text-xs text-[var(--cp-text-2,#AAA)] whitespace-pre-wrap line-clamp-3">
                  {item.content}
                </p>
                <p className="text-[10px] text-[var(--cp-text-3,#777)]">
                  Updated {formatRelativeTime(item.updatedAt || item.createdAt)}
                </p>
              </div>

              {canManage && (
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEdit(item)}
                    className="p-1.5 rounded-lg text-[var(--cp-text-2,#999)] hover:text-white hover:bg-[var(--cp-surface-2,#1A1A1A)]"
                    title="Edit"
                  >
                    <Edit3 size={14} />
                  </button>
                  {confirmDeleteId === item.id ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        className="px-2 py-1 rounded bg-red-600 text-white text-[11px] font-semibold"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2 py-1 rounded bg-neutral-700 text-neutral-200 text-[11px]"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(item.id)}
                      className="p-1.5 rounded-lg text-red-400/80 hover:text-red-400 hover:bg-red-500/10"
                      title="Delete"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {meta && meta.totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-[var(--cp-text-3,#888)] pt-2">
          <span>
            Page {meta.page} of {meta.totalPages}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="p-1.5 rounded-lg hover:bg-[var(--cp-surface,#141414)] disabled:opacity-40"
            >
              <ChevronLeft size={14} />
            </button>
            <button
              type="button"
              disabled={page >= meta.totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="p-1.5 rounded-lg hover:bg-[var(--cp-surface,#141414)] disabled:opacity-40"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}

      <Dialog
        open={modalOpen}
        onOpenChange={setModalOpen}
        title={editing ? 'Edit Knowledge Item' : 'Add Knowledge Base Item'}
        description="Provide factual FAQs, booking rules, or business details for your AI Employees."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
                Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Studio Opening Hours & Location"
                className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-sm text-[var(--cp-text-1,#FFF)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
                Category
              </label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="FAQ"
                className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-sm text-[var(--cp-text-1,#FFF)]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
              Knowledge Content *
            </label>
            <textarea
              required
              rows={6}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="We are open Monday to Saturday from 9:00 AM to 6:00 PM WAT..."
              className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-[var(--cp-text-1,#FFF)]"
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-[var(--cp-text-2,#AAA)] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="rounded border-[var(--cp-border,#333)] bg-[var(--cp-surface-2,#1A1A1A)] text-[#10B981]"
            />
            Active in AI retrieval context
          </label>

          <div className="flex justify-end gap-2 pt-2 border-t border-[var(--cp-border,#222)]">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-lg text-xs font-medium text-[var(--cp-text-2,#AAA)] hover:bg-[var(--cp-surface-2,#1A1A1A)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-lg bg-[var(--cp-primary,#10B981)] text-white text-xs font-semibold disabled:opacity-50"
            >
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Add Item'}
            </button>
          </div>
        </form>
      </Dialog>
    </div>
  )
}
