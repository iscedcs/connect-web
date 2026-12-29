'use client'

import { useState } from 'react'
import { useParams } from 'next/navigation'
import { toast } from 'sonner'
import {
  AlertTriangle,
  Check,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  ShieldAlert,
  Trash2,
} from 'lucide-react'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import { CpPageHeader } from '@/components/cp/shared/CpPageHeader'

const DELETE_CONFIRMATION_TEXT = 'DELETE MY ACCOUNT'

export default function AccountSecurityPage() {
  const params = useParams()
  const slug = (params?.workspaceSlug || params?.slug || '') as string

  // Change password state
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showCurrent, setShowCurrent] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [savingPassword, setSavingPassword] = useState(false)
  const [passwordError, setPasswordError] = useState('')
  const [passwordSuccess, setPasswordSuccess] = useState(false)

  // Delete account state
  const [deleteStep, setDeleteStep] = useState<
    'idle' | 'confirm' | 'deleting' | 'done'
  >('idle')
  const [deleteConfirmInput, setDeleteConfirmInput] = useState('')
  const [deleteError, setDeleteError] = useState('')

  const hasMinLength = newPassword.length >= 8
  const matchesConfirm =
    newPassword.length > 0 && newPassword === confirmPassword
  const differsFromCurrent =
    newPassword.length > 0 && newPassword !== currentPassword
  const canSubmitPassword =
    currentPassword.length > 0 &&
    hasMinLength &&
    matchesConfirm &&
    differsFromCurrent &&
    !savingPassword

  const canDeleteAccount = deleteConfirmInput === DELETE_CONFIRMATION_TEXT

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault()
    if (!canSubmitPassword) return

    setSavingPassword(true)
    setPasswordError('')
    setPasswordSuccess(false)

    try {
      await cpApi.post(URLS.account.change_password, {
        currentPassword,
        newPassword,
      })
      toast.success('Password updated successfully')
      setPasswordSuccess(true)
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Failed to change password. Check your current password and try again.'
      setPasswordError(msg)
      toast.error(msg)
    } finally {
      setSavingPassword(false)
    }
  }

  async function handleDeleteAccount() {
    if (!canDeleteAccount || deleteStep === 'deleting') return

    setDeleteStep('deleting')
    setDeleteError('')

    try {
      await cpApi.delete(URLS.account.delete_account)
      setDeleteStep('done')
      toast.success('Your business account has been deleted')
      setTimeout(() => {
        window.location.href = '/auth/logout'
      }, 1500)
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Failed to delete business account. Please try again.'
      setDeleteError(msg)
      toast.error(msg)
      setDeleteStep('confirm')
    }
  }

  if (deleteStep === 'done') {
    return (
      <div className="mx-auto max-w-2xl p-4 lg:p-8">
        <div className="rounded-2xl border border-red-500/30 bg-[#141414] p-8 text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-full bg-red-500/15 text-red-400 flex items-center justify-center">
            <Trash2 size={26} />
          </div>
          <h2 className="text-lg font-bold text-white">Account Deleted</h2>
          <p className="text-xs text-neutral-400 max-w-md mx-auto">
            Your business account and associated workspace data have been
            scheduled for permanent removal. Signing you out now...
          </p>
        </div>
      </div>
    )
  }

  const inputClass =
    'w-full rounded-xl border border-[#2B2B2B] bg-[#1F1F1F] px-3.5 py-2.5 pr-10 text-xs text-white outline-none focus:border-cp-primary disabled:opacity-50'

  return (
    <div className="mx-auto max-w-2xl space-y-6 p-4 lg:p-8">
      <CpPageHeader
        title="Password & Account Security"
        subtitle="Manage your ISCE / LYNCON sign-in credentials and business account lifecycle"
        backHref={`/cp/${slug}/settings`}
      />

      {/* Change Password Card */}
      <section className="rounded-2xl border border-[#222222] bg-[#141414] p-5 sm:p-6 space-y-5">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-cp-primary/15 text-cp-primary flex items-center justify-center shrink-0">
            <KeyRound size={20} />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white">Change Password</h2>
            <p className="text-xs text-neutral-400 mt-0.5">
              Update your ISCE Auth password used across LYNCON Plus and Connect.
            </p>
          </div>
        </div>

        <form onSubmit={handleChangePassword} className="space-y-4">
          <div>
            <label
              htmlFor="cp-current-password"
              className="mb-1 block text-xs font-semibold text-neutral-300"
            >
              Current Password
            </label>
            <div className="relative">
              <input
                id="cp-current-password"
                type={showCurrent ? 'text' : 'password'}
                required
                value={currentPassword}
                disabled={savingPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter current password"
                className={inputClass}
              />
              <button
                type="button"
                onClick={() => setShowCurrent((v) => !v)}
                aria-label={showCurrent ? 'Hide current password' : 'Show current password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white"
              >
                {showCurrent ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="cp-new-password"
              className="mb-1 block text-xs font-semibold text-neutral-300"
            >
              New Password
            </label>
            <div className="relative">
              <input
                id="cp-new-password"
                type={showNew ? 'text' : 'password'}
                required
                minLength={8}
                value={newPassword}
                disabled={savingPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 8 characters"
                className={inputClass}
              />
              <button
                type="button"
                onClick={() => setShowNew((v) => !v)}
                aria-label={showNew ? 'Hide new password' : 'Show new password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white"
              >
                {showNew ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="cp-confirm-password"
              className="mb-1 block text-xs font-semibold text-neutral-300"
            >
              Confirm New Password
            </label>
            <div className="relative">
              <input
                id="cp-confirm-password"
                type={showConfirm ? 'text' : 'password'}
                required
                minLength={8}
                value={confirmPassword}
                disabled={savingPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                className={inputClass}
              />
              <button
                type="button"
                onClick={() => setShowConfirm((v) => !v)}
                aria-label={
                  showConfirm ? 'Hide confirm password' : 'Show confirm password'
                }
                className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white"
              >
                {showConfirm ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
            {[
              { ok: hasMinLength, label: '8+ characters' },
              { ok: differsFromCurrent, label: 'Different from current' },
              { ok: matchesConfirm, label: 'Passwords match' },
            ].map((rule) => (
              <div
                key={rule.label}
                className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] ${
                  rule.ok
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                    : 'border-[#252525] bg-[#191919] text-neutral-500'
                }`}
              >
                <Check size={12} />
                <span>{rule.label}</span>
              </div>
            ))}
          </div>

          {passwordError && (
            <p className="rounded-lg border border-red-500/25 bg-red-500/10 px-3 py-2 text-xs text-red-300">
              {passwordError}
            </p>
          )}

          {passwordSuccess && (
            <p className="flex items-center gap-2 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
              <Check size={14} />
              Your password has been updated.
            </p>
          )}

          <button
            type="submit"
            disabled={!canSubmitPassword}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-cp-primary px-5 py-2.5 text-xs font-bold text-cp-on-primary hover:bg-[#0EA271] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {savingPassword && <Loader2 size={14} className="animate-spin" />}
            <span>{savingPassword ? 'Updating...' : 'Update Password'}</span>
          </button>
        </form>
      </section>

      {/* Danger Zone: Delete Business Account */}
      <section className="rounded-2xl border border-red-500/25 bg-[#141414] p-5 sm:p-6 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-red-500/15 text-red-400 flex items-center justify-center shrink-0">
            <ShieldAlert size={20} />
          </div>
          <div>
            <h2 className="text-sm font-bold text-red-400">
              Danger Zone — Delete Business Account
            </h2>
            <p className="text-xs text-neutral-400 mt-0.5 leading-relaxed">
              Permanently remove your ISCE / LYNCON account and archive workspaces
              you own. This action cannot be undone.
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-3.5 space-y-1.5 text-xs text-neutral-300">
          <p className="font-semibold text-red-300 inline-flex items-center gap-1.5">
            <AlertTriangle size={14} />
            Before you continue:
          </p>
          <ul className="list-disc pl-5 space-y-1 text-[11px] text-neutral-400">
            <li>Workspaces owned exclusively by you will be archived.</li>
            <li>Your personal profile, contacts, and NFC device bindings will be deactivated.</li>
            <li>You will be logged out across active sessions immediately.</li>
          </ul>
        </div>

        {deleteStep === 'idle' && (
          <button
            type="button"
            onClick={() => {
              setDeleteConfirmInput('')
              setDeleteError('')
              setDeleteStep('confirm')
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-red-500/35 bg-red-500/10 px-4 py-2.5 text-xs font-semibold text-red-400 hover:bg-red-500/20 transition-colors"
          >
            <Trash2 size={14} />
            <span>Delete Business Account</span>
          </button>
        )}

        {(deleteStep === 'confirm' || deleteStep === 'deleting') && (
          <div className="space-y-3 rounded-xl border border-red-500/30 bg-[#1A1212] p-4">
            <p className="text-xs text-neutral-300">
              Type{' '}
              <span className="font-mono font-bold text-red-300">
                {DELETE_CONFIRMATION_TEXT}
              </span>{' '}
              below to confirm permanent deletion:
            </p>
            <input
              type="text"
              value={deleteConfirmInput}
              disabled={deleteStep === 'deleting'}
              onChange={(e) => setDeleteConfirmInput(e.target.value)}
              placeholder={DELETE_CONFIRMATION_TEXT}
              className="w-full rounded-xl border border-red-500/30 bg-[#141414] px-3.5 py-2.5 text-xs font-mono text-white outline-none focus:border-red-400 disabled:opacity-50"
            />

            {deleteError && (
              <p className="rounded-lg border border-red-500/30 bg-red-500/15 px-3 py-2 text-xs text-red-300">
                {deleteError}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                disabled={deleteStep === 'deleting'}
                onClick={() => {
                  setDeleteStep('idle')
                  setDeleteConfirmInput('')
                  setDeleteError('')
                }}
                className="rounded-xl border border-[#2B2B2B] bg-[#1F1F1F] px-4 py-2 text-xs font-semibold text-neutral-300 hover:bg-[#2A2A2A] disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!canDeleteAccount || deleteStep === 'deleting'}
                onClick={handleDeleteAccount}
                className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-500 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                {deleteStep === 'deleting' && (
                  <Loader2 size={14} className="animate-spin" />
                )}
                <span>
                  {deleteStep === 'deleting'
                    ? 'Deleting Account...'
                    : 'Permanently Delete Account'}
                </span>
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
