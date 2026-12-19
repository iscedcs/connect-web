'use client'

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Star } from 'lucide-react'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import { Dialog } from '@/components/cp/shared/Dialog'
import type { CpReputationSource } from '@/lib/types/cp'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  sources: CpReputationSource[]
  onIngested: () => void
}

export function IngestReviewModal({
  open,
  onOpenChange,
  sources,
  onIngested,
}: Props) {
  const [sourceId, setSourceId] = useState('')
  const [externalReviewId, setExternalReviewId] = useState('')
  const [reviewerName, setReviewerName] = useState('')
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    setSourceId(sources[0]?.id ?? '')
    setExternalReviewId(`manual-${Date.now()}`)
    setReviewerName('')
    setRating(5)
    setComment('')
  }, [open, sources])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!sourceId || !reviewerName.trim() || !externalReviewId.trim()) {
      toast.error('Select a source and provide reviewer details')
      return
    }

    setSaving(true)
    try {
      await cpApi.post(URLS.reputation.reviews_ingest, {
        sourceId,
        externalReviewId: externalReviewId.trim(),
        reviewerName: reviewerName.trim(),
        rating,
        comment: comment.trim() || undefined,
      })
      toast.success('Review logged to feed')
      onOpenChange(false)
      onIngested()
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to log review',
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Log External Review"
      description="Manually record a Google, Facebook, or offline customer review."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
            Review Source *
          </label>
          <select
            required
            value={sourceId}
            onChange={(e) => setSourceId(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-sm text-white"
          >
            <option value="">-- Select source --</option>
            {sources.map((s) => (
              <option key={s.id} value={s.id}>
                {s.displayName} ({s.provider})
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
              Reviewer Name *
            </label>
            <input
              type="text"
              required
              value={reviewerName}
              onChange={(e) => setReviewerName(e.target.value)}
              placeholder="Kemi Adeyemi"
              className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-sm text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
              External Review ID *
            </label>
            <input
              type="text"
              required
              value={externalReviewId}
              onChange={(e) => setExternalReviewId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs font-mono text-white"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1.5">
            Star Rating
          </label>
          <div className="flex items-center gap-1.5">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                className="p-1.5 rounded-lg hover:bg-[var(--cp-surface-2,#1A1A1A)]"
              >
                <Star
                  size={20}
                  className={
                    star <= rating
                      ? 'text-amber-400 fill-amber-400'
                      : 'text-neutral-600'
                  }
                />
              </button>
            ))}
            <span className="ml-2 text-xs font-semibold text-white">
              {rating} / 5
            </span>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
            Review Comment
          </label>
          <textarea
            rows={4}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Amazing experience and responsive staff!"
            className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-white resize-none"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-[var(--cp-border,#222)]">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="px-4 py-2 rounded-lg text-xs font-medium text-[var(--cp-text-2,#AAA)] hover:bg-[var(--cp-surface-2,#1A1A1A)]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving || sources.length === 0}
            className="px-4 py-2 rounded-lg bg-[var(--cp-primary,#10B981)] text-white text-xs font-semibold disabled:opacity-40"
          >
            {saving ? 'Saving...' : 'Save Review'}
          </button>
        </div>
      </form>
    </Dialog>
  )
}
