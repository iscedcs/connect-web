'use client'

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { ShieldCheck } from 'lucide-react'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import { Dialog } from '@/components/cp/shared/Dialog'
import type { CpReputationProvider, CpReputationSource } from '@/lib/types/cp'
import { REPUTATION_PROVIDERS } from './reputation-constants'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  source: CpReputationSource | null
  onSaved: () => void
}

export function ReputationSourceModal({
  open,
  onOpenChange,
  source,
  onSaved,
}: Props) {
  const [provider, setProvider] = useState<CpReputationProvider>('GOOGLE')
  const [displayName, setDisplayName] = useState('')
  const [reviewUrl, setReviewUrl] = useState('')
  const [externalLocationId, setExternalLocationId] = useState('')
  const [accessToken, setAccessToken] = useState('')
  const [refreshToken, setRefreshToken] = useState('')
  const [clearOAuthTokens, setClearOAuthTokens] = useState(false)
  const [isActive, setIsActive] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    setClearOAuthTokens(false)
    setAccessToken('')
    setRefreshToken('')
    if (source) {
      setProvider(source.provider)
      setDisplayName(source.displayName)
      setReviewUrl(source.reviewUrl)
      setExternalLocationId(source.externalLocationId || '')
      setIsActive(source.isActive)
    } else {
      setProvider('GOOGLE')
      setDisplayName('')
      setReviewUrl('')
      setExternalLocationId('')
      setIsActive(true)
    }
  }, [open, source])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!displayName.trim() || !reviewUrl.trim()) {
      toast.error('Display name and public review URL are required')
      return
    }

    const payload: Record<string, unknown> = {
      provider,
      displayName: displayName.trim(),
      reviewUrl: reviewUrl.trim(),
      externalLocationId: externalLocationId.trim() || undefined,
      isActive,
    }
    if (source && clearOAuthTokens) {
      payload.clearOAuthTokens = true
    } else {
      if (accessToken.trim()) payload.accessToken = accessToken.trim()
      if (refreshToken.trim()) payload.refreshToken = refreshToken.trim()
    }

    setSaving(true)
    try {
      if (source) {
        const url = URLS.reputation.source_one.replace('{sourceId}', source.id)
        await cpApi.patch(url, payload)
        toast.success('Review source updated')
      } else {
        await cpApi.post(URLS.reputation.sources, payload)
        toast.success('Review source connected')
      }
      onOpenChange(false)
      onSaved()
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to save review source',
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={source ? `Edit ${source.displayName}` : 'Connect Review Source'}
      description="Configure Google, Facebook, or custom review links & optional OAuth credentials."
      className="lg:max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1.5">
            Provider
          </label>
          <div className="grid grid-cols-3 gap-2">
            {REPUTATION_PROVIDERS.map((p) => (
              <button
                key={p.value}
                type="button"
                onClick={() => setProvider(p.value)}
                className={`p-2.5 rounded-xl border text-left transition-colors ${
                  provider === p.value
                    ? 'bg-[var(--cp-primary,#10B981)]/15 border-[var(--cp-primary,#10B981)] text-white'
                    : 'bg-[var(--cp-surface-2,#1A1A1A)] border-[var(--cp-border,#222)] text-[var(--cp-text-2,#999)] hover:text-white'
                }`}
              >
                <p className="text-xs font-bold">{p.value}</p>
                <p className="text-[10px] opacity-75 mt-0.5 line-clamp-2">
                  {p.label}
                </p>
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
              Display Name *
            </label>
            <input
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Google Business Profile"
              className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-sm text-white focus:outline-none focus:border-[var(--cp-primary,#10B981)]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
              Location / Page ID (optional)
            </label>
            <input
              type="text"
              value={externalLocationId}
              onChange={(e) => setExternalLocationId(e.target.value)}
              placeholder="accounts/12345/locations/67890"
              className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-sm text-white focus:outline-none focus:border-[var(--cp-primary,#10B981)]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
            Public Review Link (HTTPS) *
          </label>
          <input
            type="url"
            required
            value={reviewUrl}
            onChange={(e) => setReviewUrl(e.target.value)}
            placeholder="https://g.page/r/your-business/review"
            className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-sm text-white focus:outline-none focus:border-[var(--cp-primary,#10B981)]"
          />
        </div>

        {provider !== 'MANUAL' && (
          <div className="p-3.5 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white">
                OAuth Tokens (Optional — Encrypted at Rest)
              </span>
              {source?.hasOAuthTokens && !clearOAuthTokens && (
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-400">
                    <ShieldCheck size={11} /> OAuth Saved
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setClearOAuthTokens(true)
                      setAccessToken('')
                      setRefreshToken('')
                    }}
                    className="text-[10px] text-red-400 hover:underline"
                  >
                    Clear Tokens
                  </button>
                </div>
              )}
              {clearOAuthTokens && (
                <button
                  type="button"
                  onClick={() => setClearOAuthTokens(false)}
                  className="text-[10px] text-amber-400 hover:underline"
                >
                  Undo Clear
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="password"
                disabled={clearOAuthTokens}
                value={accessToken}
                onChange={(e) => setAccessToken(e.target.value)}
                placeholder={
                  source?.hasOAuthTokens
                    ? '•••••••• (keep saved)'
                    : 'OAuth Access Token'
                }
                className="w-full px-3 py-1.5 rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] text-xs text-white disabled:opacity-40"
              />
              <input
                type="password"
                disabled={clearOAuthTokens}
                value={refreshToken}
                onChange={(e) => setRefreshToken(e.target.value)}
                placeholder="Refresh Token (optional)"
                className="w-full px-3 py-1.5 rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] text-xs text-white disabled:opacity-40"
              />
            </div>
          </div>
        )}

        <label className="flex items-center gap-2 text-xs text-[var(--cp-text-2,#AAA)] cursor-pointer select-none">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="rounded border-[var(--cp-border,#333)] text-[#10B981]"
          />
          Active source for review invitations &amp; syncing
        </label>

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
            {saving ? 'Saving...' : source ? 'Save Changes' : 'Add Source'}
          </button>
        </div>
      </form>
    </Dialog>
  )
}
