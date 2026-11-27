'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import { isCpManager } from '@/lib/cp-nav'
import {
  appointmentMinutes,
  isOpenAppointment,
  NEXT_STATUSES,
  STATUS_ACTION_LABEL,
  toLocalInput,
} from '@/lib/cp-appointments'
import { useCpWorkspaceStore } from '@/stores/cp-workspace.store'
import { CpConfirmDialog } from '@/components/cp/shared/CpConfirmDialog'
import type { CpAppointment, CpAppointmentStatus } from '@/lib/types/cp'

type Pending =
  | { kind: 'status'; status: CpAppointmentStatus }
  | { kind: 'reschedule' }
  | { kind: 'delete' }
  | null

interface Props {
  appointment: CpAppointment
  onChanged: () => void
  onDeleted?: () => void
}

/** The buttons the API allows for this appointment's status and the viewer's role. */
export function AppointmentActions({ appointment, onChanged, onDeleted }: Props) {
  const role = useCpWorkspaceStore((s) => s.role)
  const [pending, setPending] = useState<Pending>(null)
  const [when, setWhen] = useState('')
  const [busy, setBusy] = useState(false)

  const url = (template: string) => template.replace('{id}', appointment.id)

  async function run(work: () => Promise<unknown>, message: string, after = onChanged) {
    setBusy(true)
    try {
      await work()
      toast.success(message)
      setPending(null)
      after()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Action failed')
    } finally {
      setBusy(false)
    }
  }

  function confirmPending() {
    if (!pending) return
    if (pending.kind === 'status') {
      run(
        () =>
          cpApi.patch(url(URLS.appointment.update_appointment_status), { status: pending.status }),
        'Appointment updated',
      )
    } else if (pending.kind === 'reschedule') {
      if (!when) return toast.error('Choose a new date and time')
      const start = new Date(when)
      const minutes = appointmentMinutes(appointment)
      run(
        () =>
          cpApi.patch(url(URLS.appointment.update), {
            scheduledAt: start.toISOString(),
            ...(minutes && { endsAt: new Date(start.getTime() + minutes * 60000).toISOString() }),
          }),
        'Appointment rescheduled',
      )
    } else {
      run(
        () => cpApi.delete(url(URLS.appointment.cancel)),
        'Appointment deleted',
        onDeleted ?? onChanged,
      )
    }
  }

  const button = 'px-3 py-1.5 rounded-lg text-xs font-semibold'

  return (
    <div className="flex flex-wrap items-center gap-2">
      {NEXT_STATUSES[appointment.status]?.map((status) => (
        <button
          key={status}
          onClick={() => setPending({ kind: 'status', status })}
          className={
            status === 'CANCELLED'
              ? `${button} text-red-400 hover:bg-red-500/10`
              : `${button} bg-neutral-800 text-white hover:bg-neutral-700`
          }
        >
          {STATUS_ACTION_LABEL[status]}
        </button>
      ))}
      {isOpenAppointment(appointment) && (
        <button
          onClick={() => {
            setWhen(toLocalInput(appointment.scheduledAt))
            setPending({ kind: 'reschedule' })
          }}
          className={`${button} border border-neutral-700 text-white hover:bg-neutral-800`}
        >
          Reschedule
        </button>
      )}
      {isCpManager(role) && (
        <button
          onClick={() => setPending({ kind: 'delete' })}
          className={`${button} text-neutral-500 hover:text-red-400`}
        >
          Delete
        </button>
      )}

      <CpConfirmDialog
        open={!!pending}
        busy={busy}
        danger={
          pending?.kind === 'delete' ||
          (pending?.kind === 'status' && pending.status === 'CANCELLED')
        }
        title={
          pending?.kind === 'reschedule'
            ? 'Reschedule appointment'
            : pending?.kind === 'delete'
              ? 'Delete appointment'
              : 'Update appointment'
        }
        confirmLabel={
          pending?.kind === 'reschedule'
            ? 'Save new time'
            : pending?.kind === 'delete'
              ? 'Delete'
              : 'Confirm'
        }
        onConfirm={confirmPending}
        onClose={() => setPending(null)}
      >
        {pending?.kind === 'status' && (
          <p>
            {STATUS_ACTION_LABEL[pending.status]} “{appointment.title}”? A closed appointment
            can&apos;t be reopened.
          </p>
        )}
        {pending?.kind === 'delete' && (
          <p>Delete “{appointment.title}”? It will be cancelled and removed from the list.</p>
        )}
        {pending?.kind === 'reschedule' && (
          <label className="block space-y-1">
            <span className="font-semibold">New date and time</span>
            <input
              type="datetime-local"
              value={when}
              onChange={(e) => setWhen(e.target.value)}
              className="w-full p-2.5 rounded-lg bg-[#1A1A1A] border border-[#333333] text-white outline-none"
            />
          </label>
        )}
      </CpConfirmDialog>
    </div>
  )
}
