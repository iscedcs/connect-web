'use client'

import { useState } from 'react'
import { Clock } from 'lucide-react'
import { URLS } from '@/lib/const'
import { isCpManager } from '@/lib/cp-nav'
import { usePagedList } from '@/hooks/cp/usePagedList'
import { useCpWorkspaceStore } from '@/stores/cp-workspace.store'
import { CpPageHeader } from '@/components/cp/shared/CpPageHeader'
import { CpListState } from '@/components/cp/shared/CpListState'
import { CpEmptyState } from '@/components/cp/shared/CpEmptyState'
import { ClockCard } from '@/components/cp/attendance/ClockCard'
import { OverrideDialog } from '@/components/cp/attendance/OverrideDialog'
import type { CpAttendancePage, CpAttendanceRecord } from '@/lib/types/cp'

export default function AttendancePage() {
  const role = useCpWorkspaceStore((s) => s.role)
  const manager = isCpManager(role)
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [lateOnly, setLateOnly] = useState(false)
  const [correcting, setCorrecting] = useState<CpAttendanceRecord | null>(null)

  // Owners and admins see the team; staff see their own shifts.
  const url = manager ? URLS.attendance.all : role === 'STAFF' ? URLS.attendance.my_history : null
  const list = usePagedList<CpAttendanceRecord, CpAttendancePage>(url, {
    limit: 50, // the API's maximum for attendance
    startDate: manager && startDate ? startDate : undefined,
    endDate: manager && endDate ? endDate : undefined,
    isLate: manager && lateOnly ? true : undefined,
  })

  // The API files each shift under its UTC date.
  const todayKey = new Date().toISOString().slice(0, 10)
  const today = manager ? undefined : list.items.find((r) => r.date.slice(0, 10) === todayKey)
  const summary = list.response?.summary

  const time = (iso: string) =>
    new Date(iso).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
  const day = (iso: string) =>
    new Date(iso).toLocaleDateString(undefined, { dateStyle: 'medium', timeZone: 'UTC' })
  const dateInput =
    'p-2 text-xs rounded-lg bg-[#141414] border border-[#222222] text-white outline-none [color-scheme:dark]'

  return (
    <div className="p-4 lg:p-8 max-w-5xl mx-auto space-y-6">
      <CpPageHeader
        title="Attendance"
        subtitle={manager ? 'Your team’s shifts' : 'Your shifts'}
      />

      {role === 'STAFF' && !list.error && (
        <ClockCard today={today} loading={list.loading} onChanged={list.reload} />
      )}

      {manager && (
        <div className="flex flex-wrap items-center gap-3 text-xs text-neutral-400">
          <label className="flex items-center gap-2">
            From
            <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className={dateInput} />
          </label>
          <label className="flex items-center gap-2">
            To
            <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className={dateInput} />
          </label>
          <label className="flex items-center gap-2 text-white cursor-pointer">
            <input type="checkbox" checked={lateOnly} onChange={(e) => setLateOnly(e.target.checked)} className="accent-white" />
            Late only
          </label>
        </div>
      )}

      {summary && !list.loading && !list.error && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {(
            [
              [manager ? 'Shifts' : 'Days', summary.totalDays],
              ['Hours', summary.totalHours],
              ['Late', summary.lateDays],
              ['Overtime', summary.overtimeDays],
            ] as const
          ).map(([label, value]) => (
            <div key={label} className="p-4 rounded-xl bg-[#141414] border border-[#222222]">
              <div className="text-xl font-extrabold text-white">{value.toLocaleString()}</div>
              <div className="text-[11px] text-neutral-400">{label}</div>
            </div>
          ))}
        </div>
      )}

      <CpListState
        loading={list.loading}
        error={list.error}
        isEmpty={list.items.length === 0}
        onRetry={list.reload}
        hasNext={list.hasNext}
        loadingMore={list.loadingMore}
        onLoadMore={list.loadMore}
        empty={
          <CpEmptyState
            icon={<Clock size={28} />}
            title="No shifts recorded"
            description={
              manager
                ? 'Shifts appear when team members clock in.'
                : 'Your shifts appear here after you clock in.'
            }
          />
        }
      >
        {list.items.map((record) => {
          const badges = [
            record.checkOut ? 'Completed' : 'On shift',
            record.isLate && 'Late',
            record.isOvertime && 'Overtime',
            record.autoCheckedOut && 'Auto-closed',
            record.overriddenAt && 'Corrected',
          ].filter(Boolean) as string[]
          return (
            <div
              key={record.id}
              className="p-4 rounded-xl bg-[#141414] border border-[#222222] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-white truncate">
                  {manager ? (record.staff?.name ?? 'Team member') : day(record.date)}
                </h3>
                <p className="text-[11px] text-neutral-400">
                  {manager && `${day(record.date)} · `}
                  {time(record.checkIn)} – {record.checkOut ? time(record.checkOut) : 'now'}
                  {record.hoursWorked != null && ` · ${Number(record.hoursWorked)} h`}
                </p>
                {record.overrideReason && (
                  <p className="text-[11px] text-neutral-500">Correction: {record.overrideReason}</p>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {badges.map((badge) => (
                  <span
                    key={badge}
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                      badge === 'Late'
                        ? 'bg-amber-500/15 text-amber-300'
                        : badge === 'On shift'
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : 'bg-neutral-700/60 text-neutral-300'
                    }`}
                  >
                    {badge}
                  </span>
                ))}
                {manager && (
                  <button
                    onClick={() => setCorrecting(record)}
                    className="ml-1 px-3 py-1 rounded-lg border border-neutral-700 text-white text-[11px] font-semibold hover:bg-neutral-800"
                  >
                    Correct
                  </button>
                )}
              </div>
            </div>
          )
        })}
      </CpListState>

      <OverrideDialog record={correcting} onClose={() => setCorrecting(null)} onSaved={list.reload} />
    </div>
  )
}
