'use client'

import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, Clock } from 'lucide-react'
import { toast } from 'sonner'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import { Dialog } from '@/components/cp/shared/Dialog'
import type { CpCalendar, CpCalendarSlotsResponse } from '@/lib/types/cp'

function addDays(dateStr: string, days: number): string {
  const d = new Date(`${dateStr}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

interface SlotPreviewModalProps {
  calendar: CpCalendar | null
  onOpenChange: (open: boolean) => void
}

export function SlotPreviewModal({
  calendar,
  onOpenChange,
}: SlotPreviewModalProps) {
  const [fromDate, setFromDate] = useState(() =>
    new Date().toISOString().slice(0, 10),
  )
  const [data, setData] = useState<CpCalendarSlotsResponse | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!calendar) return
    const toDate = addDays(fromDate, 6)
    setLoading(true)
    const url = `${URLS.calendars.slots.replace('{calendarId}', calendar.id)}?from=${fromDate}&to=${toDate}&timezone=${encodeURIComponent(calendar.timezone || 'Africa/Lagos')}`
    cpApi
      .get<CpCalendarSlotsResponse>(url)
      .then((res) => setData(res.data))
      .catch((err: any) => {
        toast.error(err.message || 'Failed to compute slots')
        setData(null)
      })
      .finally(() => setLoading(false))
  }, [calendar, fromDate])

  if (!calendar) return null

  return (
    <Dialog
      open={Boolean(calendar)}
      onOpenChange={onOpenChange}
      title={`Slot Preview · ${calendar.name}`}
      description={`Timezone: ${calendar.timezone} · ${calendar.slotDurationMins}m duration`}
      className="max-w-2xl"
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setFromDate((d) => addDays(d, -7))}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-[var(--cp-text-2,#AAA)] hover:text-white"
          >
            <ChevronLeft size={14} />
            <span>Prev 7 days</span>
          </button>
          <span className="text-xs font-semibold text-white">
            {fromDate} → {addDays(fromDate, 6)}
          </span>
          <button
            type="button"
            onClick={() => setFromDate((d) => addDays(d, 7))}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-[var(--cp-text-2,#AAA)] hover:text-white"
          >
            <span>Next 7 days</span>
            <ChevronRight size={14} />
          </button>
        </div>

        {loading ? (
          <p className="text-xs text-[var(--cp-text-3,#777)] py-8 text-center">
            Calculating available slots...
          </p>
        ) : !data || data.days.length === 0 ? (
          <p className="text-xs text-[var(--cp-text-3,#777)] py-8 text-center">
            No slots in this range. Check host availability windows.
          </p>
        ) : (
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {data.days.map((day) => (
              <div
                key={day.date}
                className="p-3 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#262626)] space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">{day.date}</span>
                  <span className="text-[10px] text-[var(--cp-text-3,#777)]">
                    {day.slots.length} slot(s)
                  </span>
                </div>
                {day.slots.length === 0 ? (
                  <p className="text-[11px] text-[var(--cp-text-3,#666)]">
                    Unavailable
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {day.slots.map((slot) => (
                      <span
                        key={slot.startsAt}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-[var(--cp-primary,#10B981)]"
                      >
                        <Clock size={11} />
                        {new Date(slot.startsAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                          timeZone: data.timezone,
                        })}
                        <span className="text-[10px] text-[var(--cp-text-3,#777)]">
                          ({slot.availableStaffCount})
                        </span>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </Dialog>
  )
}
