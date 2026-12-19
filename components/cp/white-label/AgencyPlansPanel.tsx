'use client'

import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Edit3, Layers, Package, Plus, Trash2 } from 'lucide-react'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import { Dialog } from '@/components/cp/shared/Dialog'
import { CpEmptyState } from '@/components/cp/shared/CpEmptyState'
import { CpStatusBadge } from '@/components/cp/shared/CpStatusBadge'
import { extractArray } from '@/components/cp/funnels/funnel-constants'
import type { CpAgencyPlan, CpWorkspaceSnapshot } from '@/lib/types/cp'

interface Props {
  workspaceId?: string
  isCreator: boolean
  onPlansLoaded?: (plans: CpAgencyPlan[]) => void
}

export function AgencyPlansPanel({
  workspaceId,
  isCreator,
  onPlansLoaded,
}: Props) {
  const [plans, setPlans] = useState<CpAgencyPlan[]>([])
  const [snapshots, setSnapshots] = useState<CpWorkspaceSnapshot[]>([])
  const [loading, setLoading] = useState(true)

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<CpAgencyPlan | null>(null)
  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [description, setDescription] = useState('')
  const [priceMonthly, setPriceMonthly] = useState('500000')
  const [currency, setCurrency] = useState('NGN')
  const [storeProductId, setStoreProductId] = useState('')
  const [snapshotId, setSnapshotId] = useState('')
  const [isActive, setIsActive] = useState(true)
  const [saving, setSaving] = useState(false)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  const loadData = useCallback(async () => {
    if (!workspaceId) return
    setLoading(true)
    try {
      const [plansRes, snapRes] = await Promise.all([
        cpApi.get<CpAgencyPlan[]>(URLS.white_label.plans),
        cpApi.get(URLS.snapshots.list).catch(() => null),
      ])
      const loadedPlans = extractArray<CpAgencyPlan>(plansRes.data)
      setPlans(loadedPlans)
      onPlansLoaded?.(loadedPlans)
      if (snapRes) {
        setSnapshots(
          extractArray<CpWorkspaceSnapshot>(snapRes.data, ['data']),
        )
      }
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to load agency plans',
      )
    } finally {
      setLoading(false)
    }
  }, [workspaceId, onPlansLoaded])

  useEffect(() => {
    loadData()
  }, [loadData])

  function openCreate() {
    setEditing(null)
    setName('')
    setSlug('')
    setDescription('')
    setPriceMonthly('500000')
    setCurrency('NGN')
    setStoreProductId('')
    setSnapshotId('')
    setIsActive(true)
    setModalOpen(true)
  }

  function openEdit(plan: CpAgencyPlan) {
    setEditing(plan)
    setName(plan.name)
    setSlug(plan.slug)
    setDescription(plan.description || '')
    setPriceMonthly(String(plan.priceMonthly ?? 0))
    setCurrency(plan.currency || 'NGN')
    setStoreProductId(plan.storeProductId || '')
    setSnapshotId(plan.snapshotId || '')
    setIsActive(plan.isActive)
    setModalOpen(true)
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!isCreator || !name.trim()) return

    const payload = {
      name: name.trim(),
      slug: slug.trim() || undefined,
      description: description.trim() || undefined,
      priceMonthly: Math.max(0, Math.round(Number(priceMonthly) || 0)),
      currency: currency.trim() || 'NGN',
      storeProductId: storeProductId.trim() || undefined,
      snapshotId: snapshotId || undefined,
      isActive,
    }

    setSaving(true)
    try {
      if (editing) {
        const url = URLS.white_label.plan_one.replace('{planId}', editing.id)
        await cpApi.patch(url, payload)
        toast.success('Agency plan updated')
      } else {
        await cpApi.post(URLS.white_label.plans, payload)
        toast.success('Agency plan created')
      }
      setModalOpen(false)
      loadData()
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to save agency plan',
      )
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(planId: string) {
    try {
      const url = URLS.white_label.plan_one.replace('{planId}', planId)
      await cpApi.delete(url)
      toast.success('Agency plan deleted')
      setConfirmDeleteId(null)
      loadData()
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to delete agency plan',
      )
    }
  }

  function formatMinorPrice(amount: number, curr: string) {
    return `${curr} ${(amount / 100).toLocaleString()}`
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-xs text-[var(--cp-text-3,#888)]">
          Define white-label SaaS reseller tiers with optional onboarding
          snapshots for provisioned client sub-accounts.
        </p>
        {isCreator && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--cp-primary,#10B981)] text-white text-xs font-semibold shrink-0"
          >
            <Plus size={14} /> New Reseller Plan
          </button>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-36 rounded-2xl bg-[var(--cp-surface,#141414)] animate-pulse"
            />
          ))}
        </div>
      ) : plans.length === 0 ? (
        <CpEmptyState
          icon={<Package size={26} />}
          title="No agency reseller plans yet"
          description="Create SaaS reseller plans linked to your workspace snapshots so new client sub-accounts are pre-configured automatically."
          action={
            isCreator && (
              <button
                type="button"
                onClick={openCreate}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--cp-primary,#10B981)] text-white text-xs font-semibold"
              >
                <Plus size={14} /> Create First Plan
              </button>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {plans.map((plan) => {
            const linkedSnap = snapshots.find((s) => s.id === plan.snapshotId)
            return (
              <div
                key={plan.id}
                className="p-4 rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="text-sm font-bold text-white truncate">
                      {plan.name}
                    </h4>
                    <CpStatusBadge
                      status={plan.isActive ? 'ACTIVE' : 'INACTIVE'}
                    />
                  </div>
                  <p className="text-xl font-extrabold text-[#10B981]">
                    {formatMinorPrice(plan.priceMonthly, plan.currency)}
                    <span className="text-[11px] font-normal text-[var(--cp-text-3,#888)]">
                      {' '}
                      /mo
                    </span>
                  </p>
                  {plan.description && (
                    <p className="text-xs text-[var(--cp-text-2,#999)] line-clamp-2">
                      {plan.description}
                    </p>
                  )}
                  {linkedSnap && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--cp-surface-2,#1A1A1A)] text-[10px] text-neutral-300 border border-[var(--cp-border,#222)]">
                      <Layers size={10} className="text-[#10B981]" />
                      Snapshot: {linkedSnap.name}
                    </span>
                  )}
                </div>

                {isCreator && (
                  <div className="flex items-center justify-end gap-1 pt-2 border-t border-[var(--cp-border,#222)]">
                    <button
                      type="button"
                      onClick={() => openEdit(plan)}
                      className="p-1.5 rounded-lg text-[var(--cp-text-2,#999)] hover:text-white hover:bg-[var(--cp-surface-2,#1A1A1A)]"
                    >
                      <Edit3 size={13} />
                    </button>
                    {confirmDeleteId === plan.id ? (
                      <button
                        type="button"
                        onClick={() => handleDelete(plan.id)}
                        className="px-2 py-1 rounded bg-red-600 text-white text-[10px] font-semibold"
                      >
                        Confirm
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(plan.id)}
                        className="p-1.5 rounded-lg text-red-400/80 hover:text-red-400 hover:bg-red-500/10"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      <Dialog
        open={modalOpen}
        onOpenChange={setModalOpen}
        title={editing ? `Edit ${editing.name}` : 'Create Agency Reseller Plan'}
        description="Configure pricing, currency, and onboarding snapshot for resold sub-accounts."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
                Plan Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Agency Pro Sub-Account"
                className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
                Slug (optional)
              </label>
              <input
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="agency-pro"
                className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-sm font-mono text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
                Monthly Price (minor units, e.g. kobo/cents)
              </label>
              <input
                type="number"
                min="0"
                value={priceMonthly}
                onChange={(e) => setPriceMonthly(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
                Currency
              </label>
              <input
                type="text"
                maxLength={10}
                value={currency}
                onChange={(e) => setCurrency(e.target.value.toUpperCase())}
                placeholder="NGN"
                className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-sm text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
                Onboarding Snapshot (optional)
              </label>
              <select
                value={snapshotId}
                onChange={(e) => setSnapshotId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-white"
              >
                <option value="">-- No snapshot --</option>
                {snapshots.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
                Store Product ID (optional)
              </label>
              <input
                type="text"
                value={storeProductId}
                onChange={(e) => setStoreProductId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-white"
              />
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

          <label className="flex items-center gap-2 text-xs text-white cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="rounded text-[#10B981]"
            />
            Active reseller plan
          </label>

          <div className="flex justify-end gap-2 pt-2 border-t border-[var(--cp-border,#222)]">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-lg text-xs font-medium text-[var(--cp-text-2,#AAA)] hover:bg-[var(--cp-surface-2,#1A1A1A)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-lg bg-[var(--cp-primary,#10B981)] text-white text-xs font-semibold disabled:opacity-50"
            >
              {saving ? 'Saving...' : editing ? 'Update Plan' : 'Create Plan'}
            </button>
          </div>
        </form>
      </Dialog>
    </div>
  )
}
