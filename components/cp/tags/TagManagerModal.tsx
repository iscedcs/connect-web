'use client'

import { useState } from 'react'
import { Edit2, Plus, Trash2, Check, X } from 'lucide-react'
import { toast } from 'sonner'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import { useCpRole } from '@/hooks/cp/useCpRole'
import { Dialog } from '@/components/cp/shared/Dialog'
import { TagChip } from './TagChip'
import type { CpTag } from '@/lib/types/cp'

const PRESET_COLORS = [
  '#6366F1',
  '#10B981',
  '#3B82F6',
  '#F59E0B',
  '#EF4444',
  '#EC4899',
  '#8B5CF6',
  '#14B8A6',
]

interface TagManagerModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  tags: CpTag[]
  onChanged: () => void
}

export function TagManagerModal({
  open,
  onOpenChange,
  tags,
  onChanged,
}: TagManagerModalProps) {
  const { canManageStaff } = useCpRole()
  const [name, setName] = useState('')
  const [color, setColor] = useState(PRESET_COLORS[0])
  const [submitting, setSubmitting] = useState(false)

  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [editColor, setEditColor] = useState(PRESET_COLORS[0])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    setSubmitting(true)
    try {
      await cpApi.post(URLS.tags.create, {
        name: name.trim(),
        color,
      })
      toast.success('Tag created')
      setName('')
      setColor(PRESET_COLORS[0])
      onChanged()
    } catch (err: any) {
      toast.error(err.message || 'Failed to create tag')
    } finally {
      setSubmitting(false)
    }
  }

  function startEdit(tag: CpTag) {
    setEditingId(tag.id)
    setEditName(tag.name)
    setEditColor(tag.color || PRESET_COLORS[0])
  }

  async function handleSaveEdit(tagId: string) {
    if (!editName.trim()) return
    setSubmitting(true)
    try {
      await cpApi.patch(URLS.tags.update.replace('{tagId}', tagId), {
        name: editName.trim(),
        color: editColor,
      })
      toast.success('Tag updated')
      setEditingId(null)
      onChanged()
    } catch (err: any) {
      toast.error(err.message || 'Failed to update tag')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDelete(tag: CpTag) {
    if (!confirm(`Delete tag "${tag.name}" from all leads and clients?`)) return
    setSubmitting(true)
    try {
      await cpApi.delete(URLS.tags.delete.replace('{tagId}', tag.id))
      toast.success('Tag deleted')
      onChanged()
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete tag')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Contact & Lead Tags"
      description="Organize leads and clients with shared workspace tags"
    >
      <div className="space-y-5">
        {canManageStaff && (
          <form
            onSubmit={handleCreate}
            className="p-3.5 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#2A2A2A)] space-y-3"
          >
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="New tag name (e.g. VIP, Hot Lead)"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={50}
                className="flex-1 px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-[var(--cp-text-1,#FFF)] outline-none focus:border-[var(--cp-primary,#10B981)]"
              />
              <button
                type="submit"
                disabled={submitting || !name.trim()}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-[var(--cp-primary,#10B981)] text-white hover:opacity-90 disabled:opacity-50"
              >
                <Plus size={14} />
                <span>Add</span>
              </button>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {PRESET_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={`w-5 h-5 rounded-full border-2 transition-transform ${
                    color.toUpperCase() === c.toUpperCase()
                      ? 'border-white scale-110'
                      : 'border-transparent opacity-75 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: c }}
                  aria-label={`Select color ${c}`}
                />
              ))}
              <input
                type="text"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                placeholder="#6366F1"
                className="w-20 px-2 py-1 text-[10px] font-mono rounded bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-[var(--cp-text-2,#AAA)]"
              />
            </div>
          </form>
        )}

        <div className="space-y-2 max-h-72 overflow-y-auto">
          {tags.length === 0 ? (
            <p className="text-xs text-[var(--cp-text-3,#666)] text-center py-6">
              No tags created yet.
            </p>
          ) : (
            tags.map((tag) => (
              <div
                key={tag.id}
                className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)]"
              >
                {editingId === tag.id ? (
                  <div className="flex items-center gap-2 flex-1">
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="flex-1 px-2.5 py-1 text-xs rounded bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-white"
                    />
                    <input
                      type="color"
                      value={editColor}
                      onChange={(e) => setEditColor(e.target.value)}
                      className="w-7 h-7 rounded bg-transparent cursor-pointer"
                    />
                    <button
                      type="button"
                      onClick={() => handleSaveEdit(tag.id)}
                      disabled={submitting}
                      className="p-1.5 rounded-lg bg-[var(--cp-primary,#10B981)]/15 text-[var(--cp-primary,#10B981)]"
                    >
                      <Check size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="p-1.5 rounded-lg text-[var(--cp-text-3,#666)] hover:text-white"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-2.5 min-w-0">
                      <TagChip tag={tag} size="sm" />
                      {tag._count && (
                        <span className="text-[10px] text-[var(--cp-text-3,#666)]">
                          {tag._count.leadTags} leads · {tag._count.clientTags} clients
                        </span>
                      )}
                    </div>

                    {canManageStaff && (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEdit(tag)}
                          className="p-1.5 rounded-lg text-[var(--cp-text-3,#666)] hover:text-white hover:bg-white/5"
                          title="Edit tag"
                        >
                          <Edit2 size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(tag)}
                          className="p-1.5 rounded-lg text-[var(--cp-text-3,#666)] hover:text-red-400 hover:bg-red-500/10"
                          title="Delete tag"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </Dialog>
  )
}
