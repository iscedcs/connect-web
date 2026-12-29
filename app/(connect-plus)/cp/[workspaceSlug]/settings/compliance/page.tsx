'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { toast } from 'sonner'
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  CircleDashed,
  Loader2,
  ShieldCheck,
} from 'lucide-react'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import { CpPageHeader } from '@/components/cp/shared/CpPageHeader'
import {
  clearBannerDismissal,
  useCompliance,
} from '@/hooks/cp/useCompliance'
import {
  IDENTIFICATION_TYPES,
  normalizeRequirements,
  type ComplianceRequirement,
} from '@/lib/types/cp-compliance'

/**
 * Compliance form — the banner's link target (ENG-424).
 *
 * The fields are generated from the same `incomplete-requirements` response
 * that drives the banner, so the two can never disagree about what is
 * outstanding, and a change to the backend's requirement list needs no
 * frontend change here.
 */
export default function CompliancePage() {
  const params = useParams()
  const router = useRouter()
  const slug = (params?.workspaceSlug || params?.slug) as string

  const { status, loading, unavailable, refresh } = useCompliance(true)
  const [values, setValues] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  // Seed empty values for whatever the API says is missing.
  useEffect(() => {
    if (!status?.missing) return
    setValues((prev) => {
      const next = { ...prev }
      for (const req of status.missing) {
        if (!(req.key in next)) next[req.key] = ''
      }
      return next
    })
  }, [status])

  const missing = status?.missing ?? []
  const allFilled =
    missing.length > 0 &&
    missing.every((req) => (values[req.key] ?? '').trim().length > 0)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!allFilled || saving) return

    const payload: Record<string, string> = {}
    for (const req of missing) {
      const trimmed = (values[req.key] ?? '').trim()
      if (trimmed) payload[req.key] = trimmed
    }

    setSaving(true)
    setError('')
    try {
      const res = await cpApi.post(URLS.compliance.submit, payload)
      const updated = normalizeRequirements(res.data)
      // A fresh submission should also un-hide the banner if it is still
      // outstanding for another reason.
      clearBannerDismissal()
      toast.success('Compliance details saved')
      refresh()
      if (updated.isCompliant || updated.complete || updated.missing.length === 0) {
        setDone(true)
        setTimeout(() => router.push(`/cp/${slug}/dashboard`), 1200)
      }
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Could not save your compliance details. Please try again.'
      setError(msg)
      toast.error(msg)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 p-4 lg:p-8">
      <CpPageHeader
        title="Compliance details"
        subtitle="Required KYC information and feature access verification for your business account"
        backHref={`/cp/${slug}/settings`}
      />

      {loading && (
        <div className="flex items-center gap-2 rounded-xl border border-[#222] bg-[#141414] p-6 text-sm text-neutral-400">
          <Loader2 size={16} className="animate-spin" />
          <span>Checking what&apos;s outstanding…</span>
        </div>
      )}

      {/* ENG-416 has not shipped; say so plainly rather than implying the
          user is compliant. */}
      {!loading && unavailable && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
          <AlertTriangle size={18} className="mt-0.5 shrink-0 text-amber-400" />
          <div>
            <p className="text-sm font-semibold text-amber-300">
              Compliance checks aren&apos;t available yet
            </p>
            <p className="mt-1 text-xs leading-relaxed text-amber-200/70">
              We couldn&apos;t reach the compliance service. Nothing is wrong
              with your account — please check back shortly.
            </p>
          </div>
        </div>
      )}

      {!loading && !unavailable && status && (
        <div className="rounded-2xl border border-[#222222] bg-[#141414] p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400">
              Feature Access
            </h3>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                status.isCompliant || status.complete
                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                  : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
              }`}
            >
              {status.status}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {[
              { label: 'Payouts & Settlements', allowed: status.featureGating.payoutsAllowed },
              { label: 'Verified Business Badge', allowed: status.featureGating.verifiedBadge },
              { label: 'Event Publishing', allowed: status.featureGating.eventPublishingAllowed },
            ].map((gate) => (
              <div
                key={gate.label}
                className="rounded-xl border border-[#222] bg-[#1A1A1A] px-3 py-2.5 flex items-center justify-between gap-2"
              >
                <span className="text-xs text-neutral-200 truncate">{gate.label}</span>
                <span
                  className={`text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${
                    gate.allowed
                      ? 'bg-emerald-500/15 text-emerald-300'
                      : 'bg-amber-500/15 text-amber-300'
                  }`}
                >
                  {gate.allowed ? 'Unlocked' : 'Locked'}
                </span>
              </div>
            ))}
          </div>

          {status.requirements.length > 0 && (
            <div className="pt-2 border-t border-[#222] space-y-2">
              <p className="text-[11px] font-semibold text-neutral-400">
                Verification Checklist
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {status.requirements.map((req) => (
                  <div
                    key={req.key}
                    className="flex items-center gap-2 text-xs text-neutral-300"
                  >
                    {req.isCompleted ? (
                      <CheckCircle2 size={14} className="text-emerald-400 shrink-0" />
                    ) : (
                      <CircleDashed size={14} className="text-amber-400 shrink-0" />
                    )}
                    <span className={req.isCompleted ? 'text-neutral-400' : 'text-white font-medium'}>
                      {req.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {!loading && !unavailable && (status?.isCompliant || status?.complete) && (
        <div className="flex items-start gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4">
          <ShieldCheck size={18} className="mt-0.5 shrink-0 text-emerald-400" />
          <div>
            <p className="text-sm font-semibold text-emerald-300">
              You&apos;re all set
            </p>
            <p className="mt-1 text-xs text-emerald-200/70">
              There are no outstanding compliance requirements on this account.
            </p>
          </div>
        </div>
      )}

      {!loading && !unavailable && !status?.isCompliant && !status?.complete && missing.length > 0 && (
        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-2xl border border-[#222222] bg-[#141414] p-5 sm:p-6"
        >
          {missing.map((req) => (
            <ComplianceField
              key={req.key}
              requirement={req}
              value={values[req.key] ?? ''}
              onChange={(v) =>
                setValues((prev) => ({ ...prev, [req.key]: v }))
              }
              disabled={saving || done}
            />
          ))}

          {error && (
            <p className="rounded-lg border border-red-500/25 bg-red-500/10 px-3 py-2 text-xs text-red-300">
              {error}
            </p>
          )}

          {done && (
            <p className="flex items-center gap-2 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
              <Check size={14} />
              Saved. Taking you back to your dashboard…
            </p>
          )}

          <button
            type="submit"
            disabled={!allFilled || saving || done}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-cp-primary px-4 py-3 text-sm font-bold text-cp-on-primary transition-colors hover:bg-[#0EA271] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {saving && <Loader2 size={15} className="animate-spin" />}
            {saving ? 'Saving…' : 'Submit compliance details'}
          </button>
        </form>
      )}
    </div>
  )
}

function ComplianceField({
  requirement,
  value,
  onChange,
  disabled,
}: {
  requirement: ComplianceRequirement
  value: string
  onChange: (value: string) => void
  disabled?: boolean
}) {
  const inputClass =
    'w-full rounded-xl border border-[#2B2B2B] bg-[#1F1F1F] px-3.5 py-2.5 text-xs text-white outline-none focus:border-neutral-500 disabled:opacity-50'

  return (
    <div>
      <label
        htmlFor={requirement.key}
        className="mb-1 block text-xs font-semibold text-neutral-300"
      >
        {requirement.label}
      </label>

      {requirement.key === 'identificationType' ? (
        <select
          id={requirement.key}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          className={inputClass}
        >
          <option value="">Select an identification type</option>
          {IDENTIFICATION_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      ) : requirement.key === 'dob' ? (
        <input
          id={requirement.key}
          type="date"
          value={value}
          disabled={disabled}
          max={new Date().toISOString().slice(0, 10)}
          onChange={(e) => onChange(e.target.value)}
          className={inputClass}
        />
      ) : (
        <input
          id={requirement.key}
          type="text"
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          placeholder={requirement.description}
          className={inputClass}
        />
      )}

      {requirement.description && requirement.key !== 'address' && (
        <p className="mt-1 text-[11px] text-neutral-500">
          {requirement.description}
        </p>
      )}
    </div>
  )
}
