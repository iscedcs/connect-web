import type { CpAppointment, CpAppointmentStatus } from '@/lib/types/cp'

/**
 * Status changes the API accepts (mirrors ALLOWED_TRANSITIONS in connect-nest).
 * "Rescheduled" isn't listed: it happens when the time is changed.
 */
export const NEXT_STATUSES: Record<CpAppointmentStatus, CpAppointmentStatus[]> = {
  PENDING: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['COMPLETED', 'NO_SHOW', 'CANCELLED'],
  RESCHEDULED: ['CONFIRMED', 'COMPLETED', 'NO_SHOW', 'CANCELLED'],
  COMPLETED: [],
  CANCELLED: [],
  NO_SHOW: [],
}

export const STATUS_ACTION_LABEL: Partial<Record<CpAppointmentStatus, string>> = {
  CONFIRMED: 'Confirm',
  COMPLETED: 'Mark completed',
  NO_SHOW: 'No-show',
  CANCELLED: 'Cancel',
}

export const isOpenAppointment = (appointment: CpAppointment) =>
  NEXT_STATUSES[appointment.status]?.length > 0

/** Upcoming = still open and not yet started; everything else is past. */
export function splitAppointments(items: CpAppointment[], now = Date.now()) {
  const upcoming: CpAppointment[] = []
  const past: CpAppointment[] = []
  for (const item of items) {
    const ahead = new Date(item.scheduledAt).getTime() >= now
    if (ahead && isOpenAppointment(item)) upcoming.push(item)
    else past.push(item)
  }
  const time = (a: CpAppointment) => new Date(a.scheduledAt).getTime()
  upcoming.sort((a, b) => time(a) - time(b))
  past.sort((a, b) => time(b) - time(a))
  return { upcoming, past }
}

export function appointmentMinutes(appointment: CpAppointment): number | null {
  if (!appointment.endsAt) return null
  const ms =
    new Date(appointment.endsAt).getTime() - new Date(appointment.scheduledAt).getTime()
  return ms > 0 ? Math.round(ms / 60000) : null
}

/** Value for a `datetime-local` input, in the viewer's own time zone. */
export function toLocalInput(iso: string | null | undefined): string {
  if (!iso) return ''
  const date = new Date(iso)
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
}
