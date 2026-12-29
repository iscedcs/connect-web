'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { CheckCircle2, MailX, XCircle } from 'lucide-react'
import { URLS } from '@/lib/const'

interface UnsubscribeResponse {
  ok: boolean
  unsubscribed: boolean
  email?: string
  workspaceId?: string
  message?: string
}

export default function PublicUnsubscribePage() {
  const params = useParams()
  const token = (params?.token || '') as string

  const [loading, setLoading] = useState(true)
  const [result, setResult] = useState<UnsubscribeResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [reason, setReason] = useState('')
  const [savingReason, setSavingReason] = useState(false)
  const [reasonSaved, setReasonSaved] = useState(false)

  useEffect(() => {
    if (!token) {
      setError('Invalid unsubscribe link.')
      setLoading(false)
      return
    }

    const endpoint = URLS.campaigns.public_unsubscribe.replace(
      '{token}',
      encodeURIComponent(token),
    )

    fetch(endpoint, { method: 'GET', cache: 'no-store' })
      .then(async (res) => {
        const data = (await res.json().catch(() => ({}))) as UnsubscribeResponse
        if (!res.ok) {
          throw new Error(data.message || 'Invalid or expired unsubscribe token.')
        }
        setResult(data)
      })
      .catch((err: unknown) => {
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to verify unsubscribe link.',
        )
      })
      .finally(() => setLoading(false))
  }, [token])

  async function handleSubmitReason(e: React.FormEvent) {
    e.preventDefault()
    if (!token || !reason.trim()) return
    setSavingReason(true)
    try {
      const endpoint = `${URLS.campaigns.public_unsubscribe.replace(
        '{token}',
        encodeURIComponent(token),
      )}?reason=${encodeURIComponent(reason.trim())}`
      const res = await fetch(endpoint, { method: 'GET', cache: 'no-store' })
      if (res.ok) {
        setReasonSaved(true)
      }
    } finally {
      setSavingReason(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#0D0D0D] text-white flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl bg-[#141414] border border-[#222] p-6 sm:p-8 space-y-5 text-center">
        {loading ? (
          <div className="space-y-3 py-6">
            <MailX size={32} className="mx-auto text-cp-primary animate-pulse" />
            <p className="text-sm text-neutral-300">
              Processing your unsubscribe request...
            </p>
          </div>
        ) : error ? (
          <div className="space-y-3 py-4">
            <XCircle size={36} className="mx-auto text-red-400" />
            <h1 className="text-lg font-bold">Unsubscribe Failed</h1>
            <p className="text-xs text-neutral-400 leading-relaxed">{error}</p>
          </div>
        ) : (
          <div className="space-y-4">
            <CheckCircle2 size={38} className="mx-auto text-cp-success" />
            <div className="space-y-1.5">
              <h1 className="text-lg font-bold">You&apos;ve been unsubscribed</h1>
              <p className="text-xs text-neutral-400 leading-relaxed">
                {result?.email ? (
                  <>
                    <span className="text-white font-semibold">
                      {result.email}
                    </span>{' '}
                    has been removed from future marketing email campaigns from
                    this workspace.
                  </>
                ) : (
                  'Your email address has been removed from future marketing email campaigns from this workspace.'
                )}
              </p>
            </div>

            {reasonSaved ? (
              <p className="text-xs text-cp-primary font-medium pt-2">
                Thank you for sharing your feedback.
              </p>
            ) : (
              <form
                onSubmit={handleSubmitReason}
                className="space-y-2.5 pt-3 border-t border-[#222] text-left"
              >
                <label className="block text-[11px] font-medium text-neutral-400">
                  Optional feedback (helps improve email relevance)
                </label>
                <input
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Too many emails, not relevant, etc."
                  maxLength={200}
                  className="w-full px-3 py-2 rounded-lg bg-[#1A1A1A] border border-[#222] text-xs text-white focus:outline-none focus:border-cp-primary"
                />
                <button
                  type="submit"
                  disabled={savingReason || !reason.trim()}
                  className="w-full py-2 rounded-lg bg-cp-primary hover:opacity-90 text-cp-on-primary text-xs font-semibold disabled:opacity-40"
                >
                  {savingReason ? 'Submitting...' : 'Submit Feedback'}
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
