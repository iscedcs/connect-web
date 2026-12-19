'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { toast } from 'sonner'
import { AlertTriangle, Send, Sparkles, Star } from 'lucide-react'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import { Dialog } from '@/components/cp/shared/Dialog'
import { CpStatusBadge } from '@/components/cp/shared/CpStatusBadge'
import type { CpExternalReview } from '@/lib/types/cp'
import {
  isQuotaOrAiBlockedError,
  REVIEW_REPLY_TONES,
} from './reputation-constants'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  review: CpExternalReview | null
  onReplied: () => void
}

export function ReviewReplyModal({
  open,
  onOpenChange,
  review,
  onReplied,
}: Props) {
  const params = useParams<{ workspaceSlug?: string; slug?: string }>()
  const workspaceSlug = params?.workspaceSlug || params?.slug || ''
  const [tone, setTone] = useState('WARM')
  const [instruction, setInstruction] = useState('')
  const [replyText, setReplyText] = useState('')
  const [suggesting, setSuggesting] = useState(false)
  const [publishing, setPublishing] = useState(false)
  const [aiError, setAiError] = useState<ReturnType<
    typeof isQuotaOrAiBlockedError
  > | null>(null)

  useEffect(() => {
    if (!open || !review) return
    setReplyText(review.replyText || review.aiDraftReply || '')
    setInstruction('')
    setAiError(null)
  }, [open, review])

  async function handleSuggestAiReply() {
    if (!review) return
    setSuggesting(true)
    setAiError(null)
    try {
      const url = URLS.reputation.review_suggest_reply.replace(
        '{reviewId}',
        review.id,
      )
      const res = await cpApi.post<{ draftReply: string; model: string }>(url, {
        tone,
        instruction: instruction.trim() || undefined,
      })
      if (res.data?.draftReply) {
        setReplyText(res.data.draftReply)
        toast.success(`AI draft generated (${res.data.model})`)
      }
    } catch (err: unknown) {
      const classified = isQuotaOrAiBlockedError(err)
      if (classified.kind === 'OTHER') {
        toast.error(classified.message)
      } else {
        setAiError(classified)
      }
    } finally {
      setSuggesting(false)
    }
  }

  async function handlePublish(e: React.FormEvent) {
    e.preventDefault()
    if (!review || !replyText.trim()) {
      toast.error('Reply text is required')
      return
    }
    setPublishing(true)
    try {
      const url = URLS.reputation.review_reply.replace('{reviewId}', review.id)
      const res = await cpApi.post<{ pushedExternal?: boolean }>(url, {
        replyText: replyText.trim(),
      })
      toast.success(
        res.data?.pushedExternal
          ? 'Reply saved and published to external provider'
          : 'Reply saved',
      )
      onOpenChange(false)
      onReplied()
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to save review reply',
      )
    } finally {
      setPublishing(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={review ? `Reply to ${review.reviewerName}` : 'Reply to Review'}
      description="Draft an AI response or write a custom reply to publish."
      className="lg:max-w-xl"
    >
      {review && (
        <div className="space-y-4">
          {/* Review Quote */}
          <div className="p-3.5 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-white">
                  {review.reviewerName}
                </span>
                <CpStatusBadge status={review.provider} />
              </div>
              <div className="flex items-center gap-0.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star
                    key={n}
                    size={13}
                    className={
                      n <= review.rating
                        ? 'text-amber-400 fill-amber-400'
                        : 'text-neutral-600'
                    }
                  />
                ))}
              </div>
            </div>
            <p className="text-xs text-[var(--cp-text-2,#CCC)]">
              {review.comment || '(Rating left without written comment)'}
            </p>
          </div>

          {aiError && (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-2">
              <AlertTriangle size={15} className="text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-1 text-xs text-amber-200">
                <p>{aiError.message}</p>
                {aiError.kind === 'QUOTA' && workspaceSlug && (
                  <Link
                    href={`/cp/${workspaceSlug}/campaigns?tab=metering`}
                    className="inline-block underline font-semibold mr-3"
                  >
                    Top up Credits
                  </Link>
                )}
                {aiError.kind === 'PLUGIN_DISABLED' && (
                  <Link
                    href="/cp/org/subscription"
                    className="inline-block underline font-semibold"
                  >
                    Manage Org AI Plugin
                  </Link>
                )}
              </div>
            </div>
          )}

          {/* AI Draft Assist */}
          <div className="p-3 rounded-xl bg-black/25 border border-[var(--cp-border,#222)] space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-[#10B981] inline-flex items-center gap-1">
                <Sparkles size={12} /> AI Review Responder
              </span>
              <div className="flex items-center gap-2">
                <select
                  value={tone}
                  onChange={(e) => setTone(e.target.value)}
                  className="px-2 py-1 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-[11px] text-white"
                >
                  {REVIEW_REPLY_TONES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={suggesting}
                  onClick={handleSuggestAiReply}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--cp-primary,#10B981)]/15 hover:bg-[var(--cp-primary,#10B981)]/25 border border-[var(--cp-primary,#10B981)]/30 text-[#10B981] text-[11px] font-semibold disabled:opacity-50"
                >
                  <Sparkles size={11} />
                  {suggesting ? 'Drafting...' : 'Suggest AI Reply'}
                </button>
              </div>
            </div>

            <input
              type="text"
              value={instruction}
              onChange={(e) => setInstruction(e.target.value)}
              placeholder="Optional guidance (e.g. invite them back for a discount)..."
              className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] text-[11px] text-white"
            />
          </div>

          {/* Reply Form */}
          <form onSubmit={handlePublish} className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
                Public Response *
              </label>
              <textarea
                required
                rows={4}
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Thank you so much for your feedback..."
                className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-white focus:outline-none focus:border-[var(--cp-primary,#10B981)]"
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
                disabled={publishing || !replyText.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--cp-primary,#10B981)] text-white text-xs font-semibold disabled:opacity-40"
              >
                <Send size={13} />
                {publishing ? 'Publishing...' : 'Publish Reply'}
              </button>
            </div>
          </form>
        </div>
      )}
    </Dialog>
  )
}
