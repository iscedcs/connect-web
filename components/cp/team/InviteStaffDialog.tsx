'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import Link from 'next/link'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import { Dialog } from '@/components/cp/shared/Dialog'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  onInvited: () => void
}

const EMPTY = { email: '', name: '', jobTitle: '', department: '' }
const FIELD =
  'w-full px-3.5 py-2.5 text-xs rounded-xl bg-[#1F1F1F] border border-[#2B2B2B] text-white outline-none focus:border-neutral-500'

export function InviteStaffDialog({ open, onOpenChange, onInvited }: Props) {
  const [form, setForm] = useState(EMPTY)
  const [submitting, setSubmitting] = useState(false)
  const [limitMessage, setLimitMessage] = useState<string | null>(null)

  const set = (key: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }))

  function close(next: boolean) {
    if (!next) {
      setForm(EMPTY)
      setLimitMessage(null)
    }
    onOpenChange(next)
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const email = form.email.trim()
    if (!email) return
    setSubmitting(true)
    setLimitMessage(null)
    try {
      const body: Record<string, string> = { email }
      if (form.name.trim()) body.name = form.name.trim()
      if (form.jobTitle.trim()) body.jobTitle = form.jobTitle.trim()
      if (form.department.trim()) body.department = form.department.trim()
      await cpApi.post(URLS.staffs.invite, body)
      toast.success(`Invitation sent to ${email}`)
      close(false)
      onInvited()
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to send invitation'
      if (/plan limit/i.test(message)) setLimitMessage(message)
      else toast.error(message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={close} title="Add team member">
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-neutral-300 mb-1">Email address *</label>
          <input type="email" required value={form.email} onChange={set('email')} placeholder="colleague@company.com" className={FIELD} />
        </div>
        <div>
          <label className="block text-xs font-semibold text-neutral-300 mb-1">Full name</label>
          <input type="text" value={form.name} onChange={set('name')} className={FIELD} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-neutral-300 mb-1">Job title</label>
            <input type="text" value={form.jobTitle} onChange={set('jobTitle')} className={FIELD} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-300 mb-1">Department</label>
            <input type="text" value={form.department} onChange={set('department')} className={FIELD} />
          </div>
        </div>
        <p className="text-[11px] text-neutral-500">
          New members join as Member. You can make them an Admin from the team list once they accept.
        </p>

        {limitMessage && (
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-400">
            {limitMessage}{' '}
            <Link href="/cp/org/subscription" className="underline font-semibold">
              Upgrade plan
            </Link>
          </div>
        )}

        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={() => close(false)} className="px-4 py-2 text-xs font-semibold rounded-xl bg-[#1F1F1F] text-neutral-400 hover:text-white">
            Cancel
          </button>
          <button type="submit" disabled={submitting || !form.email.trim()} className="px-5 py-2 text-xs font-bold rounded-xl bg-white text-black hover:bg-neutral-200 disabled:opacity-50">
            {submitting ? 'Sending...' : 'Send invitation'}
          </button>
        </div>
      </form>
    </Dialog>
  )
}
