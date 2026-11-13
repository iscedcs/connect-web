'use client'

import { Suspense, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { Loader2, MailCheck, ShieldAlert } from 'lucide-react'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import { getInviteSignUpUrl } from '@/lib/client-auth-urls'
import type { CpInvitePreview } from '@/lib/types/cp'

type State =
  | { kind: 'loading' }
  | { kind: 'invalid' }
  | { kind: 'ready'; invite: CpInvitePreview }

const ROLE_LABEL: Record<string, string> = {
  STAFF: 'a team member',
  WORKSPACE_ADMIN: 'an admin',
  CLIENT: 'a client',
}

function InviteLanding() {
  const token = useSearchParams().get('token')
  const [state, setState] = useState<State>({ kind: 'loading' })

  useEffect(() => {
    if (!token) {
      setState({ kind: 'invalid' })
      return
    }
    let cancelled = false
    cpApi
      .post<CpInvitePreview>(URLS.invites.preview, { token })
      .then((res) => !cancelled && setState({ kind: 'ready', invite: res.data }))
      .catch(() => !cancelled && setState({ kind: 'invalid' }))
    return () => {
      cancelled = true
    }
  }, [token])

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-md p-6 sm:p-8 rounded-3xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] space-y-6 shadow-2xl">
        {state.kind === 'loading' && (
          <div className="flex flex-col items-center gap-3 py-8 text-[var(--cp-text-2,#888)]">
            <Loader2 className="animate-spin" size={28} />
            <p className="text-xs">Checking your invitation...</p>
          </div>
        )}

        {state.kind === 'invalid' && (
          <div className="space-y-4 text-center py-4">
            <div className="mx-auto w-12 h-12 rounded-2xl bg-red-500/10 text-red-400 flex items-center justify-center">
              <ShieldAlert size={24} />
            </div>
            <h1 className="text-lg font-bold">This invitation can&apos;t be used</h1>
            <p className="text-xs text-[var(--cp-text-2,#888)] leading-relaxed">
              The link may have expired, been replaced by a newer invitation, or been
              withdrawn. Ask the person who invited you to send a new one.
            </p>
          </div>
        )}

        {state.kind === 'ready' && (
          <div className="space-y-5">
            <div className="w-12 h-12 rounded-2xl bg-[var(--cp-primary,#10B981)]/10 text-[var(--cp-primary,#10B981)] flex items-center justify-center">
              <MailCheck size={24} />
            </div>
            <div className="space-y-2">
              <h1 className="text-lg font-bold">
                Join {state.invite.workspaceName} on LYNCON Plus
              </h1>
              <p className="text-xs text-[var(--cp-text-2,#888)] leading-relaxed">
                {state.invite.inviterName} invited you to join as{' '}
                {ROLE_LABEL[state.invite.role] ?? 'a member'}. This invitation is for{' '}
                <strong className="text-[var(--cp-text-1,#FFF)]">{state.invite.email}</strong>.
              </p>
            </div>

            <a
              href={getInviteSignUpUrl(state.invite.email)}
              className="block w-full text-center py-3 px-4 rounded-xl bg-[var(--cp-primary,#10B981)] text-white text-xs font-bold hover:bg-[var(--cp-primary,#10B981)]/90 transition-all"
            >
              Continue
            </a>

            <p className="text-[11px] text-[var(--cp-text-3,#666)] leading-relaxed">
              New to LYNCON? You&apos;ll create a free personal account first. Already have
              one? You&apos;ll be asked to sign in. Either way you&apos;ll then accept this
              invitation from your dashboard.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

export default function InviteLandingPage() {
  return (
    <Suspense fallback={null}>
      <InviteLanding />
    </Suspense>
  )
}
