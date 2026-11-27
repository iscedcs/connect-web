'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { Clock, Play, Square } from 'lucide-react'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import type { CpAttendanceRecord } from '@/lib/types/cp'

interface Props {
  /** Today's record, if the staff member has clocked in. */
  today: CpAttendanceRecord | undefined
  loading: boolean
  onChanged: () => void
}

/** Staff self-service clock in / out. Location is not collected. */
export function ClockCard({ today, loading, onChanged }: Props) {
  const [busy, setBusy] = useState(false)
  const onShift = !!today && !today.checkOut
  const done = !!today?.checkOut
  const time = (iso: string) =>
    new Date(iso).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })

  async function toggle() {
    setBusy(true)
    try {
      await cpApi.post(onShift ? URLS.attendance.check_out : URLS.attendance.check_in, {})
      toast.success(onShift ? 'Clocked out' : 'Clocked in')
      onChanged()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Attendance action failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="p-5 rounded-2xl bg-[#141414] border border-[#222222] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <Clock size={26} className="text-[var(--cp-primary,#22C55E)]" />
        <div>
          <h2 className="text-sm font-bold text-white">
            {loading
              ? 'Checking today…'
              : onShift
                ? 'You are clocked in'
                : done
                  ? 'Done for today'
                  : 'Not clocked in'}
          </h2>
          <p className="text-[11px] text-neutral-400">
            {today
              ? `In at ${time(today.checkIn)}${today.checkOut ? ` · out at ${time(today.checkOut)}` : ''}`
              : 'Clock in when your shift starts.'}
          </p>
        </div>
      </div>
      {!done && (
        <button
          onClick={toggle}
          disabled={busy || loading}
          className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold disabled:opacity-50 ${
            onShift ? 'bg-red-500 text-white hover:bg-red-600' : 'bg-white text-black hover:bg-neutral-200'
          }`}
        >
          {onShift ? <Square size={14} /> : <Play size={14} />}
          {busy ? 'Working...' : onShift ? 'Clock out' : 'Clock in'}
        </button>
      )}
    </div>
  )
}
