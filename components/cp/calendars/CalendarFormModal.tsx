'use client'

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import { Dialog } from '@/components/cp/shared/Dialog'
import type {
  CpCalendar,
  CpCalendarMode,
  CpRoundRobinStrategy,
} from '@/lib/types/cp'

const TIMEZONES = [
  'Africa/Lagos',
  'Africa/Accra',
  'Africa/Nairobi',
  'Africa/Johannesburg',
  'Europe/London',
  'America/New_York',
  'America/Los_Angeles',
  'UTC',
]

const REMINDER_OPTIONS = [
  { mins: 2880, label: '48h' },
  { mins: 1440, label: '24h' },
  { mins: 120, label: '2h' },
  { mins: 60, label: '1h' },
  { mins: 30, label: '30m' },
]

interface CalendarFormModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  calendar?: CpCalendar | null
  onSaved: () => void
}

export function CalendarFormModal({
  open,
  onOpenChange,
  calendar,
  onSaved,
}: CalendarFormModalProps) {
  const isEdit = Boolean(calendar)

  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [description, setDescription] = useState('')
  const [mode, setMode] = useState<CpCalendarMode>('PERSONAL')
  const [roundRobinStrategy, setRoundRobinStrategy] =
    useState<CpRoundRobinStrategy>('LEAST_RECENTLY_ASSIGNED')
  const [timezone, setTimezone] = useState('Africa/Lagos')
  const [slotDurationMins, setSlotDurationMins] = useState('30')
  const [slotIntervalMins, setSlotIntervalMins] = useState('30')
  const [bufferBeforeMins, setBufferBeforeMins] = useState('0')
  const [bufferAfterMins, setBufferAfterMins] = useState('0')
  const [minNoticeMins, setMinNoticeMins] = useState('60')
  const [maxBookingDaysAhead, setMaxBookingDaysAhead] = useState('60')
  const [maxBookingsPerDay, setMaxBookingsPerDay] = useState('')
  const [autoConfirm, setAutoConfirm] = useState(true)
  const [locationType, setLocationType] = useState('REMOTE')
  const [locationValue, setLocationValue] = useState('')
  const [reminderOffsetsMins, setReminderOffsetsMins] = useState<number[]>([
    1440, 60,
  ])
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!open) return
    if (calendar) {
      setName(calendar.name || '')
      setSlug(calendar.slug || '')
      setDescription(calendar.description || '')
      setMode(calendar.mode || 'PERSONAL')
      setRoundRobinStrategy(
        calendar.roundRobinStrategy || 'LEAST_RECENTLY_ASSIGNED',
      )
      setTimezone(calendar.timezone || 'Africa/Lagos')
      setSlotDurationMins(String(calendar.slotDurationMins ?? 30))
      setSlotIntervalMins(String(calendar.slotIntervalMins ?? 30))
      setBufferBeforeMins(String(calendar.bufferBeforeMins ?? 0))
      setBufferAfterMins(String(calendar.bufferAfterMins ?? 0))
      setMinNoticeMins(String(calendar.minNoticeMins ?? 60))
      setMaxBookingDaysAhead(String(calendar.maxBookingDaysAhead ?? 60))
      setMaxBookingsPerDay(
        calendar.maxBookingsPerDay != null
          ? String(calendar.maxBookingsPerDay)
          : '',
      )
      setAutoConfirm(calendar.autoConfirm ?? true)
      setLocationType(calendar.locationType || 'REMOTE')
      setLocationValue(calendar.locationValue || '')
      setReminderOffsetsMins(
        Array.isArray(calendar.reminderOffsetsMins) &&
          calendar.reminderOffsetsMins.length > 0
          ? calendar.reminderOffsetsMins
          : [1440, 60],
      )
    } else {
      setName('')
      setSlug('')
      setDescription('')
      setMode('PERSONAL')
      setRoundRobinStrategy('LEAST_RECENTLY_ASSIGNED')
      setTimezone('Africa/Lagos')
      setSlotDurationMins('30')
      setSlotIntervalMins('30')
      setBufferBeforeMins('0')
      setBufferAfterMins('0')
      setMinNoticeMins('60')
      setMaxBookingDaysAhead('60')
      setMaxBookingsPerDay('')
      setAutoConfirm(true)
      setLocationType('REMOTE')
      setLocationValue('')
      setReminderOffsetsMins([1440, 60])
    }
  }, [open, calendar])

  function toggleReminder(mins: number) {
    setReminderOffsetsMins((prev) =>
      prev.includes(mins) ? prev.filter((m) => m !== mins) : [...prev, mins],
    )
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) return

    setSubmitting(true)
    try {
      const payload: Record<string, unknown> = {
        name: name.trim(),
        slug: slug.trim().toLowerCase() || undefined,
        description: description.trim() || undefined,
        mode,
        roundRobinStrategy:
          mode === 'ROUND_ROBIN' ? roundRobinStrategy : undefined,
        timezone,
        slotDurationMins: Number(slotDurationMins) || 30,
        slotIntervalMins: Number(slotIntervalMins) || 30,
        bufferBeforeMins: Number(bufferBeforeMins) || 0,
        bufferAfterMins: Number(bufferAfterMins) || 0,
        minNoticeMins: Number(minNoticeMins) || 0,
        maxBookingDaysAhead: Number(maxBookingDaysAhead) || 60,
        maxBookingsPerDay:
          maxBookingsPerDay.trim() === ''
            ? undefined
            : Number(maxBookingsPerDay),
        autoConfirm,
        locationType,
        locationValue: locationValue.trim() || undefined,
        reminderOffsetsMins:
          reminderOffsetsMins.length > 0 ? reminderOffsetsMins : undefined,
      }

      if (isEdit && calendar) {
        await cpApi.patch(
          URLS.calendars.update.replace('{calendarId}', calendar.id),
          payload,
        )
        toast.success('Calendar updated')
      } else {
        await cpApi.post(URLS.calendars.create, payload)
        toast.success('Booking calendar created')
      }
      onOpenChange(false)
      onSaved()
    } catch (err: any) {
      toast.error(err.message || 'Failed to save calendar')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEdit ? 'Edit Booking Calendar' : 'New Booking Calendar'}
      description="Configure booking slots, buffers, allocation mode, and reminders"
      className="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[var(--cp-text-2,#AAA)] mb-1">
              Calendar Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Discovery Call"
              className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-white outline-none focus:border-[var(--cp-primary,#10B981)]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--cp-text-2,#AAA)] mb-1">
              URL Slug (optional)
            </label>
            <input
              type="text"
              value={slug}
              onChange={(e) => setSlug(e.target.value.toLowerCase())}
              placeholder="discovery-call"
              pattern="[a-z0-9-]*"
              className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-white outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[var(--cp-text-2,#AAA)] mb-1">
            Description
          </label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What clients should expect during this session..."
            className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-white outline-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[var(--cp-text-2,#AAA)] mb-1">
              Host Mode
            </label>
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as CpCalendarMode)}
              className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-white outline-none"
            >
              <option value="PERSONAL">PERSONAL (1 Host)</option>
              <option value="ROUND_ROBIN">ROUND ROBIN</option>
              <option value="COLLECTIVE">COLLECTIVE (All Hosts)</option>
            </select>
          </div>

          {mode === 'ROUND_ROBIN' && (
            <div>
              <label className="block text-xs font-semibold text-[var(--cp-text-2,#AAA)] mb-1">
                Round-Robin Strategy
              </label>
              <select
                value={roundRobinStrategy}
                onChange={(e) =>
                  setRoundRobinStrategy(e.target.value as CpRoundRobinStrategy)
                }
                className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-white outline-none"
              >
                <option value="LEAST_RECENTLY_ASSIGNED">
                  Least Recently Assigned
                </option>
                <option value="WEIGHTED">Weighted</option>
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[var(--cp-text-2,#AAA)] mb-1">
              Timezone
            </label>
            <select
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-white outline-none"
            >
              {TIMEZONES.map((tz) => (
                <option key={tz} value={tz}>
                  {tz}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-[var(--cp-text-2,#AAA)] mb-1">
              Duration (mins)
            </label>
            <input
              type="number"
              min={5}
              max={480}
              value={slotDurationMins}
              onChange={(e) => setSlotDurationMins(e.target.value)}
              className="w-full px-2.5 py-2 text-xs rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-white"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[var(--cp-text-2,#AAA)] mb-1">
              Interval (mins)
            </label>
            <input
              type="number"
              min={5}
              max={240}
              value={slotIntervalMins}
              onChange={(e) => setSlotIntervalMins(e.target.value)}
              className="w-full px-2.5 py-2 text-xs rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-white"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[var(--cp-text-2,#AAA)] mb-1">
              Buffer Before (m)
            </label>
            <input
              type="number"
              min={0}
              max={180}
              value={bufferBeforeMins}
              onChange={(e) => setBufferBeforeMins(e.target.value)}
              className="w-full px-2.5 py-2 text-xs rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-white"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[var(--cp-text-2,#AAA)] mb-1">
              Buffer After (m)
            </label>
            <input
              type="number"
              min={0}
              max={180}
              value={bufferAfterMins}
              onChange={(e) => setBufferAfterMins(e.target.value)}
              className="w-full px-2.5 py-2 text-xs rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-[var(--cp-text-2,#AAA)] mb-1">
              Min Notice (mins)
            </label>
            <input
              type="number"
              min={0}
              max={43200}
              value={minNoticeMins}
              onChange={(e) => setMinNoticeMins(e.target.value)}
              className="w-full px-2.5 py-2 text-xs rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-white"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[var(--cp-text-2,#AAA)] mb-1">
              Max Days Ahead
            </label>
            <input
              type="number"
              min={1}
              max={365}
              value={maxBookingDaysAhead}
              onChange={(e) => setMaxBookingDaysAhead(e.target.value)}
              className="w-full px-2.5 py-2 text-xs rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-white"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[var(--cp-text-2,#AAA)] mb-1">
              Daily Cap (optional)
            </label>
            <input
              type="number"
              min={1}
              max={500}
              placeholder="Unlimited"
              value={maxBookingsPerDay}
              onChange={(e) => setMaxBookingsPerDay(e.target.value)}
              className="w-full px-2.5 py-2 text-xs rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[var(--cp-text-2,#AAA)] mb-1">
              Location Type
            </label>
            <select
              value={locationType}
              onChange={(e) => setLocationType(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-white"
            >
              <option value="REMOTE">Remote (Video / Phone)</option>
              <option value="ONSITE">Onsite (Physical Address)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--cp-text-2,#AAA)] mb-1">
              {locationType === 'REMOTE' ? 'Meeting Link' : 'Address'}
            </label>
            <input
              type="text"
              value={locationValue}
              onChange={(e) => setLocationValue(e.target.value)}
              placeholder={
                locationType === 'REMOTE'
                  ? 'https://meet.google.com/...'
                  : '12 Marina Road, Lagos'
              }
              className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-white"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[var(--cp-text-2,#AAA)] mb-1.5">
            Automated Reminders Before Start
          </label>
          <div className="flex flex-wrap gap-2">
            {REMINDER_OPTIONS.map((opt) => {
              const active = reminderOffsetsMins.includes(opt.mins)
              return (
                <button
                  key={opt.mins}
                  type="button"
                  onClick={() => toggleReminder(opt.mins)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                    active
                      ? 'bg-[var(--cp-primary,#10B981)]/15 border-[var(--cp-primary,#10B981)] text-[var(--cp-primary,#10B981)]'
                      : 'bg-[var(--cp-surface-2,#1A1A1A)] border-[var(--cp-border,#333)] text-[var(--cp-text-3,#777)]'
                  }`}
                >
                  {opt.label} before
                </button>
              )
            })}
          </div>
        </div>

        <label className="flex items-center gap-2 text-xs text-[var(--cp-text-2,#CCC)] cursor-pointer">
          <input
            type="checkbox"
            checked={autoConfirm}
            onChange={(e) => setAutoConfirm(e.target.checked)}
          />
          <span>Auto-confirm bookings immediately</span>
        </label>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] text-[var(--cp-text-2,#AAA)]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting || !name.trim()}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-[var(--cp-primary,#10B981)] text-white hover:opacity-90 disabled:opacity-50"
          >
            {submitting ? 'Saving...' : isEdit ? 'Save Calendar' : 'Create Calendar'}
          </button>
        </div>
      </form>
    </Dialog>
  )
}
