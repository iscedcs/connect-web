'use client'

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import { Dialog } from '@/components/cp/shared/Dialog'
import type { CpFunnel, CpFunnelStatus } from '@/lib/types/cp'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  funnel: CpFunnel | null
  onSaved: () => void
}

export function FunnelFormModal({
  open,
  onOpenChange,
  funnel,
  onSaved,
}: Props) {
  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [description, setDescription] = useState('')
  const [status, setStatus] = useState<CpFunnelStatus>('DRAFT')
  const [seoTitle, setSeoTitle] = useState('')
  const [seoDescription, setSeoDescription] = useState('')
  const [primaryColor, setPrimaryColor] = useState('#10B981')
  const [backgroundColor, setBackgroundColor] = useState('#0D0D0D')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    if (funnel) {
      setName(funnel.name)
      setSlug(funnel.slug)
      setDescription(funnel.description || '')
      setStatus(funnel.status)
      setSeoTitle(funnel.seoTitle || '')
      setSeoDescription(funnel.seoDescription || '')
      setPrimaryColor(String(funnel.themeConfig?.primaryColor || '#10B981'))
      setBackgroundColor(
        String(funnel.themeConfig?.backgroundColor || '#0D0D0D'),
      )
    } else {
      setName('')
      setSlug('')
      setDescription('')
      setStatus('DRAFT')
      setSeoTitle('')
      setSeoDescription('')
      setPrimaryColor('#10B981')
      setBackgroundColor('#0D0D0D')
    }
  }, [open, funnel])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) {
      toast.error('Funnel name is required')
      return
    }

    const payload = {
      name: name.trim(),
      slug: slug.trim() || undefined,
      description: description.trim() || undefined,
      status,
      seoTitle: seoTitle.trim() || undefined,
      seoDescription: seoDescription.trim() || undefined,
      themeConfig: {
        primaryColor,
        backgroundColor,
      },
    }

    setSaving(true)
    try {
      if (funnel) {
        const url = URLS.funnels.one.replace('{funnelId}', funnel.id)
        await cpApi.patch(url, payload)
        toast.success('Funnel updated')
      } else {
        await cpApi.post(URLS.funnels.create, payload)
        toast.success('Funnel created')
      }
      onOpenChange(false)
      onSaved()
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to save funnel',
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={funnel ? `Edit "${funnel.name}"` : 'Create Funnel / Landing Site'}
      description="Configure funnel slug, publish status, SEO metadata, and theme colors."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
              Funnel Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Studio Launch Funnel"
              className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-sm text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
              URL Slug (optional)
            </label>
            <input
              type="text"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="studio-launch"
              className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-sm font-mono text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
              Publish Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as CpFunnelStatus)}
              className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-white"
            >
              <option value="DRAFT">DRAFT</option>
              <option value="PUBLISHED">PUBLISHED</option>
              <option value="ARCHIVED">ARCHIVED</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
              Primary Color
            </label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value)}
                className="w-9 h-9 rounded bg-transparent border border-[var(--cp-border,#222)] cursor-pointer"
              />
              <input
                type="text"
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value)}
                className="flex-1 px-2.5 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs font-mono text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
              Background Color
            </label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={backgroundColor}
                onChange={(e) => setBackgroundColor(e.target.value)}
                className="w-9 h-9 rounded bg-transparent border border-[var(--cp-border,#222)] cursor-pointer"
              />
              <input
                type="text"
                value={backgroundColor}
                onChange={(e) => setBackgroundColor(e.target.value)}
                className="flex-1 px-2.5 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs font-mono text-white"
              />
            </div>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
            Description
          </label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-white resize-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[var(--cp-border,#222)]">
          <div>
            <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
              SEO Title (optional)
            </label>
            <input
              type="text"
              value={seoTitle}
              onChange={(e) => setSeoTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
              SEO Description (optional)
            </label>
            <input
              type="text"
              value={seoDescription}
              onChange={(e) => setSeoDescription(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-white"
            />
          </div>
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
            disabled={saving}
            className="px-4 py-2 rounded-lg bg-[var(--cp-primary,#10B981)] text-white text-xs font-semibold disabled:opacity-50"
          >
            {saving ? 'Saving...' : funnel ? 'Update Funnel' : 'Create Funnel'}
          </button>
        </div>
      </form>
    </Dialog>
  )
}
