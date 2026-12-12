'use client'

import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import {
  CheckCircle2,
  Copy,
  MailCheck,
  Palette,
  RefreshCw,
  Save,
  XCircle,
} from 'lucide-react'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import type { CpWhiteLabelConfig } from '@/lib/types/cp'

interface Props {
  workspaceId?: string
  isCreator: boolean
}

export function WhiteLabelConfigPanel({ workspaceId, isCreator }: Props) {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [verifyingMailer, setVerifyingMailer] = useState(false)
  const [config, setConfig] = useState<CpWhiteLabelConfig | null>(null)

  const [isEnabled, setIsEnabled] = useState(false)
  const [resellerEnabled, setResellerEnabled] = useState(false)
  const [brandName, setBrandName] = useState('')
  const [logoUrl, setLogoUrl] = useState('')
  const [faviconUrl, setFaviconUrl] = useState('')
  const [primaryColor, setPrimaryColor] = useState('#10B981')
  const [accentColor, setAccentColor] = useState('#6366F1')
  const [customAppDomain, setCustomAppDomain] = useState('')
  const [supportEmail, setSupportEmail] = useState('')
  const [customMailerDomain, setCustomMailerDomain] = useState('')
  const [dkimSelector, setDkimSelector] = useState('lyncon')

  const applyConfig = useCallback((cfg: CpWhiteLabelConfig) => {
    setConfig(cfg)
    setIsEnabled(Boolean(cfg.isEnabled))
    setResellerEnabled(Boolean(cfg.resellerEnabled))
    setBrandName(cfg.brandName || '')
    setLogoUrl(cfg.logoUrl || '')
    setFaviconUrl(cfg.faviconUrl || '')
    setPrimaryColor(cfg.primaryColor || '#10B981')
    setAccentColor(cfg.accentColor || '#6366F1')
    setCustomAppDomain(cfg.customAppDomain || '')
    setSupportEmail(cfg.supportEmail || '')
    setCustomMailerDomain(cfg.customMailerDomain || '')
    setDkimSelector(cfg.dkimSelector || 'lyncon')
  }, [])

  const loadConfig = useCallback(async () => {
    if (!workspaceId) return
    setLoading(true)
    try {
      const res = await cpApi.get<CpWhiteLabelConfig>(URLS.white_label.config)
      applyConfig(res.data)
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to load white-label config',
      )
    } finally {
      setLoading(false)
    }
  }, [workspaceId, applyConfig])

  useEffect(() => {
    loadConfig()
  }, [loadConfig])

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!isCreator) return
    setSaving(true)
    try {
      const res = await cpApi.put<CpWhiteLabelConfig>(URLS.white_label.config, {
        isEnabled,
        resellerEnabled,
        brandName: brandName.trim() || undefined,
        logoUrl: logoUrl.trim() || undefined,
        faviconUrl: faviconUrl.trim() || undefined,
        primaryColor,
        accentColor,
        customAppDomain: customAppDomain.trim(),
        supportEmail: supportEmail.trim() || undefined,
        customMailerDomain: customMailerDomain.trim(),
        dkimSelector: dkimSelector.trim() || 'lyncon',
      })
      applyConfig(res.data)
      toast.success('White-label configuration saved')
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to save white-label config',
      )
    } finally {
      setSaving(false)
    }
  }

  async function handleVerifyMailer() {
    if (!isCreator) return
    setVerifyingMailer(true)
    try {
      const res = await cpApi.post<CpWhiteLabelConfig>(
        URLS.white_label.verify_mailer,
      )
      applyConfig(res.data)
      if (res.data.spfVerified || res.data.dkimVerified) {
        toast.success('Mailer DNS records verified!')
      } else {
        toast.info('SPF/DKIM records not detected yet. Allow DNS propagation.')
      }
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to verify mailer DNS',
      )
    } finally {
      setVerifyingMailer(false)
    }
  }

  function copyVal(val: string, label: string) {
    navigator.clipboard
      .writeText(val)
      .then(() => toast.success(`${label} copied`))
      .catch(() => toast.error('Copy failed'))
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-64 rounded-2xl bg-[var(--cp-surface,#141414)] animate-pulse" />
        <div className="h-44 rounded-2xl bg-[var(--cp-surface,#141414)] animate-pulse" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {!isCreator && (
        <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200">
          Organization white-label branding and reseller settings can only be
          modified by the Organization Creator.
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="p-5 rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--cp-border,#222)]">
          <div className="flex items-center gap-2">
            <Palette size={16} className="text-[#10B981]" />
            <h3 className="text-sm font-bold text-white">
              Agency Brand Identity &amp; Custom Domain
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-2 text-xs text-white cursor-pointer">
              <input
                type="checkbox"
                disabled={!isCreator}
                checked={isEnabled}
                onChange={(e) => setIsEnabled(e.target.checked)}
                className="rounded text-[#10B981]"
              />
              Enable White-Label Branding
            </label>
            <label className="flex items-center gap-2 text-xs text-white cursor-pointer">
              <input
                type="checkbox"
                disabled={!isCreator}
                checked={resellerEnabled}
                onChange={(e) => setResellerEnabled(e.target.checked)}
                className="rounded text-[#10B981]"
              />
              Enable SaaS Reseller Mode
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
              Agency Brand Name
            </label>
            <input
              type="text"
              disabled={!isCreator}
              value={brandName}
              onChange={(e) => setBrandName(e.target.value)}
              placeholder="Lumen Agency Cloud"
              className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-sm text-white disabled:opacity-60"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
              Support Email
            </label>
            <input
              type="email"
              disabled={!isCreator}
              value={supportEmail}
              onChange={(e) => setSupportEmail(e.target.value)}
              placeholder="support@youragency.com"
              className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-sm text-white disabled:opacity-60"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
              Logo URL
            </label>
            <input
              type="url"
              disabled={!isCreator}
              value={logoUrl}
              onChange={(e) => setLogoUrl(e.target.value)}
              placeholder="https://cdn.youragency.com/logo.png"
              className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-white disabled:opacity-60"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
              Favicon URL
            </label>
            <input
              type="url"
              disabled={!isCreator}
              value={faviconUrl}
              onChange={(e) => setFaviconUrl(e.target.value)}
              placeholder="https://cdn.youragency.com/favicon.ico"
              className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-white disabled:opacity-60"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
              Primary Brand Color
            </label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                disabled={!isCreator}
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value)}
                className="w-9 h-9 rounded bg-transparent border border-[var(--cp-border,#222)]"
              />
              <input
                type="text"
                disabled={!isCreator}
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value)}
                className="flex-1 px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs font-mono text-white disabled:opacity-60"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
              Accent Color
            </label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                disabled={!isCreator}
                value={accentColor}
                onChange={(e) => setAccentColor(e.target.value)}
                className="w-9 h-9 rounded bg-transparent border border-[var(--cp-border,#222)]"
              />
              <input
                type="text"
                disabled={!isCreator}
                value={accentColor}
                onChange={(e) => setAccentColor(e.target.value)}
                className="flex-1 px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs font-mono text-white disabled:opacity-60"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[var(--cp-border,#222)]">
          <div>
            <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
              Custom App Hostname
            </label>
            <input
              type="text"
              disabled={!isCreator}
              value={customAppDomain}
              onChange={(e) => setCustomAppDomain(e.target.value)}
              placeholder="app.youragency.com"
              className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-white disabled:opacity-60"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
              Custom Mailer Domain
            </label>
            <input
              type="text"
              disabled={!isCreator}
              value={customMailerDomain}
              onChange={(e) => setCustomMailerDomain(e.target.value)}
              placeholder="mail.youragency.com"
              className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-white disabled:opacity-60"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
              DKIM Selector
            </label>
            <input
              type="text"
              disabled={!isCreator}
              value={dkimSelector}
              onChange={(e) => setDkimSelector(e.target.value)}
              placeholder="lyncon"
              className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs font-mono text-white disabled:opacity-60"
            />
          </div>
        </div>

        {isCreator && (
          <div className="flex justify-end pt-2 border-t border-[var(--cp-border,#222)]">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--cp-primary,#10B981)] text-white text-xs font-semibold disabled:opacity-50"
            >
              <Save size={14} /> {saving ? 'Saving...' : 'Save Branding'}
            </button>
          </div>
        )}
      </form>

      {/* DNS Instructions & Mailer Verification */}
      {(config?.dnsInstructions?.appCnameRecord ||
        config?.dnsInstructions?.mailerRecords) && (
        <div className="p-5 rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <MailCheck size={16} className="text-[#10B981]" />
              <h4 className="text-sm font-bold text-white">
                White-Label DNS &amp; Mailer Verification
              </h4>
            </div>

            {isCreator && config?.dnsInstructions?.mailerRecords && (
              <button
                type="button"
                disabled={verifyingMailer}
                onClick={handleVerifyMailer}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--cp-primary,#10B981)]/15 hover:bg-[var(--cp-primary,#10B981)]/25 border border-[var(--cp-primary,#10B981)]/30 text-[#10B981] text-xs font-semibold disabled:opacity-50"
              >
                <RefreshCw
                  size={12}
                  className={verifyingMailer ? 'animate-spin' : ''}
                />
                {verifyingMailer ? 'Checking DNS...' : 'Verify Mailer DNS'}
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full ${
                config.spfVerified
                  ? 'bg-emerald-500/15 text-emerald-400'
                  : 'bg-neutral-800 text-neutral-400'
              }`}
            >
              {config.spfVerified ? (
                <CheckCircle2 size={12} />
              ) : (
                <XCircle size={12} />
              )}
              SPF {config.spfVerified ? 'Verified' : 'Unverified'}
            </span>
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full ${
                config.dkimVerified
                  ? 'bg-emerald-500/15 text-emerald-400'
                  : 'bg-neutral-800 text-neutral-400'
              }`}
            >
              {config.dkimVerified ? (
                <CheckCircle2 size={12} />
              ) : (
                <XCircle size={12} />
              )}
              DKIM {config.dkimVerified ? 'Verified' : 'Unverified'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px]">
            {config.dnsInstructions?.appCnameRecord && (
              <div className="p-3 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-[10px] text-[var(--cp-text-3,#777)] uppercase block">
                    App CNAME ({config.dnsInstructions.appCnameRecord.name})
                  </span>
                  <span className="font-mono text-white truncate block">
                    {config.dnsInstructions.appCnameRecord.target}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    copyVal(
                      config.dnsInstructions!.appCnameRecord!.target,
                      'App CNAME',
                    )
                  }
                  className="p-1.5 rounded bg-black/30 text-[#10B981] shrink-0"
                >
                  <Copy size={12} />
                </button>
              </div>
            )}

            {config.dnsInstructions?.mailerRecords?.spf && (
              <div className="p-3 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-[10px] text-[var(--cp-text-3,#777)] uppercase block">
                    SPF TXT ({config.dnsInstructions.mailerRecords.spf.name})
                  </span>
                  <span className="font-mono text-white truncate block">
                    {config.dnsInstructions.mailerRecords.spf.value}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    copyVal(
                      config.dnsInstructions!.mailerRecords!.spf!.value,
                      'SPF Value',
                    )
                  }
                  className="p-1.5 rounded bg-black/30 text-[#10B981] shrink-0"
                >
                  <Copy size={12} />
                </button>
              </div>
            )}

            {config.dnsInstructions?.mailerRecords?.dkim && (
              <div className="md:col-span-2 p-3 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-[10px] text-[var(--cp-text-3,#777)] uppercase block">
                    DKIM Hostname ({config.dnsInstructions.mailerRecords.dkim.type})
                  </span>
                  <span className="font-mono text-white truncate block">
                    {config.dnsInstructions.mailerRecords.dkim.name}
                  </span>
                  <span className="text-[10px] text-[var(--cp-text-3,#888)] block mt-0.5">
                    {config.dnsInstructions.mailerRecords.dkim.note}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    copyVal(
                      config.dnsInstructions!.mailerRecords!.dkim!.name,
                      'DKIM Name',
                    )
                  }
                  className="p-1.5 rounded bg-black/30 text-[#10B981] shrink-0"
                >
                  <Copy size={12} />
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
