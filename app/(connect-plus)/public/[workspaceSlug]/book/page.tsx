'use client'

import { Suspense, useCallback, useEffect, useState } from 'react'
import { useParams, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import {
  MapPin,
  Video,
  Calendar as CalendarIcon,
  Clock,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
} from 'lucide-react'
import { toast } from 'sonner'
import { URLS } from '@/lib/const'
import { getCsrfToken } from '@/lib/csrf-client'
import type { CpCalendar, CpCalendarSlotsResponse } from '@/lib/types/cp'

function addDays(dateStr: string, days: number): string {
  const d = new Date(`${dateStr}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

function PublicBookingContent() {
  const params = useParams()
  const searchParams = useSearchParams()
  const slug = params?.workspaceSlug as string
  const preferredCalSlug = searchParams?.get('calendar') || ''

  // Native calendars state
  const [checkingCalendars, setCheckingCalendars] = useState(true)
  const [nativeCalendars, setNativeCalendars] = useState<CpCalendar[]>([])
  const [selectedCalendarSlug, setSelectedCalendarSlug] = useState('')
  const [visitorTimezone] = useState(() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Lagos'
    } catch {
      return 'Africa/Lagos'
    }
  })
  const [rangeStart, setRangeStart] = useState(() =>
    new Date().toISOString().slice(0, 10),
  )
  const [slotsData, setSlotsData] = useState<CpCalendarSlotsResponse | null>(null)
  const [loadingSlots, setLoadingSlots] = useState(false)
  const [selectedDay, setSelectedDay] = useState('')
  const [selectedIsoSlot, setSelectedIsoSlot] = useState('')
  const [reason, setReason] = useState('')
  const [notes, setNotes] = useState('')
  const [nativeBookedStatus, setNativeBookedStatus] = useState<string | null>(null)

  // Legacy booking fallback state
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1)
  const [locationType, setLocationType] = useState<'ONSITE' | 'REMOTE'>('REMOTE')
  const [connectionMethod, setConnectionMethod] = useState<'GOOGLE_MEET' | 'ZOOM'>('GOOGLE_MEET')
  const [selectedDate, setSelectedDate] = useState(() =>
    new Date().toISOString().slice(0, 10),
  )
  const [selectedSlot, setSelectedSlot] = useState('10:00 AM')

  // Shared contact fields
  const [clientName, setClientName] = useState('')
  const [clientEmail, setClientEmail] = useState('')
  const [clientPhone, setClientPhone] = useState('')
  const [appointmentTitle, setAppointmentTitle] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [confirmed, setConfirmed] = useState(false)

  const timeSlots = [
    '09:00 AM',
    '10:00 AM',
    '11:00 AM',
    '01:00 PM',
    '02:00 PM',
    '03:00 PM',
    '04:00 PM',
  ]

  useEffect(() => {
    if (!slug) return
    setCheckingCalendars(true)
    const url = URLS.calendars.public_list.replace('{workspaceSlug}', slug)
    fetch(url, { cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok) return []
        return res.json()
      })
      .then((json) => {
        const list: CpCalendar[] = Array.isArray(json)
          ? json
          : json?.calendars || json?.data || []
        setNativeCalendars(list)
        if (list.length > 0) {
          const match = list.find((c) => c.slug === preferredCalSlug)
          setSelectedCalendarSlug(match?.slug || list[0].slug)
        }
      })
      .catch(() => {
        setNativeCalendars([])
      })
      .finally(() => setCheckingCalendars(false))
  }, [slug, preferredCalSlug])

  const loadNativeSlots = useCallback(async () => {
    if (!slug || !selectedCalendarSlug) return
    setLoadingSlots(true)
    try {
      const toDate = addDays(rangeStart, 13)
      const base = URLS.calendars.public_slots
        .replace('{workspaceSlug}', slug)
        .replace('{calendarSlug}', selectedCalendarSlug)
      const res = await fetch(
        `${base}?from=${rangeStart}&to=${toDate}&timezone=${encodeURIComponent(visitorTimezone)}`,
        { cache: 'no-store' },
      )
      if (!res.ok) throw new Error('Could not load available slots')
      const json: CpCalendarSlotsResponse = await res.json()
      setSlotsData(json)
      const firstWithSlots = json.days.find((d) => d.slots.length > 0)
      setSelectedDay(firstWithSlots?.date || json.days[0]?.date || '')
      setSelectedIsoSlot('')
    } catch (err: any) {
      toast.error(err.message || 'Failed to load slots')
      setSlotsData(null)
    } finally {
      setLoadingSlots(false)
    }
  }, [slug, selectedCalendarSlug, rangeStart, visitorTimezone])

  useEffect(() => {
    if (nativeCalendars.length > 0 && selectedCalendarSlug) {
      loadNativeSlots()
    }
  }, [nativeCalendars.length, selectedCalendarSlug, loadNativeSlots])

  async function handleNativeBook(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedCalendarSlug || !selectedIsoSlot || !clientName.trim() || !clientEmail.trim()) {
      return
    }
    setSubmitting(true)
    try {
      const url = URLS.calendars.public_book
        .replace('{workspaceSlug}', slug)
        .replace('{calendarSlug}', selectedCalendarSlug)
      const csrfToken = getCsrfToken()
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(csrfToken ? { 'X-CSRF-Token': csrfToken } : {}),
        },
        body: JSON.stringify({
          name: clientName.trim(),
          email: clientEmail.trim(),
          phone: clientPhone.trim() || undefined,
          startsAt: selectedIsoSlot,
          timezone: visitorTimezone,
          reason: reason.trim() || undefined,
          notes: notes.trim() || undefined,
        }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(json?.message || 'Booking failed')
      }
      setNativeBookedStatus(json?.appointment?.status || 'CONFIRMED')
      setConfirmed(true)
    } catch (err: any) {
      toast.error(err.message || 'Could not complete booking')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleCompleteLegacyBooking(e: React.FormEvent) {
    e.preventDefault()
    if (!clientName.trim() || !clientEmail.trim()) return

    setSubmitting(true)
    try {
      const url = URLS.company.public.replace('{workspaceSlug}', slug)
      const csrfToken = getCsrfToken()
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(csrfToken ? { 'X-CSRF-Token': csrfToken } : {}),
        },
        body: JSON.stringify({
          title: appointmentTitle.trim() || 'Consultation Booking',
          clientName: clientName.trim(),
          clientEmail: clientEmail.trim(),
          clientPhone: clientPhone.trim(),
          type: locationType,
          connectionMethod:
            locationType === 'REMOTE' ? connectionMethod : undefined,
          scheduledAt: `${selectedDate} ${selectedSlot}`,
        }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err?.message || 'Failed to submit booking')
      }
      setConfirmed(true)
    } catch (err: any) {
      toast.error(err.message || 'Booking request failed')
    } finally {
      setSubmitting(false)
    }
  }

  const activeCalendar = nativeCalendars.find(
    (c) => c.slug === selectedCalendarSlug,
  )

  if (checkingCalendars) {
    return (
      <div className="min-h-screen bg-[#0D0D0D] text-white flex items-center justify-center p-4">
        <div className="text-xs text-[#888]">Loading booking options...</div>
      </div>
    )
  }

  if (confirmed) {
    return (
      <div className="min-h-screen bg-[#0D0D0D] text-white flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-[#141414] border border-[#222] rounded-3xl p-8 text-center space-y-6 shadow-2xl">
          <div className="w-16 h-16 rounded-full bg-cp-primary/10 text-cp-primary flex items-center justify-center mx-auto">
            <CheckCircle2 size={36} />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-white">Booking Confirmed!</h2>
            <p className="text-xs text-[#888] mt-2">
              Your appointment request has been submitted. Confirmation details were sent to{' '}
              <strong className="text-white">{clientEmail}</strong>.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[#1A1A1A] text-left text-xs space-y-2 text-[#AAA]">
            {activeCalendar && selectedIsoSlot ? (
              <>
                <div className="flex justify-between">
                  <span>Calendar:</span>
                  <strong className="text-white">{activeCalendar.name}</strong>
                </div>
                <div className="flex justify-between">
                  <span>When:</span>
                  <strong className="text-white">
                    {new Date(selectedIsoSlot).toLocaleString([], {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                      timeZone: visitorTimezone,
                    })}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span>Timezone:</span>
                  <strong className="text-white">{visitorTimezone}</strong>
                </div>
                {nativeBookedStatus && (
                  <div className="flex justify-between">
                    <span>Status:</span>
                    <strong className="text-cp-primary">{nativeBookedStatus}</strong>
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="flex justify-between">
                  <span>Date &amp; Time:</span>
                  <strong className="text-white">
                    {selectedDate} at {selectedSlot}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span>Type:</span>
                  <strong className="text-white">{locationType}</strong>
                </div>
              </>
            )}
          </div>

          <Link
            href={`/public/${slug}`}
            className="block w-full py-3 px-4 rounded-xl bg-cp-primary text-cp-on-primary text-xs font-bold hover:bg-cp-primary/90"
          >
            Back to Business Profile
          </Link>
        </div>
      </div>
    )
  }

  // Native Calendar Booking Flow
  if (nativeCalendars.length > 0 && activeCalendar) {
    const activeDayObj = slotsData?.days.find((d) => d.date === selectedDay)

    return (
      <div className="min-h-screen bg-[#0D0D0D] text-white p-4 sm:p-8 flex items-center justify-center">
        <div className="w-full max-w-2xl bg-[#141414] border border-[#222] rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xl">
          <div className="flex items-center justify-between">
            <Link
              href={`/public/${slug}`}
              className="text-xs text-[#666] hover:text-white flex items-center gap-1"
            >
              <ArrowLeft size={14} /> Back
            </Link>
            <span className="text-[10px] font-bold uppercase tracking-wider text-cp-primary">
              Live Availability · {visitorTimezone}
            </span>
          </div>

          {nativeCalendars.length > 1 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {nativeCalendars.map((cal) => (
                <button
                  key={cal.id}
                  type="button"
                  onClick={() => setSelectedCalendarSlug(cal.slug)}
                  className={`p-3.5 rounded-2xl border text-left transition-all ${
                    cal.slug === selectedCalendarSlug
                      ? 'border-cp-primary bg-cp-primary/10'
                      : 'border-[#222] bg-[#1A1A1A] hover:border-[#333]'
                  }`}
                >
                  <p className="text-xs font-bold text-white">{cal.name}</p>
                  <p className="text-[10px] text-[#888] mt-0.5">
                    {cal.slotDurationMins} mins · {cal.locationType || 'Meeting'}
                  </p>
                </button>
              ))}
            </div>
          )}

          <div>
            <h1 className="text-xl font-bold text-white">{activeCalendar.name}</h1>
            {activeCalendar.description && (
              <p className="text-xs text-[#888] mt-1">{activeCalendar.description}</p>
            )}
          </div>

          {/* Date strip + slots */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#AAA] flex items-center gap-1.5">
                <CalendarIcon size={14} className="text-cp-primary" />
                Select a Date
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setRangeStart((d) => addDays(d, -14))}
                  className="px-2.5 py-1 text-[11px] rounded-lg bg-[#1A1A1A] border border-[#2A2A2A] text-[#AAA] hover:text-white"
                >
                  Prev
                </button>
                <button
                  type="button"
                  onClick={() => setRangeStart((d) => addDays(d, 14))}
                  className="px-2.5 py-1 text-[11px] rounded-lg bg-[#1A1A1A] border border-[#2A2A2A] text-[#AAA] hover:text-white"
                >
                  Next
                </button>
              </div>
            </div>

            {loadingSlots ? (
              <div className="py-6 text-center text-xs text-[#777]">
                Loading live slots...
              </div>
            ) : !slotsData || slotsData.days.length === 0 ? (
              <div className="py-6 text-center text-xs text-[#777]">
                No availability found in this window.
              </div>
            ) : (
              <>
                <div className="flex gap-2 overflow-x-auto pb-2">
                  {slotsData.days.map((day) => {
                    const hasSlots = day.slots.length > 0
                    const isSel = day.date === selectedDay
                    return (
                      <button
                        key={day.date}
                        type="button"
                        disabled={!hasSlots}
                        onClick={() => {
                          setSelectedDay(day.date)
                          setSelectedIsoSlot('')
                        }}
                        className={`px-3 py-2 rounded-xl text-xs font-semibold shrink-0 border transition-all ${
                          isSel
                            ? 'bg-cp-primary border-cp-primary text-cp-on-primary'
                            : hasSlots
                              ? 'bg-[#1A1A1A] border-[#2A2A2A] text-cp-on-primary hover:border-cp-primary/50'
                              : 'bg-[#141414] border-[#222] text-[#555] cursor-not-allowed'
                        }`}
                      >
                        <div>{day.date.slice(5)}</div>
                        <div className="text-[10px] opacity-80">
                          {day.slots.length} slots
                        </div>
                      </button>
                    )
                  })}
                </div>

                {activeDayObj && (
                  <div>
                    <p className="text-xs font-semibold text-[#AAA] mb-2 flex items-center gap-1.5">
                      <Clock size={14} className="text-cp-primary" />
                      Available Times ({activeDayObj.date})
                    </p>
                    {activeDayObj.slots.length === 0 ? (
                      <p className="text-xs text-[#666]">
                        No times available on this date.
                      </p>
                    ) : (
                      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                        {activeDayObj.slots.map((slot) => (
                          <button
                            key={slot.startsAt}
                            type="button"
                            onClick={() => setSelectedIsoSlot(slot.startsAt)}
                            className={`py-2 px-2.5 rounded-xl text-xs font-semibold border transition-all ${
                              selectedIsoSlot === slot.startsAt
                                ? 'bg-cp-primary border-cp-primary text-cp-on-primary'
                                : 'bg-[#1A1A1A] border-[#2A2A2A] text-[#CCC] hover:border-cp-primary/50'
                            }`}
                          >
                            {new Date(slot.startsAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                              timeZone: visitorTimezone,
                            })}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>

          {selectedIsoSlot && (
            <form
              onSubmit={handleNativeBook}
              className="space-y-3 pt-4 border-t border-[#222]"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="Your Full Name *"
                  className="w-full p-2.5 text-xs rounded-xl bg-[#1A1A1A] border border-[#333] text-white outline-none"
                />
                <input
                  type="email"
                  required
                  value={clientEmail}
                  onChange={(e) => setClientEmail(e.target.value)}
                  placeholder="Your Email *"
                  className="w-full p-2.5 text-xs rounded-xl bg-[#1A1A1A] border border-[#333] text-white outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={clientPhone}
                  onChange={(e) => setClientPhone(e.target.value)}
                  placeholder="Phone Number (optional)"
                  className="w-full p-2.5 text-xs rounded-xl bg-[#1A1A1A] border border-[#333] text-white outline-none"
                />
                <input
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Meeting topic / reason"
                  className="w-full p-2.5 text-xs rounded-xl bg-[#1A1A1A] border border-[#333] text-white outline-none"
                />
              </div>

              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Additional notes (optional)"
                className="w-full p-2.5 text-xs rounded-xl bg-[#1A1A1A] border border-[#333] text-white outline-none"
              />

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-cp-primary text-cp-on-primary text-xs font-bold hover:bg-cp-primary/90 disabled:opacity-50"
              >
                {submitting ? 'Confirming Booking...' : 'Confirm Booking'}
              </button>
            </form>
          )}
        </div>
      </div>
    )
  }

  // Legacy 4-step booking fallback when no native calendars exist
  return (
    <div className="min-h-screen bg-[#0D0D0D] text-white p-4 sm:p-8 flex items-center justify-center">
      <div className="w-full max-w-xl bg-[#141414] border border-[#222] rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <Link
            href={`/public/${slug}`}
            className="text-xs text-[#666] hover:text-white flex items-center gap-1"
          >
            <ArrowLeft size={14} /> Back
          </Link>
          <span className="text-[10px] font-bold uppercase tracking-wider text-cp-primary">
            Step {step} of 4 • Booking Wizard
          </span>
        </div>

        {step === 1 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-bold text-white">Choose Meeting Format</h2>
              <p className="text-xs text-[#888] mt-1">
                Select whether you prefer an onsite visit or virtual meeting.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div
                onClick={() => setLocationType('REMOTE')}
                className={`p-5 rounded-2xl border cursor-pointer transition-all ${
                  locationType === 'REMOTE'
                    ? 'border-cp-primary bg-cp-primary/10 text-white'
                    : 'border-[#222] bg-[#1A1A1A] text-[#AAA] hover:border-[#444]'
                }`}
              >
                <Video size={24} className="text-cp-primary mb-2" />
                <h4 className="font-bold text-sm text-white">Remote Video Call</h4>
                <p className="text-[10px] text-[#888] mt-1">
                  Virtual meeting via Google Meet or Zoom
                </p>
              </div>

              <div
                onClick={() => setLocationType('ONSITE')}
                className={`p-5 rounded-2xl border cursor-pointer transition-all ${
                  locationType === 'ONSITE'
                    ? 'border-cp-primary bg-cp-primary/10 text-white'
                    : 'border-[#222] bg-[#1A1A1A] text-[#AAA] hover:border-[#444]'
                }`}
              >
                <MapPin size={24} className="text-cp-primary mb-2" />
                <h4 className="font-bold text-sm text-white">Onsite Visit</h4>
                <p className="text-[10px] text-[#888] mt-1">
                  In-person meeting at registered business address
                </p>
              </div>
            </div>

            <button
              onClick={() => setStep(locationType === 'REMOTE' ? 2 : 3)}
              className="w-full py-3 rounded-xl bg-cp-primary text-cp-on-primary text-xs font-bold hover:bg-cp-primary/90 flex items-center justify-center gap-2"
            >
              <span>Continue</span>
              <ArrowRight size={16} />
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-bold text-white">
                Select Virtual Video Provider
              </h2>
              <p className="text-xs text-[#888] mt-1">
                Choose your preferred video conferencing app.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div
                onClick={() => setConnectionMethod('GOOGLE_MEET')}
                className={`p-5 rounded-2xl border cursor-pointer transition-all ${
                  connectionMethod === 'GOOGLE_MEET'
                    ? 'border-cp-primary bg-cp-primary/10 text-white'
                    : 'border-[#222] bg-[#1A1A1A] text-[#AAA]'
                }`}
              >
                <h4 className="font-bold text-sm text-white">Google Meet</h4>
                <p className="text-[10px] text-[#888] mt-1">
                  Instant Google Meet invite link
                </p>
              </div>

              <div
                onClick={() => setConnectionMethod('ZOOM')}
                className={`p-5 rounded-2xl border cursor-pointer transition-all ${
                  connectionMethod === 'ZOOM'
                    ? 'border-cp-primary bg-cp-primary/10 text-white'
                    : 'border-[#222] bg-[#1A1A1A] text-[#AAA]'
                }`}
              >
                <h4 className="font-bold text-sm text-white">Zoom Meeting</h4>
                <p className="text-[10px] text-[#888] mt-1">
                  Direct Zoom room join link
                </p>
              </div>
            </div>

            <button
              onClick={() => setStep(3)}
              className="w-full py-3 rounded-xl bg-cp-primary text-cp-on-primary text-xs font-bold hover:bg-cp-primary/90 flex items-center justify-center gap-2"
            >
              <span>Continue to Schedule</span>
              <ArrowRight size={16} />
            </button>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-bold text-white">
                Select Date &amp; Time Slot
              </h2>
              <p className="text-xs text-[#888] mt-1">
                Choose an available slot for your consultation.
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#AAA] mb-1">
                  Appointment Date
                </label>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="w-full p-3 text-xs rounded-xl bg-[#1A1A1A] border border-[#333] text-white outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#AAA] mb-2">
                  Available Time Slots
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {timeSlots.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setSelectedSlot(slot)}
                      className={`p-2.5 rounded-xl text-xs font-semibold transition-all ${
                        selectedSlot === slot
                          ? 'bg-cp-primary text-cp-on-primary'
                          : 'bg-[#1A1A1A] text-[#AAA] hover:bg-[#252525]'
                      }`}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              onClick={() => setStep(4)}
              className="w-full py-3 rounded-xl bg-cp-primary text-cp-on-primary text-xs font-bold hover:bg-cp-primary/90 flex items-center justify-center gap-2"
            >
              <span>Enter Contact Details</span>
              <ArrowRight size={16} />
            </button>
          </div>
        )}

        {step === 4 && (
          <form onSubmit={handleCompleteLegacyBooking} className="space-y-4">
            <div>
              <h2 className="text-xl font-bold text-white">Contact Details</h2>
              <p className="text-xs text-[#888] mt-1">
                Enter your contact information to finalize the booking.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#AAA] mb-1">
                Appointment Topic / Title
              </label>
              <input
                type="text"
                value={appointmentTitle}
                onChange={(e) => setAppointmentTitle(e.target.value)}
                placeholder="e.g. System Integration Consultation"
                className="w-full p-2.5 text-xs rounded-xl bg-[#1A1A1A] border border-[#333] text-white outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#AAA] mb-1">
                  Your Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="e.g. John Doe"
                  className="w-full p-2.5 text-xs rounded-xl bg-[#1A1A1A] border border-[#333] text-white outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#AAA] mb-1">
                  Your Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={clientEmail}
                  onChange={(e) => setClientEmail(e.target.value)}
                  placeholder="john@example.com"
                  className="w-full p-2.5 text-xs rounded-xl bg-[#1A1A1A] border border-[#333] text-white outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-cp-primary text-cp-on-primary text-xs font-bold hover:bg-cp-primary/90 transition-colors shadow-lg disabled:opacity-50 mt-4"
            >
              {submitting ? 'Confirming...' : 'Confirm & Complete Booking'}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}

export default function PublicBookingWizardPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0D0D0D] text-white flex items-center justify-center p-4 text-xs">
          Loading booking page...
        </div>
      }
    >
      <PublicBookingContent />
    </Suspense>
  )
}
