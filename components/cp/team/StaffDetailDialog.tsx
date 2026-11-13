'use client'

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import { Dialog } from '@/components/cp/shared/Dialog'
import type { CpStaffMember } from '@/lib/types/cp'

interface Props {
  staff: CpStaffMember | null
  canEdit: boolean
  onClose: () => void
  onSaved: () => void
}

const FIELD =
  'w-full px-3.5 py-2.5 text-xs rounded-xl bg-[#1F1F1F] border border-[#2B2B2B] text-white outline-none focus:border-neutral-500 disabled:opacity-60'

export function StaffDetailDialog({ staff, canEdit, onClose, onSaved }: Props) {
  const [form, setForm] = useState({ name: '', jobTitle: '', department: '', phone: '', bio: '' })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (staff) {
      setForm({
        name: staff.name ?? '',
        jobTitle: staff.jobTitle ?? '',
        department: staff.department ?? '',
        phone: staff.phone ?? '',
        bio: staff.bio ?? '',
      })
    }
  }, [staff])

  const set =
    (key: keyof typeof form) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [key]: e.target.value }))

  async function save(e: React.FormEvent) {
    e.preventDefault()
    if (!staff || !form.name.trim()) return
    setSaving(true)
    try {
      await cpApi.patch(URLS.staffs.update_staff.replace('{staffId}', staff.id), {
        name: form.name.trim(),
        jobTitle: form.jobTitle.trim(),
        department: form.department.trim(),
        phone: form.phone.trim(),
        bio: form.bio.trim(),
      })
      toast.success('Profile updated')
      onSaved()
      onClose()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update profile')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={!!staff} onOpenChange={(o) => !o && onClose()} title={staff?.name ?? 'Team member'}>
      {staff && (
        <form onSubmit={save} className="space-y-4">
          <p className="text-xs text-neutral-400">
            {staff.email ?? 'No email on file'}
            {staff.member.joinedAt && <> · Joined {new Date(staff.member.joinedAt).toLocaleDateString()}</>}
          </p>
          <div>
            <label className="block text-xs font-semibold text-neutral-300 mb-1">Full name *</label>
            <input required disabled={!canEdit} value={form.name} onChange={set('name')} className={FIELD} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-neutral-300 mb-1">Job title</label>
              <input disabled={!canEdit} value={form.jobTitle} onChange={set('jobTitle')} className={FIELD} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-neutral-300 mb-1">Department</label>
              <input disabled={!canEdit} value={form.department} onChange={set('department')} className={FIELD} />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-300 mb-1">Phone</label>
            <input disabled={!canEdit} value={form.phone} onChange={set('phone')} className={FIELD} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-300 mb-1">Bio</label>
            <textarea disabled={!canEdit} rows={3} value={form.bio} onChange={set('bio')} className={FIELD} />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="px-4 py-2 text-xs font-semibold rounded-xl bg-[#1F1F1F] text-neutral-400 hover:text-white">
              {canEdit ? 'Cancel' : 'Close'}
            </button>
            {canEdit && (
              <button type="submit" disabled={saving || !form.name.trim()} className="px-5 py-2 text-xs font-bold rounded-xl bg-white text-black hover:bg-neutral-200 disabled:opacity-50">
                {saving ? 'Saving...' : 'Save changes'}
              </button>
            )}
          </div>
        </form>
      )}
    </Dialog>
  )
}
