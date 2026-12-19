'use client'

import { useCallback, useEffect, useState } from 'react'
import { CalendarOff, Plus, Save, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import { useCpRole } from '@/hooks/cp/useCpRole'
import { Dialog } from '@/components/cp/shared/Dialog'
import type {
  CpStaffAvailability,
  CpStaffAvailabilityOverride,
  CpStaffAvailabilityWindow,
  CpStaffMember,
} from '@/lib/types/cp'

const DAYS = [
  { dow: 0, label: 'Sunday' },
  { dow: 1, label: 'Monday' },
  { dow: 2, label: 'Tuesday' },
  { dow: 3, label: 'Wednesday' },
  { dow: 4, label: 'Thursday' },
  { dow: 5, label: 'Friday' },
  { dow: 6, label: 'Saturday' },
]

export function AvailabilityTab() {
  const { canManageStaff } = useCpRole()
  const [staffList, setStaffList] = useState<CpStaffMember[]>([])
  const [targetStaffId, setTargetStaffId] = useState<'me' | string>('me')
  const [timezone, setTimezone] = useState('Africa/Lagos')
  const [windows, setWindows] = useState<CpStaffAvailabilityWindow[]>([])
  const [overrides, setOverrides] = useState<CpStaffAvailabilityOverride[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  // Override modal
  const [showOverrideModal, setShowOverrideModal] = useState(false)
  const [ovDate, setOvDate] = useState('')
  const [ovUnavailable, setOvUnavailable] = useState(true)
  const [ovStart, setOvStart] = useState('09:00')
  const [ovEnd, setOvEnd] = useState('17:00')
  const [ovReason, setOvReason] = useState('')

  useEffect(() => {
    if (!canManageStaff) return
    cpApi
      .get<any>(URLS.staffs.staff)
      .then((res) => {
        const list: CpStaffMember[] = Array.isArray(res.data)
          ? res.data
          : res.data?.data ?? res.data?.staff ?? []
        setStaffList(list)
      })
      .catch(() => {})
  }, [canManageStaff])

  const loadAvailability = useCallback(async () => {
    setLoading(true)
    try {
      const url =
        targetStaffId === 'me'
          ? URLS.availability.me
          : URLS.availability.staff.replace('{staffId}', targetStaffId)
      const res = await cpApi.get<CpStaffAvailability>(url)
      const loadedWindows = res.data?.windows || []
      setWindows(loadedWindows)
      setOverrides(res.data?.overrides || [])
      if (loadedWindows[0]?.timezone) {
        setTimezone(loadedWindows[0].timezone)
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to load availability')
      setWindows([])
      setOverrides([])
    } finally {
      setLoading(false)
    }
  }, [targetStaffId])

  useEffect(() => {
    loadAvailability()
  }, [loadAvailability])

  function toggleDay(dow: number) {
    const existing = windows.some((w) => w.dayOfWeek === dow)
    if (existing) {
      setWindows((prev) => prev.filter((w) => w.dayOfWeek !== dow))
    } else {
      setWindows((prev) => [
        ...prev,
        {
          dayOfWeek: dow,
          startTime: '09:00',
          endTime: '17:00',
          timezone,
          isActive: true,
        },
      ])
    }
  }

  function addWindowForDay(dow: number) {
    setWindows((prev) => [
      ...prev,
      {
        dayOfWeek: dow,
        startTime: '09:00',
        endTime: '17:00',
        timezone,
        isActive: true,
      },
    ])
  }

  function updateWindow(
    idx: number,
    patch: Partial<CpStaffAvailabilityWindow>,
  ) {
    setWindows((prev) =>
      prev.map((w, i) => (i === idx ? { ...w, ...patch } : w)),
    )
  }

  function removeWindow(idx: number) {
    setWindows((prev) => prev.filter((_, i) => i !== idx))
  }

  async function handleSaveWeekly() {
    setSaving(true)
    try {
      const url =
        targetStaffId === 'me'
          ? URLS.availability.set_me
          : URLS.availability.set_staff.replace('{staffId}', targetStaffId)
      await cpApi.put(url, {
        windows: windows.map((w) => ({
          dayOfWeek: w.dayOfWeek,
          startTime: w.startTime,
          endTime: w.endTime,
          timezone,
          isActive: true,
        })),
      })
      toast.success('Weekly availability saved')
      loadAvailability()
    } catch (err: any) {
      toast.error(err.message || 'Failed to save availability')
    } finally {
      setSaving(false)
    }
  }

  async function handleCreateOverride(e: React.FormEvent) {
    e.preventDefault()
    if (!ovDate) return
    setSaving(true)
    try {
      const url =
        targetStaffId === 'me'
          ? URLS.availability.add_my_override
          : URLS.availability.add_staff_override.replace(
              '{staffId}',
              targetStaffId,
            )
      await cpApi.post(url, {
        date: ovDate,
        isUnavailable: ovUnavailable,
        ...(ovUnavailable ? {} : { startTime: ovStart, endTime: ovEnd }),
        timezone,
        reason: ovReason.trim() || undefined,
      })
      toast.success('Date override added')
      setShowOverrideModal(false)
      setOvDate('')
      setOvReason('')
      loadAvailability()
    } catch (err: any) {
      toast.error(err.message || 'Failed to add override')
    } finally {
      setSaving(false)
    }
  }

  async function handleDeleteOverride(overrideId: string) {
    try {
      const url =
        targetStaffId === 'me'
          ? URLS.availability.delete_my_override.replace(
              '{overrideId}',
              overrideId,
            )
          : URLS.availability.delete_staff_override
              .replace('{staffId}', targetStaffId)
              .replace('{overrideId}', overrideId)
      await cpApi.delete(url)
      toast.success('Override removed')
      loadAvailability()
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete override')
    }
  }

  return (
    <div className="space-y-6">
      {/* Staff selector & timezone */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)]">
        <div className="flex flex-wrap items-center gap-3">
          {canManageStaff && (
            <select
              value={targetStaffId}
              onChange={(e) => setTargetStaffId(e.target.value)}
              className="px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-white"
            >
              <option value="me">My Availability</option>
              {staffList.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name || s.email}
                </option>
              ))}
            </select>
          )}
          <select
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
            className="px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-white"
          >
            <option value="Africa/Lagos">Africa/Lagos</option>
            <option value="Africa/Accra">Africa/Accra</option>
            <option value="Europe/London">Europe/London</option>
            <option value="America/New_York">America/New_York</option>
            <option value="UTC">UTC</option>
          </select>
        </div>

        <button
          type="button"
          disabled={saving || loading}
          onClick={handleSaveWeekly}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-[var(--cp-primary,#10B981)] text-white hover:opacity-90 disabled:opacity-50"
        >
          <Save size={14} />
          <span>{saving ? 'Saving...' : 'Save Weekly Schedule'}</span>
        </button>
      </div>

      {loading ? (
        <div className="p-8 text-center text-xs text-[var(--cp-text-3,#777)] rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)]">
          Loading availability schedule...
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Weekly schedule */}
          <div className="lg:col-span-2 p-5 rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] space-y-3">
            <h3 className="text-sm font-bold text-white">Weekly Hours</h3>
            <div className="divide-y divide-[var(--cp-border,#222)]">
              {DAYS.map(({ dow, label }) => {
                const dayWindows = windows
                  .map((w, idx) => ({ w, idx }))
                  .filter((item) => item.w.dayOfWeek === dow)
                const enabled = dayWindows.length > 0

                return (
                  <div
                    key={dow}
                    className="py-3 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                  >
                    <label className="flex items-center gap-2.5 w-36 shrink-0 cursor-pointer pt-1">
                      <input
                        type="checkbox"
                        checked={enabled}
                        onChange={() => toggleDay(dow)}
                      />
                      <span
                        className={`text-xs font-semibold ${
                          enabled ? 'text-white' : 'text-[var(--cp-text-3,#666)]'
                        }`}
                      >
                        {label}
                      </span>
                    </label>

                    <div className="flex-1 space-y-2">
                      {!enabled ? (
                        <span className="text-xs text-[var(--cp-text-3,#666)]">
                          Unavailable
                        </span>
                      ) : (
                        dayWindows.map(({ w, idx }) => (
                          <div key={idx} className="flex items-center gap-2">
                            <input
                              type="time"
                              value={w.startTime}
                              onChange={(e) =>
                                updateWindow(idx, { startTime: e.target.value })
                              }
                              className="px-2.5 py-1.5 text-xs rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-white"
                            />
                            <span className="text-xs text-[var(--cp-text-3,#666)]">
                              to
                            </span>
                            <input
                              type="time"
                              value={w.endTime}
                              onChange={(e) =>
                                updateWindow(idx, { endTime: e.target.value })
                              }
                              className="px-2.5 py-1.5 text-xs rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-white"
                            />
                            <button
                              type="button"
                              onClick={() => removeWindow(idx)}
                              className="p-1.5 text-[var(--cp-text-3,#666)] hover:text-red-400"
                              title="Remove window"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        ))
                      )}
                    </div>

                    {enabled && (
                      <button
                        type="button"
                        onClick={() => addWindowForDay(dow)}
                        className="text-[11px] font-semibold text-[var(--cp-primary,#10B981)] hover:underline shrink-0 pt-1"
                      >
                        + Add slot
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
          </div>

          {/* Date overrides */}
          <div className="p-5 rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">Date Overrides</h3>
              <button
                type="button"
                onClick={() => setShowOverrideModal(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-white hover:bg-white/10"
              >
                <Plus size={13} />
                <span>Add</span>
              </button>
            </div>

            {overrides.length === 0 ? (
              <div className="py-8 text-center text-xs text-[var(--cp-text-3,#666)]">
                <CalendarOff size={20} className="mx-auto mb-2 opacity-60" />
                No holiday or custom-hour overrides.
              </div>
            ) : (
              <div className="space-y-2">
                {overrides.map((ov) => (
                  <div
                    key={ov.id}
                    className="p-3 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#262626)] flex items-start justify-between gap-2"
                  >
                    <div>
                      <p className="text-xs font-bold text-white">{ov.date}</p>
                      <p className="text-[11px] text-[var(--cp-text-2,#AAA)]">
                        {ov.isUnavailable
                          ? 'Unavailable all day'
                          : `${ov.startTime} – ${ov.endTime}`}
                      </p>
                      {ov.reason && (
                        <p className="text-[10px] text-[var(--cp-text-3,#777)] mt-0.5">
                          {ov.reason}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteOverride(ov.id)}
                      className="p-1 text-[var(--cp-text-3,#666)] hover:text-red-400"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <Dialog
        open={showOverrideModal}
        onOpenChange={setShowOverrideModal}
        title="Add Date Override"
        description="Block out a holiday or set custom hours for a specific date"
      >
        <form onSubmit={handleCreateOverride} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[var(--cp-text-2,#AAA)] mb-1">
              Date *
            </label>
            <input
              type="date"
              required
              value={ovDate}
              onChange={(e) => setOvDate(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-white"
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-white cursor-pointer">
            <input
              type="checkbox"
              checked={ovUnavailable}
              onChange={(e) => setOvUnavailable(e.target.checked)}
            />
            <span>Mark entire day unavailable</span>
          </label>

          {!ovUnavailable && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[var(--cp-text-2,#AAA)] mb-1">
                  Start Time
                </label>
                <input
                  type="time"
                  value={ovStart}
                  onChange={(e) => setOvStart(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--cp-text-2,#AAA)] mb-1">
                  End Time
                </label>
                <input
                  type="time"
                  value={ovEnd}
                  onChange={(e) => setOvEnd(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-white"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[var(--cp-text-2,#AAA)] mb-1">
              Reason (optional)
            </label>
            <input
              type="text"
              value={ovReason}
              onChange={(e) => setOvReason(e.target.value)}
              placeholder="e.g. Public holiday or half-day"
              className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-white"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowOverrideModal(false)}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] text-[var(--cp-text-2,#AAA)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || !ovDate}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-[var(--cp-primary,#10B981)] text-white disabled:opacity-50"
            >
              Save Override
            </button>
          </div>
        </form>
      </Dialog>
    </div>
  )
}
