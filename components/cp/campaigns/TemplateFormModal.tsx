'use client'

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Code, Eye, Sparkles } from 'lucide-react'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import { Dialog } from '@/components/cp/shared/Dialog'
import { ContentAiModal } from '@/components/cp/ai/ContentAiModal'
import type { CpEmailTemplate } from '@/lib/types/cp'
import { CAMPAIGN_MERGE_TAGS } from './campaign-constants'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  template: CpEmailTemplate | null
  onSaved: () => void
}

export function TemplateFormModal({
  open,
  onOpenChange,
  template,
  onSaved,
}: Props) {
  const [name, setName] = useState('')
  const [category, setCategory] = useState('')
  const [subject, setSubject] = useState('')
  const [htmlBody, setHtmlBody] = useState('')
  const [textBody, setTextBody] = useState('')
  const [previewMode, setPreviewMode] = useState(false)
  const [contentAiOpen, setContentAiOpen] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    setPreviewMode(false)
    if (template) {
      setName(template.name)
      setCategory(template.category || '')
      setSubject(template.subject)
      setHtmlBody(template.htmlBody)
      setTextBody(template.textBody || '')
    } else {
      setName('')
      setCategory('')
      setSubject('')
      setHtmlBody(
        '<p>Hi {{firstName}},</p>\n<p>Thanks for connecting with {{workspace.name}}!</p>',
      )
      setTextBody('')
    }
  }, [open, template])

  function insertToken(token: string) {
    setHtmlBody((prev) => `${prev}${prev.endsWith(' ') || !prev ? '' : ' '}${token}`)
  }

  function handleApplyAiCopy(text: string) {
    const hasHtml = /<(p|div|h[1-6]|br|ul|ol|table)\b/i.test(text)
    const formatted = hasHtml
      ? text
      : text
          .split(/\n{2,}/)
          .map((p) => `<p>${p.trim().replace(/\n/g, '<br />')}</p>`)
          .join('\n')
    setHtmlBody(formatted)
    if (!textBody.trim()) {
      setTextBody(text)
    }
    toast.success('AI copy applied to template body')
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim() || !subject.trim() || !htmlBody.trim()) {
      toast.error('Name, subject, and HTML body are required')
      return
    }

    setSaving(true)
    try {
      const payload = {
        name: name.trim(),
        category: category.trim() || undefined,
        subject: subject.trim(),
        htmlBody,
        textBody: textBody.trim() || undefined,
      }
      if (template) {
        const url = URLS.campaigns.template_one.replace(
          '{templateId}',
          template.id,
        )
        await cpApi.patch(url, payload)
        toast.success('Template updated')
      } else {
        await cpApi.post(URLS.campaigns.templates, payload)
        toast.success('Template created')
      }
      onOpenChange(false)
      onSaved()
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to save template',
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={template ? 'Edit Email Template' : 'New Email Template'}
      description="Create reusable HTML & plain-text email templates with merge variables."
      className="lg:max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
              Template Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Welcome Onboarding Email"
              className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-sm text-[var(--cp-text-1,#FFF)] focus:outline-none focus:border-[var(--cp-primary,#10B981)]"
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
              placeholder="ONBOARDING / PROMO"
              className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-sm text-[var(--cp-text-1,#FFF)] focus:outline-none focus:border-[var(--cp-primary,#10B981)]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
            Email Subject *
          </label>
          <input
            type="text"
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Welcome to {{workspace.name}}, {{firstName}}!"
            className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-sm text-[var(--cp-text-1,#FFF)] focus:outline-none focus:border-[var(--cp-primary,#10B981)]"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-medium text-[var(--cp-text-2,#AAA)]">
              HTML Body *
            </label>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setContentAiOpen(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#10B981]/15 hover:bg-[#10B981]/25 text-[#10B981] text-[11px] font-semibold mr-1"
              >
                <Sparkles size={12} /> Write with AI
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode(false)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium ${
                  !previewMode
                    ? 'bg-neutral-800 text-white'
                    : 'text-[var(--cp-text-3,#888)] hover:text-white'
                }`}
              >
                <Code size={12} /> HTML
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode(true)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium ${
                  previewMode
                    ? 'bg-neutral-800 text-white'
                    : 'text-[var(--cp-text-3,#888)] hover:text-white'
                }`}
              >
                <Eye size={12} /> Preview
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 pb-1">
            <span className="text-[10px] text-[var(--cp-text-3,#777)]">
              Insert variable:
            </span>
            {CAMPAIGN_MERGE_TAGS.map((tag) => (
              <button
                key={tag.token}
                type="button"
                onClick={() => insertToken(tag.token)}
                className="px-2 py-0.5 rounded bg-[var(--cp-surface-2,#1A1A1A)] hover:bg-neutral-800 border border-[var(--cp-border,#222)] text-[10px] font-mono text-[#10B981]"
              >
                {tag.token}
              </button>
            ))}
          </div>

          {previewMode ? (
            <div className="rounded-xl overflow-hidden border border-[var(--cp-border,#222)] bg-white h-56">
              <iframe
                title="Email Template Preview"
                sandbox=""
                srcDoc={htmlBody}
                className="w-full h-full border-0"
              />
            </div>
          ) : (
            <textarea
              required
              rows={8}
              value={htmlBody}
              onChange={(e) => setHtmlBody(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs font-mono text-[var(--cp-text-1,#FFF)] focus:outline-none focus:border-[var(--cp-primary,#10B981)]"
            />
          )}
        </div>

        <div>
          <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
            Plain Text Fallback (optional)
          </label>
          <textarea
            rows={3}
            value={textBody}
            onChange={(e) => setTextBody(e.target.value)}
            placeholder="Plain text version for email clients without HTML..."
            className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-[var(--cp-text-1,#FFF)] focus:outline-none focus:border-[var(--cp-primary,#10B981)] resize-none"
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--cp-border,#222)]">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="px-4 py-2 rounded-lg text-xs font-medium text-[var(--cp-text-2,#AAA)] hover:bg-[var(--cp-surface-2,#1A1A1A)]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-lg bg-[var(--cp-primary,#10B981)] hover:opacity-90 text-white text-xs font-semibold disabled:opacity-50"
          >
            {saving
              ? 'Saving...'
              : template
                ? 'Save Template'
                : 'Create Template'}
          </button>
        </div>
      </form>

      <ContentAiModal
        open={contentAiOpen}
        onOpenChange={setContentAiOpen}
        defaultContentType="EMAIL_CAMPAIGN"
        onApply={handleApplyAiCopy}
      />
    </Dialog>
  )
}
