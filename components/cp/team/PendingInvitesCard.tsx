'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { MailPlus } from 'lucide-react'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import type { CpStaffInvite } from '@/lib/types/cp'

interface Props {
  invites: CpStaffInvite[]
  loading: boolean
  error: string | null
  onChanged: () => void
  onRetry: () => void
}

type Kind = 'pending' | 'expired' | 'accepted' | 'declined'

const RECENT_MS = 30 * 24 * 60 * 60 * 1000

const BADGE: Record<Kind, { label: string; className: string }> = {
  pending: { label: 'Pending', className: 'bg-amber-500/15 text-amber-300' },
  accepted: { label: 'Accepted', className: 'bg-emerald-500/15 text-emerald-300' },
  declined: { label: 'Declined', className: 'bg-red-500/15 text-red-300' },
  expired: { label: 'Expired', className: 'bg-neutral-700/60 text-neutral-300' },
}

/** What to show for an invite, or null to hide it (revoked, or old history). */
function kindOf(invite: CpStaffInvite, now: number): Kind | null {
  // Client invitations share the table; they are not team invitations.
  if (invite.role === 'CLIENT') return null
  if (invite.status === 'PENDING') {
    if (new Date(invite.expiresAt).getTime() > now) return 'pending'
    return now - new Date(invite.expiresAt).getTime() <= RECENT_MS ? 'expired' : null
  }
  if (invite.status === 'ACCEPTED' || invite.status === 'DECLINED') {
    const at = new Date(invite.acceptedAt ?? invite.updatedAt ?? invite.createdAt).getTime()
    if (now - at > RECENT_MS) return null
    return invite.status === 'ACCEPTED' ? 'accepted' : 'declined'
  }
  return null
}

export function PendingInvitesCard({ invites, loading, error, onChanged, onRetry }: Props) {
  const [busyId, setBusyId] = useState<string | null>(null)
  const now = Date.now()
  const rows = invites
    .map((invite) => ({ invite, kind: kindOf(invite, now) }))
    .filter((row): row is { invite: CpStaffInvite; kind: Kind } => row.kind !== null)

  async function act(invite: CpStaffInvite, kind: 'resend' | 'revoke') {
    setBusyId(invite.id)
    try {
      if (kind === 'resend') {
        await cpApi.post(URLS.invites.resend.replace('{inviteId}', invite.id))
        toast.success(`Invitation sent to ${invite.email}`)
      } else {
        await cpApi.delete(URLS.invites.revoke.replace('{inviteId}', invite.id))
        toast.success('Invitation revoked')
      }
      onChanged()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Action failed')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="p-6 rounded-2xl bg-[#141414] border border-[#222222] space-y-4 h-fit">
      <div>
        <h2 className="text-lg font-bold text-white">Invitations</h2>
        <p className="text-xs text-neutral-400 mt-1 leading-relaxed">
          People you have invited. Invites expire after 7 days; accepted and declined ones
          stay here for 30 days.
        </p>
      </div>

      {loading ? (
        <div className="space-y-2">
          {[0, 1].map((i) => (
            <div key={i} className="h-14 rounded-xl bg-[#1F1F1F] animate-pulse" />
          ))}
        </div>
      ) : error ? (
        <div className="text-xs text-red-400 space-y-2">
          <p>{error}</p>
          <button onClick={onRetry} className="underline font-semibold">
            Retry
          </button>
        </div>
      ) : rows.length === 0 ? (
        <div className="flex items-center gap-3 text-xs text-neutral-500 py-2">
          <MailPlus size={16} />
          <span>No invitations yet.</span>
        </div>
      ) : (
        <ul className="space-y-2">
          {rows.map(({ invite, kind }) => (
            <li key={invite.id} className="p-3 rounded-xl bg-[#1F1F1F] border border-[#2B2B2B] space-y-2">
              <div className="min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-white truncate">{invite.email}</p>
                  <span
                    className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-semibold ${BADGE[kind].className}`}
                  >
                    {BADGE[kind].label}
                  </span>
                </div>
                <p className="text-[11px] text-neutral-500">
                  {kind === 'accepted' && invite.acceptedAt
                    ? `Joined ${new Date(invite.acceptedAt).toLocaleDateString()}`
                    : `Sent ${new Date(invite.createdAt).toLocaleDateString()} · ${
                        kind === 'expired' ? 'expired' : 'expires'
                      } ${new Date(invite.expiresAt).toLocaleDateString()}`}
                </p>
              </div>
              {kind !== 'accepted' && (
                <div className="flex gap-2">
                  <button
                    disabled={busyId === invite.id}
                    onClick={() => act(invite, 'resend')}
                    className="px-3 py-1 rounded-lg bg-neutral-800 text-white text-[11px] font-semibold hover:bg-neutral-700 disabled:opacity-50"
                  >
                    {kind === 'declined' ? 'Invite again' : 'Resend'}
                  </button>
                  {kind === 'pending' && (
                    <button
                      disabled={busyId === invite.id}
                      onClick={() => act(invite, 'revoke')}
                      className="px-3 py-1 rounded-lg text-red-400 text-[11px] font-semibold hover:bg-red-500/10 disabled:opacity-50"
                    >
                      Revoke
                    </button>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
