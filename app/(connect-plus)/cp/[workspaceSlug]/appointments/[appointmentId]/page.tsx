'use client'

import { useCallback, useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { CalendarX } from 'lucide-react'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import { appointmentMinutes, formatDateTime } from '@/lib/cp-appointments'
import { useCpWorkspaceStore } from '@/stores/cp-workspace.store'
import { CpPageHeader } from '@/components/cp/shared/CpPageHeader'
import { CpEmptyState } from '@/components/cp/shared/CpEmptyState'
import { CpStatusBadge } from '@/components/cp/shared/CpStatusBadge'
import { AppointmentActions } from '@/components/cp/appointments/AppointmentActions'
import type { CpAppointment } from '@/lib/types/cp'

export default function AppointmentDetailPage() {
  const params = useParams()
  const router = useRouter()
  const id = params?.appointmentId as string
  const { workspaceId, workspaceSlug } = useCpWorkspaceStore()
  const [appointment, setAppointment] = useState<CpAppointment | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const listHref = `/cp/${workspaceSlug}/appointments`

  const load = useCallback(async () => {
    if (!workspaceId || !id) return
    setError(null)
    try {
      const res = await cpApi.get<CpAppointment>(URLS.appointment.one.replace('{id}', id))
      setAppointment(res.data)
    } catch (err) {
      setAppointment(null)
      setError(err instanceof Error ? err.message : 'Could not load the appointment')
    } finally {
      setLoading(false)
    }
  }, [workspaceId, id])

  useEffect(() => {
    load()
  }, [load])

  if (loading) {
    return (
      <div className="p-4 lg:p-8 max-w-3xl mx-auto">
        <div className="h-48 rounded-xl bg-[#141414] border border-[#222222] animate-pulse" />
      </div>
    )
  }

  if (!appointment) {
    return (
      <div className="p-4 lg:p-8 max-w-2xl mx-auto">
        <CpEmptyState
          icon={<CalendarX size={28} />}
          title="Appointment unavailable"
          description={error ?? 'It may have been deleted.'}
          action={
            <button
              onClick={() => router.push(listHref)}
              className="px-5 py-2 rounded-full bg-white text-black text-xs font-bold hover:bg-neutral-200"
            >
              Back to appointments
            </button>
          }
        />
      </div>
    )
  }

  const minutes = appointmentMinutes(appointment)
  const contact = appointment.client ?? appointment.lead
  const rows: Array<[string, string | null | undefined]> = [
    ['When', formatDateTime(appointment.scheduledAt)],
    ['Length', minutes ? `${minutes} minutes` : null],
    [appointment.client ? 'Client' : 'Contact', contact?.name],
    ['Email', contact?.email],
    ['Phone', contact?.phone],
    ['Team member', appointment.staff?.name],
    ['Reason', appointment.reason],
    ['Notes', appointment.notes],
  ]

  return (
    <div className="p-4 lg:p-8 max-w-3xl mx-auto space-y-6">
      <CpPageHeader title={appointment.title} backHref={listHref} />
      <div className="p-5 rounded-2xl bg-[#141414] border border-[#222222] space-y-5">
        <CpStatusBadge status={appointment.status} />
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {rows
            .filter(([, value]) => !!value)
            .map(([label, value]) => (
              <div key={label}>
                <dt className="text-[10px] uppercase font-bold text-neutral-500 tracking-wider">
                  {label}
                </dt>
                <dd className="text-sm text-neutral-200 mt-0.5 break-words">{value}</dd>
              </div>
            ))}
        </dl>
        <AppointmentActions
          appointment={appointment}
          onChanged={load}
          onDeleted={() => router.push(listHref)}
        />
      </div>
    </div>
  )
}
