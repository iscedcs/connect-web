'use client'

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import { isCpManager } from '@/lib/cp-nav'
import { useCpWorkspaceStore } from '@/stores/cp-workspace.store'
import { Dialog } from '@/components/cp/shared/Dialog'
import type { CpClientOption, CpPaginated, CpStaffMember } from '@/lib/types/cp'

const LENGTHS = [15, 30, 45, 60, 90, 120]

const EMPTY = {
  title: '',
  when: '',
  minutes: 60,
  staffId: '',
  clientId: '',
  reason: '',
  notes: '',
}

interface Props {
  open: boolean
  onClose: () => void
  onCreated: () => void
}

export function NewAppointmentDialog({ open, onClose, onCreated }: Props) {
  const role = useCpWorkspaceStore((s) => s.role)
  const manager = isCpManager(role)
  const [form, setForm] = useState(EMPTY)
  const [team, setTeam] = useState<CpStaffMember[]>([])
  const [clients, setClients] = useState<CpClientOption[]>([])
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    const fail = (what: string) => (err: unknown) =>
      toast.error(err instanceof Error ? err.message : `Could not load ${what}`)
    // Staff pick from their own clients and always book for themselves.
    cpApi
      .get<CpPaginated<CpClientOption>>(manager ? URLS.clients.all : URLS.clients.assigned, {
        params: { limit: 100 },
      })
      .then((res) => setClients(res.data.data))
      .catch(fail('clients'))
    if (manager) {
      cpApi
        .get<CpPaginated<CpStaffMember>>(URLS.staffs.staff, {
          params: { limit: 100, status: 'ACTIVE' },
        })
        .then((res) => setTeam(res.data.data))
        .catch(fail('the team'))
    }
  }, [open, manager])

  const set = <K extends keyof typeof EMPTY>(key: K, value: (typeof EMPTY)[K]) =>
    setForm((current) => ({ ...current, [key]: value }))

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    const start = new Date(form.when)
    if (!form.title.trim() || Number.isNaN(start.getTime())) {
      return toast.error('Add a title, date and time')
    }
    setSaving(true)
    try {
      await cpApi.post(URLS.appointment.create, {
        title: form.title.trim(),
        scheduledAt: start.toISOString(),
        endsAt: new Date(start.getTime() + form.minutes * 60000).toISOString(),
        ...(form.staffId && { staffId: form.staffId }),
        ...(form.clientId && { clientId: form.clientId }),
        ...(form.reason.trim() && { reason: form.reason.trim() }),
        ...(form.notes.trim() && { notes: form.notes.trim() }),
      })
      toast.success('Appointment created')
      setForm(EMPTY)
      onClose()
      onCreated()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not create the appointment')
    } finally {
      setSaving(false)
    }
  }

  const input =
    'w-full p-2.5 text-xs rounded-lg bg-[#1A1A1A] border border-[#333333] text-white outline-none focus:border-neutral-500'
  const label = 'block text-xs font-semibold text-neutral-300 space-y-1'

  return (
    <Dialog open={open} onOpenChange={(o) => !o && !saving && onClose()} title="New appointment">
      <form onSubmit={submit} className="space-y-3">
        <label className={label}>
          <span>Title</span>
          <input
            required
            value={form.title}
            onChange={(e) => set('title', e.target.value)}
            className={input}
          />
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label className={`${label} sm:col-span-2`}>
            <span>Date and time</span>
            <input
              required
              type="datetime-local"
              value={form.when}
              onChange={(e) => set('when', e.target.value)}
              className={input}
            />
          </label>
          <label className={label}>
            <span>Length</span>
            <select
              value={form.minutes}
              onChange={(e) => set('minutes', Number(e.target.value))}
              className={input}
            >
              {LENGTHS.map((minutes) => (
                <option key={minutes} value={minutes}>
                  {minutes} min
                </option>
              ))}
            </select>
          </label>
        </div>
        {manager && (
          <label className={label}>
            <span>Team member</span>
            <select
              value={form.staffId}
              onChange={(e) => set('staffId', e.target.value)}
              className={input}
            >
              <option value="">Unassigned</option>
              {team.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className={label}>
          <span>Client (optional)</span>
          <select
            value={form.clientId}
            onChange={(e) => set('clientId', e.target.value)}
            className={input}
          >
            <option value="">No client</option>
            {clients.map((client) => (
              <option key={client.id} value={client.id}>
                {client.name}
              </option>
            ))}
          </select>
        </label>
        <label className={label}>
          <span>Reason (optional)</span>
          <input
            value={form.reason}
            onChange={(e) => set('reason', e.target.value)}
            className={input}
          />
        </label>
        <label className={label}>
          <span>Notes (optional)</span>
          <textarea
            rows={2}
            value={form.notes}
            onChange={(e) => set('notes', e.target.value)}
            className={input}
          />
        </label>
        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="px-4 py-2 text-xs font-semibold rounded-xl bg-[#1F1F1F] text-neutral-400 hover:text-white"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2 text-xs font-bold rounded-xl bg-white text-black hover:bg-neutral-200 disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Create'}
          </button>
        </div>
      </form>
    </Dialog>
  )
}
