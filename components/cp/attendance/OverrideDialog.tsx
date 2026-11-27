'use client'

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import { toLocalInput } from '@/lib/cp-appointments'
import { CpConfirmDialog } from '@/components/cp/shared/CpConfirmDialog'
import type { CpAttendanceRecord } from '@/lib/types/cp'

interface Props {
  record: CpAttendanceRecord | null
  onClose: () => void
  onSaved: () => void
}

/** Owner/admin correction of a shift. The API requires a reason. */
export function OverrideDialog({ record, onClose, onSaved }: Props) {
  const [checkIn, setCheckIn] = useState('')
  const [checkOut, setCheckOut] = useState('')
  const [reason, setReason] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setCheckIn(toLocalInput(record?.checkIn))
    setCheckOut(toLocalInput(record?.checkOut))
    setReason('')
  }, [record])

  async function save() {
    if (!record) return
    if (!checkIn) return toast.error('Add the check-in time')
    if (!reason.trim()) return toast.error('Give a reason for the correction')
    if (checkOut && new Date(checkOut) <= new Date(checkIn)) {
      return toast.error('Check-out must be after check-in')
    }
    setSaving(true)
    try {
      await cpApi.patch(URLS.attendance.update.replace('{recordId}', record.id), {
        checkIn: new Date(checkIn).toISOString(),
        ...(checkOut && { checkOut: new Date(checkOut).toISOString() }),
        overrideReason: reason.trim(),
      })
      toast.success('Record corrected')
      onClose()
      onSaved()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not correct the record')
    } finally {
      setSaving(false)
    }
  }

  const input =
    'w-full p-2.5 rounded-lg bg-[#1A1A1A] border border-[#333333] text-white outline-none focus:border-neutral-500'

  return (
    <CpConfirmDialog
      open={!!record}
      title="Correct shift"
      confirmLabel="Save correction"
      busy={saving}
      onConfirm={save}
      onClose={onClose}
    >
      <p>
        Change the times for <strong className="text-white">{record?.staff?.name}</strong>.
      </p>
      <label className="block space-y-1">
        <span className="font-semibold">Check-in</span>
        <input type="datetime-local" value={checkIn} onChange={(e) => setCheckIn(e.target.value)} className={input} />
      </label>
      <label className="block space-y-1">
        <span className="font-semibold">Check-out</span>
        <input type="datetime-local" value={checkOut} onChange={(e) => setCheckOut(e.target.value)} className={input} />
      </label>
      <label className="block space-y-1">
        <span className="font-semibold">Reason (required)</span>
        <textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} className={input} />
      </label>
    </CpConfirmDialog>
  )
}
