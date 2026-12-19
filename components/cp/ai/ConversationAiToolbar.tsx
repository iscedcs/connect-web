'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { Bot, Sparkles } from 'lucide-react'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import type {
  CpAiConversationMode,
  CpAiSuggestReplyResponse,
} from '@/lib/types/cp'
import { CONVERSATION_AI_MODES, classifyAiError } from './ai-constants'

interface Props {
  conversationId: string
  initialMode?: CpAiConversationMode
  onApplyDraft: (draft: string) => void
  onModeChanged?: (mode: CpAiConversationMode) => void
}

export function ConversationAiToolbar({
  conversationId,
  initialMode = 'SUGGEST_ONLY',
  onApplyDraft,
  onModeChanged,
}: Props) {
  const [aiMode, setAiMode] = useState<CpAiConversationMode>(initialMode)
  const [updatingMode, setUpdatingMode] = useState(false)
  const [suggesting, setSuggesting] = useState(false)
  const [instruction, setInstruction] = useState('')
  const [showInstruction, setShowInstruction] = useState(false)

  async function handleModeChange(nextMode: CpAiConversationMode) {
    setAiMode(nextMode)
    setUpdatingMode(true)
    try {
      const url = URLS.ai.conversation_mode.replace(
        '{conversationId}',
        conversationId,
      )
      await cpApi.patch(url, { aiMode: nextMode })
      toast.success(`Conversation AI set to ${nextMode.replace('_', ' ')}`)
      onModeChanged?.(nextMode)
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to update AI mode',
      )
    } finally {
      setUpdatingMode(false)
    }
  }

  async function handleSuggestReply() {
    setSuggesting(true)
    try {
      const url = URLS.ai.conversation_suggest.replace(
        '{conversationId}',
        conversationId,
      )
      const res = await cpApi.post<CpAiSuggestReplyResponse>(url, {
        instruction: instruction.trim() || undefined,
      })
      if (res.data?.draftReply) {
        onApplyDraft(res.data.draftReply)
        toast.success(`AI draft generated (${res.data.model})`)
      } else {
        toast.info('AI returned an empty draft')
      }
      setShowInstruction(false)
      setInstruction('')
    } catch (err: unknown) {
      const classified = classifyAiError(err)
      toast.error(classified.message)
    } finally {
      setSuggesting(false)
    }
  }

  return (
    <div className="px-3 py-2 border-b border-[var(--cp-border,#222)] bg-[var(--cp-surface-2,#181818)]/70 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Bot size={14} className="text-[#10B981]" />
          <span className="text-[11px] font-semibold text-[var(--cp-text-2,#AAA)]">
            AI Mode:
          </span>
          <select
            disabled={updatingMode}
            value={aiMode}
            onChange={(e) =>
              handleModeChange(e.target.value as CpAiConversationMode)
            }
            className="px-2 py-1 rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-[11px] font-medium text-white focus:outline-none focus:border-[var(--cp-primary,#10B981)] disabled:opacity-50"
          >
            {CONVERSATION_AI_MODES.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowInstruction((v) => !v)}
            className="px-2 py-1 rounded-lg text-[11px] text-[var(--cp-text-3,#888)] hover:text-white hover:bg-[var(--cp-surface,#141414)]"
          >
            {showInstruction ? 'Hide hint' : '+ Hint'}
          </button>
          <button
            type="button"
            disabled={suggesting}
            onClick={handleSuggestReply}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--cp-primary,#10B981)]/15 hover:bg-[var(--cp-primary,#10B981)]/25 border border-[var(--cp-primary,#10B981)]/30 text-[#10B981] text-[11px] font-semibold disabled:opacity-50"
          >
            <Sparkles size={12} />
            {suggesting ? 'Drafting...' : 'Suggest AI Reply'}
          </button>
        </div>
      </div>

      {showInstruction && (
        <input
          type="text"
          value={instruction}
          onChange={(e) => setInstruction(e.target.value)}
          placeholder="Optional guidance (e.g. share Tuesday 10 AM availability)..."
          className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-[11px] text-white focus:outline-none focus:border-[var(--cp-primary,#10B981)]"
        />
      )}
    </div>
  )
}
