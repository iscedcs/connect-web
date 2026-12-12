'use client'

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Code, Eye, Filter, Sparkles } from 'lucide-react'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import { Dialog } from '@/components/cp/shared/Dialog'
import { ContentAiModal } from '@/components/cp/ai/ContentAiModal'
import { extractArray } from '@/components/cp/messaging/messaging-constants'
import type {
  CpCampaignAudienceFilter,
  CpEmailCampaign,
  CpEmailTemplate,
} from '@/lib/types/cp'
import { CAMPAIGN_MERGE_TAGS } from './campaign-constants'

interface TagItem {
  id: string
  name: string
  color?: string
}

interface PipelineStageItem {
  id: string
  name: string
}

interface PipelineItem {
  id: string
  name: string
  stages?: PipelineStageItem[]
}

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  campaign: CpEmailCampaign | null
  initialTemplate?: CpEmailTemplate | null
  templates: CpEmailTemplate[]
  onSaved: () => void
}

export function CampaignFormModal({
  open,
  onOpenChange,
  campaign,
  initialTemplate,
  templates,
  onSaved,
}: Props) {
  const [name, setName] = useState('')
  const [templateId, setTemplateId] = useState('')
  const [subject, setSubject] = useState('')
  const [fromName, setFromName] = useState('')
  const [replyTo, setReplyTo] = useState('')
  const [htmlBody, setHtmlBody] = useState('')
  const [textBody, setTextBody] = useState('')
  const [entityType, setEntityType] = useState<'ALL' | 'LEADS' | 'CLIENTS'>('ALL')
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([])
  const [pipelineId, setPipelineId] = useState('')
  const [stageId, setStageId] = useState('')
  const [previewMode, setPreviewMode] = useState(false)
  const [contentAiOpen, setContentAiOpen] = useState(false)
  const [saving, setSaving] = useState(false)

  const [tags, setTags] = useState<TagItem[]>([])
  const [pipelines, setPipelines] = useState<PipelineItem[]>([])

  useEffect(() => {
    if (!open) return
    setPreviewMode(false)

    Promise.all([
      cpApi.get(URLS.tags.all).catch(() => null),
      cpApi.get(URLS.pipelines.all).catch(() => null),
    ]).then(([tagRes, pipeRes]) => {
      if (tagRes) setTags(extractArray<TagItem>(tagRes.data, ['data', 'tags']))
      if (pipeRes) {
        setPipelines(
          extractArray<PipelineItem>(pipeRes.data, ['data', 'pipelines']),
        )
      }
    })

    if (campaign) {
      setName(campaign.name)
      setTemplateId(campaign.templateId || '')
      setSubject(campaign.subject)
      setFromName(campaign.fromName || '')
      setReplyTo(campaign.replyTo || '')
      setHtmlBody(campaign.htmlBody)
      setTextBody(campaign.textBody || '')
      setEntityType(campaign.audienceFilter?.entityType ?? 'ALL')
      setSelectedTagIds(campaign.audienceFilter?.tagIds ?? [])
      setPipelineId(campaign.audienceFilter?.pipelineId ?? '')
      setStageId(campaign.audienceFilter?.stageId ?? '')
    } else if (initialTemplate) {
      setName(`${initialTemplate.name} Campaign`)
      setTemplateId(initialTemplate.id)
      setSubject(initialTemplate.subject)
      setFromName('')
      setReplyTo('')
      setHtmlBody(initialTemplate.htmlBody)
      setTextBody(initialTemplate.textBody || '')
      setEntityType('ALL')
      setSelectedTagIds([])
      setPipelineId('')
      setStageId('')
    } else {
      setName('')
      setTemplateId('')
      setSubject('')
      setFromName('')
      setReplyTo('')
      setHtmlBody(
        '<h2>Hello {{firstName}},</h2>\n<p>Here is an update from {{workspace.name}}.</p>',
      )
      setTextBody('')
      setEntityType('ALL')
      setSelectedTagIds([])
      setPipelineId('')
      setStageId('')
    }
  }, [open, campaign, initialTemplate])

  function handlePickTemplate(id: string) {
    setTemplateId(id)
    const found = templates.find((t) => t.id === id)
    if (found) {
      setSubject(found.subject)
      setHtmlBody(found.htmlBody)
      setTextBody(found.textBody || '')
    }
  }

  function toggleTag(id: string) {
    setSelectedTagIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    )
  }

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
    toast.success('AI copy applied to campaign body')
  }

  const activePipeline = pipelines.find((p) => p.id === pipelineId)
  const availableStages = activePipeline?.stages ?? []

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim() || !subject.trim() || !htmlBody.trim()) {
      toast.error('Campaign name, subject, and HTML body are required')
      return
    }

    const audienceFilter: CpCampaignAudienceFilter = {
      entityType,
    }
    if (selectedTagIds.length > 0) audienceFilter.tagIds = selectedTagIds
    if (pipelineId) audienceFilter.pipelineId = pipelineId
    if (stageId) audienceFilter.stageId = stageId

    const payload = {
      name: name.trim(),
      templateId: templateId || undefined,
      subject: subject.trim(),
      htmlBody,
      textBody: textBody.trim() || undefined,
      fromName: fromName.trim() || undefined,
      replyTo: replyTo.trim() || undefined,
      audienceFilter,
    }

    setSaving(true)
    try {
      if (campaign) {
        const url = URLS.campaigns.one.replace('{campaignId}', campaign.id)
        await cpApi.patch(url, payload)
        toast.success('Campaign updated')
      } else {
        await cpApi.post(URLS.campaigns.create, payload)
        toast.success('Campaign draft created')
      }
      onOpenChange(false)
      onSaved()
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to save campaign',
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={campaign ? 'Edit Email Campaign' : 'Create Email Campaign'}
      description="Configure campaign content, sender metadata, and target audience segment."
      className="lg:max-w-3xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
              Campaign Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Holiday VIP Promo"
              className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-sm text-[var(--cp-text-1,#FFF)] focus:outline-none focus:border-[var(--cp-primary,#10B981)]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
              Load from Template (optional)
            </label>
            <select
              value={templateId}
              onChange={(e) => handlePickTemplate(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-sm text-[var(--cp-text-1,#FFF)] focus:outline-none focus:border-[var(--cp-primary,#10B981)]"
            >
              <option value="">-- Custom / Blank --</option>
              {templates.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-3">
            <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
              Subject Line *
            </label>
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Exclusive offer for {{firstName}}"
              className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-sm text-[var(--cp-text-1,#FFF)] focus:outline-none focus:border-[var(--cp-primary,#10B981)]"
            />
          </div>

          <div className="sm:col-span-1">
            <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
              From Name (optional)
            </label>
            <input
              type="text"
              value={fromName}
              onChange={(e) => setFromName(e.target.value)}
              placeholder="Studio One"
              className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-sm text-[var(--cp-text-1,#FFF)] focus:outline-none focus:border-[var(--cp-primary,#10B981)]"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
              Reply-To Email (optional)
            </label>
            <input
              type="email"
              value={replyTo}
              onChange={(e) => setReplyTo(e.target.value)}
              placeholder="hello@yourcompany.com"
              className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-sm text-[var(--cp-text-1,#FFF)] focus:outline-none focus:border-[var(--cp-primary,#10B981)]"
            />
          </div>
        </div>

        {/* HTML Body */}
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-medium text-[var(--cp-text-2,#AAA)]">
              HTML Content *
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
                <Eye size={12} /> Live Preview
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] text-[var(--cp-text-3,#777)]">
              Merge variables:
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
                title="Campaign Email Preview"
                sandbox=""
                srcDoc={htmlBody}
                className="w-full h-full border-0"
              />
            </div>
          ) : (
            <textarea
              required
              rows={7}
              value={htmlBody}
              onChange={(e) => setHtmlBody(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs font-mono text-[var(--cp-text-1,#FFF)] focus:outline-none focus:border-[var(--cp-primary,#10B981)]"
            />
          )}
        </div>

        <div>
          <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
            Plain-Text Body (optional)
          </label>
          <textarea
            rows={2}
            value={textBody}
            onChange={(e) => setTextBody(e.target.value)}
            placeholder="Plain text fallback..."
            className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-[var(--cp-text-1,#FFF)] focus:outline-none focus:border-[var(--cp-primary,#10B981)] resize-none"
          />
        </div>

        {/* Audience Segment Filter */}
        <div className="p-3.5 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-[var(--cp-text-1,#FFF)]">
            <Filter size={13} className="text-[#10B981]" />
            Audience Filter
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-[var(--cp-text-2,#AAA)] mb-1">
                Recipient Group
              </label>
              <select
                value={entityType}
                onChange={(e) =>
                  setEntityType(e.target.value as 'ALL' | 'LEADS' | 'CLIENTS')
                }
                className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] text-xs text-[var(--cp-text-1,#FFF)] focus:outline-none focus:border-[var(--cp-primary,#10B981)]"
              >
                <option value="ALL">All Leads & Clients</option>
                <option value="LEADS">Leads Only</option>
                <option value="CLIENTS">Clients Only</option>
              </select>
            </div>

            {pipelines.length > 0 && (
              <>
                <div>
                  <label className="block text-[11px] font-medium text-[var(--cp-text-2,#AAA)] mb-1">
                    Pipeline (optional)
                  </label>
                  <select
                    value={pipelineId}
                    onChange={(e) => {
                      setPipelineId(e.target.value)
                      setStageId('')
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] text-xs text-[var(--cp-text-1,#FFF)] focus:outline-none focus:border-[var(--cp-primary,#10B981)]"
                  >
                    <option value="">Any pipeline</option>
                    {pipelines.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[var(--cp-text-2,#AAA)] mb-1">
                    Pipeline Stage
                  </label>
                  <select
                    value={stageId}
                    disabled={!pipelineId || availableStages.length === 0}
                    onChange={(e) => setStageId(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] text-xs text-[var(--cp-text-1,#FFF)] focus:outline-none focus:border-[var(--cp-primary,#10B981)] disabled:opacity-40"
                  >
                    <option value="">Any stage</option>
                    {availableStages.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              </>
            )}
          </div>

          {tags.length > 0 && (
            <div>
              <label className="block text-[11px] font-medium text-[var(--cp-text-2,#AAA)] mb-1.5">
                Filter by Tags (optional)
              </label>
              <div className="flex flex-wrap gap-1.5">
                {tags.map((tag) => {
                  const active = selectedTagIds.includes(tag.id)
                  return (
                    <button
                      key={tag.id}
                      type="button"
                      onClick={() => toggleTag(tag.id)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors ${
                        active
                          ? 'bg-[var(--cp-primary,#10B981)]/20 border-[var(--cp-primary,#10B981)] text-[#10B981]'
                          : 'bg-[var(--cp-surface,#141414)] border-[var(--cp-border,#222)] text-[var(--cp-text-3,#888)] hover:text-white'
                      }`}
                    >
                      {tag.name}
                    </button>
                  )
                })}
              </div>
            </div>
          )}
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
              : campaign
                ? 'Update Campaign'
                : 'Save Draft'}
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
