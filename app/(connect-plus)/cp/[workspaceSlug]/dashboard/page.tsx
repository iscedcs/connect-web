'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  ArrowUpRight,
  CalendarDays,
  Clock,
  Mail,
  MapPin,
  Nfc,
  Phone,
  Receipt,
  UserCheck,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import { isCpManager } from '@/lib/cp-nav'
import { mapAuditLogsToActivities } from '@/lib/cp-utils'
import { useCpWorkspaceStore } from '@/stores/cp-workspace.store'
import { WorkspaceHeroHeader } from '@/components/cp/workspace/WorkspaceHeroHeader'
import type { FullCompanyProfile } from '@/components/cp/settings/types'
import type { AuditLog, CpPaginated, CpRole, CpStaffMetrics } from '@/lib/types/cp'

// Nothing on this page is invented: every number, line and activity comes from
// the API, and anything missing says so.

interface Stat {
  label: string
  icon: LucideIcon
  /** undefined = loading, null = couldn't load */
  value: number | null | undefined
}

type Loadable<T> = { status: 'loading' } | { status: 'error' } | { status: 'ready'; data: T }

interface StatSource {
  label: string
  icon: LucideIcon
  load: Promise<number>
}

function totalOf(url: string) {
  return cpApi
    .get<CpPaginated<unknown>>(url, { params: { limit: 1 } })
    .then((res) => res.data.meta.total)
}

function statSources(role: CpRole, staffProfileId: string | undefined): StatSource[] {
  if (isCpManager(role)) {
    return [
      { label: 'Team members', icon: Users, load: totalOf(URLS.staffs.staff) },
      { label: 'Leads', icon: UserCheck, load: totalOf(URLS.leads.all) },
      { label: 'Appointments', icon: CalendarDays, load: totalOf(URLS.appointment.all) },
      {
        label: 'Card taps',
        icon: Nfc,
        load: cpApi
          .get<{ totalTaps: number }>(URLS.connect_cards.analytics)
          .then((res) => res.data.totalTaps),
      },
    ]
  }

  if (role === 'STAFF') {
    const metrics = staffProfileId
      ? cpApi
          .get<CpStaffMetrics>(
            URLS.organization_analytics.staff.replace('{staffId}', staffProfileId),
          )
          .then((res) => res.data)
      : Promise.reject(new Error('No staff profile'))
    return [
      { label: 'My clients', icon: UserCheck, load: metrics.then((m) => m.clients.assignedCount) },
      { label: 'My appointments', icon: CalendarDays, load: metrics.then((m) => m.appointments.total) },
      { label: 'Invoices I created', icon: Receipt, load: metrics.then((m) => m.invoices.createdCount) },
      { label: 'Days clocked in', icon: Clock, load: metrics.then((m) => m.attendance.totalDays) },
    ]
  }

  return []
}

export default function WorkspaceDashboardPage() {
  const { workspaceId, workspaceSlug, workspaceName, role, staffProfileId } =
    useCpWorkspaceStore()
  const manager = isCpManager(role)

  const [stats, setStats] = useState<Stat[]>([])
  const [profile, setProfile] = useState<Loadable<FullCompanyProfile | null>>({ status: 'loading' })
  const [activity, setActivity] = useState<Loadable<Array<{ title: string; time: string }>>>({
    status: 'loading',
  })

  useEffect(() => {
    if (!workspaceId || !role) return
    let cancelled = false
    const sources = statSources(role, staffProfileId)
    setStats(sources.map(({ label, icon }) => ({ label, icon, value: undefined })))

    // Each number loads on its own, so one failure doesn't blank the others.
    sources.forEach((source, index) => {
      const set = (value: number | null) => {
        if (cancelled) return
        setStats((prev) => prev.map((s, i) => (i === index ? { ...s, value } : s)))
      }
      source.load.then(
        (value) => set(typeof value === 'number' ? value : null),
        () => set(null),
      )
    })

    return () => {
      cancelled = true
    }
  }, [workspaceId, role, staffProfileId])

  useEffect(() => {
    if (!workspaceId) return
    let cancelled = false
    setProfile({ status: 'loading' })
    cpApi
      .get<FullCompanyProfile>(URLS.company_profile.get)
      .then((res) => !cancelled && setProfile({ status: 'ready', data: res.data }))
      .catch((err) => {
        if (cancelled) return
        // A workspace without a profile yet is empty, not broken.
        const missing = err instanceof Error && /not found/i.test(err.message)
        setProfile(missing ? { status: 'ready', data: null } : { status: 'error' })
      })
    return () => {
      cancelled = true
    }
  }, [workspaceId])

  useEffect(() => {
    if (!workspaceId || !role) return
    let cancelled = false
    setActivity({ status: 'loading' })
    // Owners and admins see the workspace's activity; everyone else sees their own.
    const url = isCpManager(role)
      ? URLS.organization_audit_log.all
      : URLS.organization_audit_log.my_logs
    cpApi
      .get<CpPaginated<AuditLog>>(url, { params: { limit: 5 } })
      .then((res) => {
        if (!cancelled) {
          setActivity({ status: 'ready', data: mapAuditLogsToActivities(res.data.data ?? []) })
        }
      })
      .catch(() => !cancelled && setActivity({ status: 'error' }))
    return () => {
      cancelled = true
    }
  }, [workspaceId, role])

  const company = profile.status === 'ready' ? profile.data : null
  const address = [
    company?.address?.street,
    company?.address?.city,
    company?.address?.state,
    company?.address?.country,
  ]
    .filter(Boolean)
    .join(', ')

  return (
    <div className="p-4 lg:p-8 max-w-7xl mx-auto space-y-8">
      <WorkspaceHeroHeader
        activeTab="overview"
        name={company?.name || workspaceName}
        logoImage={company?.logo}
        coverImage={company?.coverImage}
        location={address || undefined}
      />

      {stats.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map(({ label, icon: Icon, value }) => (
            <div
              key={label}
              className="p-5 rounded-2xl bg-[#141414] border border-[#222222] flex flex-col justify-between h-32"
            >
              <Icon size={22} className="text-neutral-300" />
              <div>
                {value === undefined ? (
                  <div className="h-8 w-16 rounded-md bg-[#222222] animate-pulse" />
                ) : (
                  <div className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                    {value === null ? '—' : value.toLocaleString()}
                  </div>
                )}
                <div className="text-xs font-medium text-neutral-400 mt-0.5">
                  {label}
                  {value === null && <span className="text-red-400"> · Couldn&apos;t load</span>}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 p-6 sm:p-8 rounded-2xl bg-[#141414] border border-[#222222] space-y-6">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg font-bold text-white">About</h2>
            {manager && (
              <Link
                href={`/cp/${workspaceSlug}/settings/company`}
                className="text-[11px] font-semibold text-neutral-400 hover:text-white inline-flex items-center gap-1"
              >
                {company?.description && address ? 'Edit details' : 'Add details'}
                <ArrowUpRight size={13} />
              </Link>
            )}
          </div>

          {profile.status === 'loading' ? (
            <div className="space-y-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-5 rounded bg-[#222222] animate-pulse" />
              ))}
            </div>
          ) : profile.status === 'error' ? (
            <p className="text-sm text-red-400">Couldn&apos;t load company details.</p>
          ) : (
            <>
              <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
                {company?.description || (
                  <span className="text-neutral-500">No description added yet.</span>
                )}
              </p>
              <div className="space-y-4 pt-2">
                <Detail icon={MapPin} label="Registered Address" value={address} />
                <Detail icon={Phone} label="Phone Number" value={company?.contactPhone} />
                <Detail icon={Mail} label="Email Address" value={company?.contactEmail} />
              </div>
            </>
          )}
        </div>

        <div className="p-6 sm:p-8 rounded-2xl bg-[#141414] border border-[#222222] space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-white">
              {manager ? 'Recent Activity' : 'My Recent Activity'}
            </h2>
            {/* The full audit log is an organization page, owner only. */}
            {role === 'CREATOR' && (
              <Link
                href="/cp/org/audit-logs"
                className="text-[11px] font-semibold text-neutral-400 hover:text-white inline-flex items-center gap-1"
              >
                <span>View all</span>
                <ArrowUpRight size={13} />
              </Link>
            )}
          </div>

          {activity.status === 'loading' ? (
            <div className="space-y-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-8 rounded bg-[#222222] animate-pulse" />
              ))}
            </div>
          ) : activity.status === 'error' ? (
            <p className="text-sm text-red-400">Couldn&apos;t load recent activity.</p>
          ) : activity.data.length === 0 ? (
            <p className="text-sm text-neutral-500">No activity yet.</p>
          ) : (
            <ul className="space-y-5">
              {activity.data.map((item, index) => (
                <li key={index} className="flex items-start gap-3">
                  <span className="w-1.5 h-1.5 rounded-full bg-white mt-2 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs sm:text-sm font-medium text-neutral-200 truncate">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-neutral-500 mt-0.5">{item.time}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <footer className="pt-8 pb-4 border-t border-[#222222] text-center text-xs text-neutral-400">
        © IISCE Digital Concept
      </footer>
    </div>
  )
}

function Detail({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value?: string }) {
  return (
    <div className="flex items-start gap-3">
      <Icon size={18} className="text-neutral-400 mt-0.5 shrink-0" />
      <div className="min-w-0">
        <p className="text-[10px] uppercase font-bold text-neutral-500 tracking-wider">{label}</p>
        <p
          className={`text-xs sm:text-sm font-medium mt-0.5 truncate ${value ? 'text-neutral-200' : 'text-neutral-500'}`}
        >
          {value || 'Not added yet'}
        </p>
      </div>
    </div>
  )
}
