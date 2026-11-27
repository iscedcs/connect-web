'use client'

import { useState } from 'react'
import Link from 'next/link'
import { CalendarDays, Plus } from 'lucide-react'
import { URLS } from '@/lib/const'
import { isCpManager } from '@/lib/cp-nav'
import { appointmentMinutes, formatDateTime, splitAppointments } from '@/lib/cp-appointments'
import { usePagedList } from '@/hooks/cp/usePagedList'
import { useCpWorkspaceStore } from '@/stores/cp-workspace.store'
import { CpPageHeader } from '@/components/cp/shared/CpPageHeader'
import { CpListState } from '@/components/cp/shared/CpListState'
import { CpEmptyState } from '@/components/cp/shared/CpEmptyState'
import { CpStatusBadge } from '@/components/cp/shared/CpStatusBadge'
import { AppointmentActions } from '@/components/cp/appointments/AppointmentActions'
import { NewAppointmentDialog } from '@/components/cp/appointments/NewAppointmentDialog'
import type { CpAppointment } from '@/lib/types/cp'

export default function AppointmentsPage() {
  const { workspaceSlug, role } = useCpWorkspaceStore()
  const manager = isCpManager(role)
  const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming')
  const [creating, setCreating] = useState(false)

  // Owners and admins see the workspace; staff see only their own.
  const url = manager
    ? URLS.appointment.all
    : role === 'STAFF'
      ? URLS.appointment.assigned
      : null
  const list = usePagedList<CpAppointment>(url, { limit: 50 })
  const groups = splitAppointments(list.items)
  const shown = groups[tab]

  if (role === 'CLIENT') {
    return (
      <div className="p-4 lg:p-8 max-w-2xl mx-auto">
        <CpEmptyState
          icon={<CalendarDays size={28} />}
          title="Not available yet"
          description="Booking for clients is still being built."
        />
      </div>
    )
  }

  return (
    <div className="p-4 lg:p-8 max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <CpPageHeader
          title="Appointments"
          subtitle={manager ? 'Everything booked in this workspace' : 'Appointments assigned to you'}
        />
        <div className="flex items-center gap-2">
          {workspaceSlug && (
            <Link
              href={`/public/${workspaceSlug}/book`}
              target="_blank"
              className="px-4 py-2 text-xs font-semibold rounded-xl border border-neutral-700 text-white hover:bg-neutral-800"
            >
              Public booking page
            </Link>
          )}
          <button
            onClick={() => setCreating(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl bg-white text-black hover:bg-neutral-200"
          >
            <Plus size={15} />
            New appointment
          </button>
        </div>
      </div>

      <div className="flex gap-1.5">
        {(['upcoming', 'past'] as const).map((value) => (
          <button
            key={value}
            onClick={() => setTab(value)}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold capitalize ${
              tab === value
                ? 'bg-white text-black'
                : 'text-neutral-400 border border-[#222222] hover:text-white'
            }`}
          >
            {value}
            {!list.loading && !list.error && ` (${groups[value].length})`}
          </button>
        ))}
      </div>

      <CpListState
        loading={list.loading}
        error={list.error}
        isEmpty={shown.length === 0 && !list.hasNext}
        onRetry={list.reload}
        hasNext={list.hasNext}
        loadingMore={list.loadingMore}
        onLoadMore={list.loadMore}
        empty={
          <CpEmptyState
            icon={<CalendarDays size={28} />}
            title={tab === 'upcoming' ? 'Nothing coming up' : 'No past appointments'}
            description={
              tab === 'upcoming'
                ? 'Create one, or share your public booking page.'
                : 'Finished and cancelled appointments appear here.'
            }
          />
        }
      >
        {shown.map((appointment) => {
          const minutes = appointmentMinutes(appointment)
          const who = appointment.client?.name ?? appointment.lead?.name
          return (
            <div
              key={appointment.id}
              className="p-4 rounded-xl bg-[#141414] border border-[#222222] space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <Link
                    href={`/cp/${workspaceSlug}/appointments/${appointment.id}`}
                    className="text-sm font-bold text-white hover:underline"
                  >
                    {appointment.title}
                  </Link>
                  <p className="text-[11px] text-neutral-400 mt-0.5">
                    {formatDateTime(appointment.scheduledAt)}
                    {minutes && ` · ${minutes} min`}
                  </p>
                  <p className="text-[11px] text-neutral-500">
                    {[who, manager ? (appointment.staff?.name ?? 'Unassigned') : null]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>
                <CpStatusBadge status={appointment.status} />
              </div>
              <AppointmentActions appointment={appointment} onChanged={list.reload} />
            </div>
          )
        })}
      </CpListState>

      <NewAppointmentDialog
        open={creating}
        onClose={() => setCreating(false)}
        onCreated={list.reload}
      />
    </div>
  )
}
