'use client'

import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import {
  CheckCircle2,
  Copy,
  Globe,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import { CpEmptyState } from '@/components/cp/shared/CpEmptyState'
import { CpStatusBadge } from '@/components/cp/shared/CpStatusBadge'
import type { CpFunnel, CpWorkspaceDomain } from '@/lib/types/cp'
import { extractArray } from './funnel-constants'

interface Props {
  workspaceId?: string
  funnels: CpFunnel[]
  canManage: boolean
}

export function CustomDomainsPanel({ workspaceId, funnels, canManage }: Props) {
  const [domains, setDomains] = useState<CpWorkspaceDomain[]>([])
  const [loading, setLoading] = useState(true)

  const [hostname, setHostname] = useState('')
  const [funnelId, setFunnelId] = useState('')
  const [adding, setAdding] = useState(false)
  const [verifyingId, setVerifyingId] = useState<string | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  const loadDomains = useCallback(async () => {
    if (!workspaceId) return
    setLoading(true)
    try {
      const res = await cpApi.get<CpWorkspaceDomain[]>(URLS.funnels.domains)
      setDomains(extractArray<CpWorkspaceDomain>(res.data))
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to load custom domains',
      )
    } finally {
      setLoading(false)
    }
  }, [workspaceId])

  useEffect(() => {
    loadDomains()
  }, [loadDomains])

  async function handleAddDomain(e: React.FormEvent) {
    e.preventDefault()
    if (!hostname.trim()) {
      toast.error('Enter a hostname (e.g. book.yourdomain.com)')
      return
    }
    setAdding(true)
    try {
      await cpApi.post(URLS.funnels.domains, {
        hostname: hostname.trim(),
        funnelId: funnelId || undefined,
      })
      toast.success('Domain registered — add DNS records below then verify')
      setHostname('')
      setFunnelId('')
      loadDomains()
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to add custom domain',
      )
    } finally {
      setAdding(false)
    }
  }

  async function handleVerify(domainId: string) {
    setVerifyingId(domainId)
    try {
      const url = URLS.funnels.domain_verify.replace('{domainId}', domainId)
      const res = await cpApi.post<CpWorkspaceDomain>(url)
      if (res.data.status === 'VERIFIED') {
        toast.success(`Domain verified via ${res.data.matchedVia || 'DNS'}!`)
      } else {
        toast.error(
          res.data.lastError ||
            'DNS records not propagated yet. Check CNAME / TXT setup.',
        )
      }
      loadDomains()
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to verify domain DNS',
      )
    } finally {
      setVerifyingId(null)
    }
  }

  async function handleDelete(domainId: string) {
    try {
      const url = URLS.funnels.domain_one.replace('{domainId}', domainId)
      await cpApi.delete(url)
      toast.success('Custom domain removed')
      setConfirmDeleteId(null)
      loadDomains()
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to remove domain',
      )
    }
  }

  function copyVal(val: string, label: string) {
    navigator.clipboard
      .writeText(val)
      .then(() => toast.success(`${label} copied`))
      .catch(() => toast.error('Copy failed'))
  }

  return (
    <div className="space-y-5">
      {canManage && (
        <form
          onSubmit={handleAddDomain}
          className="p-4 rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] flex flex-col sm:flex-row items-stretch sm:items-end gap-3"
        >
          <div className="flex-1">
            <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
              Custom Hostname *
            </label>
            <input
              type="text"
              required
              value={hostname}
              onChange={(e) => setHostname(e.target.value)}
              placeholder="offer.yourdomain.com"
              className="w-full px-3 py-2 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-white"
            />
          </div>

          <div className="sm:w-56">
            <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
              Bound Funnel (optional)
            </label>
            <select
              value={funnelId}
              onChange={(e) => setFunnelId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-white"
            >
              <option value="">-- First published funnel --</option>
              {funnels.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={adding}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--cp-primary,#10B981)] text-white text-xs font-semibold disabled:opacity-50 shrink-0"
          >
            <Plus size={14} /> {adding ? 'Adding...' : 'Add Domain'}
          </button>
        </form>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="h-32 rounded-2xl bg-[var(--cp-surface,#141414)] animate-pulse"
            />
          ))}
        </div>
      ) : domains.length === 0 ? (
        <CpEmptyState
          icon={<Globe size={26} />}
          title="No custom domains connected"
          description="Attach a custom subdomain or root domain to serve published funnels over branded URLs."
        />
      ) : (
        <div className="space-y-3">
          {domains.map((dom) => (
            <div
              key={dom.id}
              className="p-4 rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Globe size={15} className="text-[#10B981]" />
                  <h4 className="text-sm font-bold text-white">
                    {dom.hostname}
                  </h4>
                  <CpStatusBadge status={dom.status} />
                  {dom.matchedVia && (
                    <span className="inline-flex items-center gap-1 text-[10px] text-emerald-400">
                      <CheckCircle2 size={11} /> Verified via {dom.matchedVia}
                    </span>
                  )}
                </div>

                {canManage && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={verifyingId === dom.id}
                      onClick={() => handleVerify(dom.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[var(--cp-primary,#10B981)]/15 hover:bg-[var(--cp-primary,#10B981)]/25 border border-[var(--cp-primary,#10B981)]/30 text-[#10B981] text-xs font-semibold disabled:opacity-50"
                    >
                      <RefreshCw
                        size={12}
                        className={verifyingId === dom.id ? 'animate-spin' : ''}
                      />
                      {verifyingId === dom.id ? 'Checking DNS...' : 'Verify DNS'}
                    </button>

                    {confirmDeleteId === dom.id ? (
                      <button
                        type="button"
                        onClick={() => handleDelete(dom.id)}
                        className="px-2.5 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold"
                      >
                        Confirm
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(dom.id)}
                        className="p-1.5 rounded-lg text-red-400 hover:bg-red-500/10"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* DNS Verification Instructions */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-[11px]">
                <div className="p-2.5 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-[10px] text-[var(--cp-text-3,#777)] uppercase block">
                      Option A — CNAME ({dom.hostname})
                    </span>
                    <span className="font-mono text-white truncate block">
                      {dom.cnameTarget}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyVal(dom.cnameTarget, 'CNAME target')}
                    className="p-1.5 rounded bg-black/30 hover:bg-neutral-800 text-[#10B981] shrink-0"
                  >
                    <Copy size={12} />
                  </button>
                </div>

                <div className="p-2.5 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-[10px] text-[var(--cp-text-3,#777)] uppercase block">
                      Option B — TXT (_lyncon-verify.{dom.hostname})
                    </span>
                    <span className="font-mono text-white truncate block">
                      {dom.verificationToken}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyVal(dom.verificationToken, 'TXT token')}
                    className="p-1.5 rounded bg-black/30 hover:bg-neutral-800 text-[#10B981] shrink-0"
                  >
                    <Copy size={12} />
                  </button>
                </div>
              </div>

              {dom.lastError && dom.status === 'FAILED' && (
                <p className="text-[11px] text-red-400">{dom.lastError}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
