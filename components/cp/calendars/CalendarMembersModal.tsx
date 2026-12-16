'use client'

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import { Dialog } from '@/components/cp/shared/Dialog'
import type { CpCalendar, CpStaffMember } from '@/lib/types/cp'

interface MemberDraft {
  staffId: string
  name: string
  email: string
  selected: boolean
  weight: number
  priority: number
}

interface CalendarMembersModalProps {
  calendar: CpCalendar | null
  onOpenChange: (open: boolean) => void
  onSaved: () => void
}

export function CalendarMembersModal({
  calendar,
  onOpenChange,
  onSaved,
}: CalendarMembersModalProps) {
  const [rows, setRows] = useState<MemberDraft[]>([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!calendar) return
    setLoading(true)
    cpApi
      .get<any>(URLS.staffs.staff)
      .then((res) => {
        const staffList: CpStaffMember[] = Array.isArray(res.data)
          ? res.data
          : res.data?.data ?? res.data?.staff ?? []
        const existingMap = new Map(
          (calendar.members || []).map((m) => [m.staffId, m]),
        )
        setRows(
          staffList.map((s) => {
            const existing = existingMap.get(s.id)
            return {
              staffId: s.id,
              name: s.name || s.email,
              email: s.email,
              selected: Boolean(existing?.isActive),
              weight: existing?.weight ?? 1,
              priority: existing?.priority ?? 0,
            }
          }),
        )
      })
      .catch((err: any) => {
        toast.error(err.message || 'Failed to load staff members')
      })
      .finally(() => setLoading(false))
  }, [calendar])

  if (!calendar) return null

  const activeCount = rows.filter((r) => r.selected).length
  const personalWarning = calendar.mode === 'PERSONAL' && activeCount > 1

  function updateRow(staffId: string, patch: Partial<MemberDraft>) {
    setRows((prev) =>
      prev.map((r) => (r.staffId === staffId ? { ...r, ...patch } : r)),
    )
  }

  async function handleSave() {
    if (!calendar) return
    if (personalWarning) {
      toast.error('PERSONAL calendars support at most 1 active host')
      return
    }
    setSaving(true)
    try {
      const members = rows
        .filter((r) => r.selected)
        .map((r) => ({
          staffId: r.staffId,
          weight: Math.min(100, Math.max(1, r.weight)),
          priority: Math.min(100, Math.max(-100, r.priority)),
          isActive: true,
        }))

      await cpApi.put(
        URLS.calendars.members.replace('{calendarId}', calendar.id),
        { members },
      )
      toast.success('Calendar hosts updated')
      onOpenChange(false)
      onSaved()
    } catch (err: any) {
      toast.error(err.message || 'Failed to update hosts')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog
      open={Boolean(calendar)}
      onOpenChange={onOpenChange}
      title={`Assign Hosts · ${calendar.name}`}
      description={
        calendar.mode === 'PERSONAL'
          ? 'PERSONAL mode allows 1 active host'
          : `Mode: ${calendar.mode} — select hosts and optional round-robin weights`
      }
    >
      <div className="space-y-4">
        {personalWarning && (
          <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-300">
            PERSONAL calendars can only have 1 active host. Uncheck extra hosts before saving.
          </div>
        )}

        {loading ? (
          <p className="text-xs text-[var(--cp-text-3,#777)] py-6 text-center">
            Loading workspace staff...
          </p>
        ) : rows.length === 0 ? (
          <p className="text-xs text-[var(--cp-text-3,#777)] py-6 text-center">
            No staff profiles found in this workspace.
          </p>
        ) : (
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {rows.map((row) => (
              <div
                key={row.staffId}
                className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#262626)]"
              >
                <label className="flex items-center gap-2.5 min-w-0 flex-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={row.selected}
                    onChange={(e) =>
                      updateRow(row.staffId, { selected: e.target.checked })
                    }
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white truncate">
                      {row.name}
                    </p>
                    <p className="text-[10px] text-[var(--cp-text-3,#666)] truncate">
                      {row.email}
                    </p>
                  </div>
                </label>

                {row.selected && (
                  <div className="flex items-center gap-2">
                    <label className="text-[10px] text-[var(--cp-text-3,#888)] flex items-center gap-1">
                      Wt:
                      <input
                        type="number"
                        min={1}
                        max={100}
                        value={row.weight}
                        onChange={(e) =>
                          updateRow(row.staffId, {
                            weight: Number(e.target.value) || 1,
                          })
                        }
                        className="w-14 px-2 py-1 text-xs rounded bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-white"
                      />
                    </label>
                    <label className="text-[10px] text-[var(--cp-text-3,#888)] flex items-center gap-1">
                      Pri:
                      <input
                        type="number"
                        min={-100}
                        max={100}
                        value={row.priority}
                        onChange={(e) =>
                          updateRow(row.staffId, {
                            priority: Number(e.target.value) || 0,
                          })
                        }
                        className="w-14 px-2 py-1 text-xs rounded bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-white"
                      />
                    </label>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] text-[var(--cp-text-2,#AAA)]"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={saving || loading || personalWarning}
            onClick={handleSave}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-[var(--cp-primary,#10B981)] text-white hover:opacity-90 disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Hosts'}
          </button>
        </div>
      </div>
    </Dialog>
  )
}
