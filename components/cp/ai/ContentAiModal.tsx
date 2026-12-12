'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { toast } from 'sonner'
import { AlertTriangle, Check, Copy, Sparkles } from 'lucide-react'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import { Dialog } from '@/components/cp/shared/Dialog'
import type {
  CpAiContentType,
  CpAiGenerateContentResponse,
  CpAiTone,
} from '@/lib/types/cp'
import {
  AI_CONTENT_TYPES,
  AI_TONES,
  classifyAiError,
} from './ai-constants'

interface StudioProps {
  defaultContentType?: CpAiContentType
  contextConversationId?: string
  onApply?: (content: string) => void
  onOpenSettings?: () => void
}

export function ContentAiStudio({
  defaultContentType = 'EMAIL_CAMPAIGN',
  contextConversationId,
  onApply,
  onOpenSettings,
}: StudioProps) {
  const params = useParams<{ workspaceSlug?: string; slug?: string }>()
  const workspaceSlug = params?.workspaceSlug || params?.slug || ''
  const [contentType, setContentType] =
    useState<CpAiContentType>(defaultContentType)
  const [tone, setTone] = useState<CpAiTone>('PROFESSIONAL')
  const [targetAudience, setTargetAudience] = useState('')
  const [language, setLanguage] = useState('English')
  const [maxLength, setMaxLength] = useState('600')
  const [prompt, setPrompt] = useState('')
  const [generating, setGenerating] = useState(false)
  const [result, setResult] = useState<CpAiGenerateContentResponse | null>(null)
  const [aiError, setAiError] = useState<ReturnType<
    typeof classifyAiError
  > | null>(null)
  const [copied, setCopied] = useState(false)

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault()
    if (!prompt.trim()) {
      toast.error('Describe what you want Content AI to write')
      return
    }

    setGenerating(true)
    setAiError(null)
    try {
      const res = await cpApi.post<CpAiGenerateContentResponse>(
        URLS.ai.content_generate,
        {
          contentType,
          tone,
          prompt: prompt.trim(),
          targetAudience: targetAudience.trim() || undefined,
          language: language.trim() || undefined,
          maxLength: Math.min(4000, Math.max(50, Number(maxLength) || 600)),
          ...(contextConversationId ? { contextConversationId } : {}),
        },
      )
      setResult(res.data)
      toast.success('Content generated')
    } catch (err: unknown) {
      const classified = classifyAiError(err)
      if (classified.kind === 'OTHER') {
        toast.error(classified.message)
      } else {
        setAiError(classified)
      }
    } finally {
      setGenerating(false)
    }
  }

  function handleCopy() {
    if (!result?.content) return
    navigator.clipboard
      .writeText(result.content)
      .then(() => {
        setCopied(true)
        toast.success('Copied to clipboard')
        setTimeout(() => setCopied(false), 1800)
      })
      .catch(() => toast.error('Copy failed'))
  }

  return (
    <div className="space-y-4">
      {aiError && (
        <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-2.5">
          <AlertTriangle size={16} className="text-amber-400 shrink-0 mt-0.5" />
          <div className="flex-1 space-y-1.5">
            <p className="text-xs text-amber-200">{aiError.message}</p>
            <div className="flex flex-wrap gap-2">
              {aiError.kind === 'QUOTA' && workspaceSlug && (
                <Link
                  href={`/cp/${workspaceSlug}/campaigns?tab=metering`}
                  className="px-2.5 py-1 rounded-md bg-amber-500/20 text-amber-200 text-[11px] font-semibold"
                >
                  Top up Credits
                </Link>
              )}
              {aiError.kind === 'PLUGIN_DISABLED' && (
                <Link
                  href="/cp/org/subscription"
                  className="px-2.5 py-1 rounded-md bg-amber-500/20 text-amber-200 text-[11px] font-semibold"
                >
                  Enable in Org Billing
                </Link>
              )}
              {(aiError.kind === 'PLUGIN_DISABLED' ||
                aiError.kind === 'UNCONFIGURED') &&
                onOpenSettings && (
                  <button
                    type="button"
                    onClick={onOpenSettings}
                    className="px-2.5 py-1 rounded-md bg-[var(--cp-primary,#10B981)] text-white text-[11px] font-semibold"
                  >
                    Configure BYOK Provider
                  </button>
                )}
            </div>
          </div>
        </div>
      )}

      <form
        onSubmit={handleGenerate}
        className="p-4 rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
              Content Type
            </label>
            <select
              value={contentType}
              onChange={(e) =>
                setContentType(e.target.value as CpAiContentType)
              }
              className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-[var(--cp-text-1,#FFF)]"
            >
              {AI_CONTENT_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
              Tone
            </label>
            <select
              value={tone}
              onChange={(e) => setTone(e.target.value as CpAiTone)}
              className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-[var(--cp-text-1,#FFF)]"
            >
              {AI_TONES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
              Target Audience
            </label>
            <input
              type="text"
              value={targetAudience}
              onChange={(e) => setTargetAudience(e.target.value)}
              placeholder="Returning VIP clients"
              className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-[var(--cp-text-1,#FFF)]"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
                Language
              </label>
              <input
                type="text"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-[var(--cp-text-1,#FFF)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
                Max Chars
              </label>
              <input
                type="number"
                min="50"
                max="4000"
                value={maxLength}
                onChange={(e) => setMaxLength(e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-[var(--cp-text-1,#FFF)]"
              />
            </div>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
            Prompt *
          </label>
          <textarea
            required
            rows={4}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Draft a holiday discount offer for returning studio clients with a booking CTA..."
            className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-[var(--cp-text-1,#FFF)] focus:outline-none focus:border-[var(--cp-primary,#10B981)]"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={generating}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--cp-primary,#10B981)] hover:opacity-90 text-white text-xs font-semibold disabled:opacity-50"
          >
            <Sparkles size={14} />
            {generating ? 'Generating...' : 'Generate Content'}
          </button>
        </div>
      </form>

      {result && (
        <div className="p-4 rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--cp-border,#222)]">
            <div className="flex items-center gap-2 text-[11px] text-[var(--cp-text-3,#888)]">
              <span className="font-semibold text-[#10B981]">
                {result.model}
              </span>
              <span>•</span>
              <span className="font-mono">
                {result.usage.totalTokens} tokens ({result.usage.promptTokens}p /{' '}
                {result.usage.completionTokens}c)
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] hover:bg-neutral-800 border border-[var(--cp-border,#222)] text-xs text-white"
              >
                {copied ? <Check size={12} /> : <Copy size={12} />}
                {copied ? 'Copied' : 'Copy'}
              </button>
              {onApply && (
                <button
                  type="button"
                  onClick={() => onApply(result.content)}
                  className="px-3 py-1 rounded-lg bg-[var(--cp-primary,#10B981)] text-white text-xs font-semibold"
                >
                  Use Content
                </button>
              )}
            </div>
          </div>

          <pre className="whitespace-pre-wrap text-xs text-[var(--cp-text-1,#FFF)] font-sans leading-relaxed">
            {result.content}
          </pre>
        </div>
      )}
    </div>
  )
}

interface ModalProps extends StudioProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ContentAiModal({
  open,
  onOpenChange,
  ...studioProps
}: ModalProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Content AI Assistant"
      description="Generate email campaigns, SMS/WhatsApp replies, proposals, or service copy using workspace context."
      className="lg:max-w-3xl"
    >
      <ContentAiStudio
        {...studioProps}
        onApply={
          studioProps.onApply
            ? (text) => {
                studioProps.onApply?.(text)
                onOpenChange(false)
              }
            : undefined
        }
      />
    </Dialog>
  )
}
