'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { toast } from 'sonner'
import { Building2, CheckCircle2, ExternalLink } from 'lucide-react'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import { Dialog } from '@/components/cp/shared/Dialog'
import { extractArray } from '@/components/cp/funnels/funnel-constants'
import type {
  CpAgencyPlan,
  CpProvisionSubAccountResult,
  CpWorkspaceSnapshot,
} from '@/lib/types/cp'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  plans: CpAgencyPlan[]
}

export function ProvisionSubAccountModal({
  open,
  onOpenChange,
  plans,
}: Props) {
  const [workspaceName, setWorkspaceName] = useState('')
  const [slug, setSlug] = useState('')
  const [agencyPlanId, setAgencyPlanId] = useState('')
  const [snapshotId, setSnapshotId] = useState('')
  const [snapshots, setSnapshots] = useState<CpWorkspaceSnapshot[]>([])
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState<CpProvisionSubAccountResult | null>(null)

  useEffect(() => {
    if (!open) return
    setResult(null)
    setWorkspaceName('')
    setSlug('')
    setAgencyPlanId('')
    setSnapshotId('')
    cpApi
      .get(URLS.snapshots.list)
      .then((res) =>
        setSnapshots(extractArray<CpWorkspaceSnapshot>(res.data, ['data'])),
      )
      .catch(() => setSnapshots([]))
  }, [open])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!workspaceName.trim()) {
      toast.error('Client workspace name is required')
      return
    }
    setSubmitting(true)
    try {
      const res = await cpApi.post<CpProvisionSubAccountResult>(
        URLS.white_label.sub_accounts,
        {
          workspaceName: workspaceName.trim(),
          slug: slug.trim() || undefined,
          agencyPlanId: agencyPlanId || undefined,
          snapshotId: snapshotId || undefined,
        },
      )
      setResult(res.data)
      toast.success(`Sub-account "${res.data.workspace.name}" provisioned!`)
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to provision sub-account',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Provision Client Sub-Account"
      description="Spin up a dedicated client workspace and optionally apply a pre-built agency snapshot."
    >
      {result ? (
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 space-y-2">
            <div className="flex items-center gap-2 text-emerald-300 text-xs font-bold">
              <CheckCircle2 size={16} />
              Workspace &ldquo;{result.workspace.name}&rdquo; Created
            </div>
            <p className="text-xs text-neutral-300">
              Slug: <span className="font-mono text-white">{result.workspace.slug}</span>
            </p>
            {result.imported && (
              <div className="grid grid-cols-3 gap-2 pt-2">
                {Object.entries(result.imported).map(([k, v]) => (
                  <div
                    key={k}
                    className="p-2 rounded bg-black/30 border border-emerald-500/20 text-[11px]"
                  >
                    <span className="text-neutral-400 block uppercase text-[9px]">
                      {k}
                    </span>
                    <span className="font-bold text-white">{v}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2">
            <Link
              href={`/cp/${result.workspace.slug}/dashboard`}
              onClick={() => onOpenChange(false)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--cp-primary,#10B981)] text-white text-xs font-semibold"
            >
              Open Workspace <ExternalLink size={12} />
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
              Client Workspace Name *
            </label>
            <input
              type="text"
              required
              value={workspaceName}
              onChange={(e) => setWorkspaceName(e.target.value)}
              placeholder="Acme Bakery Workspace"
              className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-sm text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
              Custom Slug (optional)
            </label>
            <input
              type="text"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="acme-bakery"
              className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-sm font-mono text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
              Agency Plan (optional)
            </label>
            <select
              value={agencyPlanId}
              onChange={(e) => setAgencyPlanId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-white"
            >
              <option value="">-- None --</option>
              {plans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
              Onboarding Snapshot Override (optional)
            </label>
            <select
              value={snapshotId}
              onChange={(e) => setSnapshotId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-white"
            >
              <option value="">-- Use plan default / none --</option>
              {snapshots.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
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
              disabled={submitting}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--cp-primary,#10B981)] text-white text-xs font-semibold disabled:opacity-50"
            >
              <Building2 size={13} />
              {submitting ? 'Provisioning...' : 'Create Sub-Account'}
            </button>
          </div>
        </form>
      )}
    </Dialog>
  )
}
