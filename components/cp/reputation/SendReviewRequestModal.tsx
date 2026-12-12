'use client'

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Send } from 'lucide-react'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import { Dialog } from '@/components/cp/shared/Dialog'
import type {
  CpClient,
  CpLead,
  CpReputationSource,
  CpReviewRequestChannel,
} from '@/lib/types/cp'
import {
  extractArray,
  REVIEW_REQUEST_CHANNELS,
} from './reputation-constants'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  sources: CpReputationSource[]
  onSent: () => void
}

export function SendReviewRequestModal({
  open,
  onOpenChange,
  sources,
  onSent,
}: Props) {
  const [channel, setChannel] = useState<CpReviewRequestChannel>('EMAIL')
  const [sourceId, setSourceId] = useState('')
  const [recipientType, setRecipientType] = useState<
    'LEAD' | 'CLIENT' | 'MANUAL'
  >('CLIENT')
  const [leads, setLeads] = useState<CpLead[]>([])
  const [clients, setClients] = useState<CpClient[]>([])
  const [selectedLeadId, setSelectedLeadId] = useState('')
  const [selectedClientId, setSelectedClientId] = useState('')
  const [recipient, setRecipient] = useState('')
  const [subject, setSubject] = useState('How was your recent experience with us?')
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)

  useEffect(() => {
    if (!open) return
    setSourceId(sources.find((s) => s.isActive)?.id ?? sources[0]?.id ?? '')
    setSelectedLeadId('')
    setSelectedClientId('')
    setRecipient('')
    setMessage('')

    Promise.all([
      cpApi.get(URLS.leads.all).catch(() => null),
      cpApi.get(URLS.clients.all).catch(() => null),
    ]).then(([leadsRes, clientsRes]) => {
      if (leadsRes) setLeads(extractArray<CpLead>(leadsRes.data, ['leads', 'data']))
      if (clientsRes) {
        setClients(extractArray<CpClient>(clientsRes.data, ['clients', 'data']))
      }
    })
  }, [open, sources])

  function handleSelectLead(id: string) {
    setSelectedLeadId(id)
    const found = leads.find((l) => l.id === id)
    if (found) {
      setRecipient(
        channel === 'EMAIL' ? found.email || '' : found.phone || '',
      )
    }
  }

  function handleSelectClient(id: string) {
    setSelectedClientId(id)
    const found = clients.find((c) => c.id === id)
    if (found) {
      setRecipient(
        channel === 'EMAIL' ? found.email || '' : found.phone || '',
      )
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    const payload: Record<string, unknown> = {
      channel,
      sourceId: sourceId || undefined,
      recipient: recipient.trim() || undefined,
      ...(recipientType === 'LEAD' && selectedLeadId
        ? { leadId: selectedLeadId }
        : {}),
      ...(recipientType === 'CLIENT' && selectedClientId
        ? { clientId: selectedClientId }
        : {}),
      ...(channel === 'EMAIL' && subject.trim() ? { subject: subject.trim() } : {}),
      ...(message.trim() ? { message: message.trim() } : {}),
    }

    if (!payload.recipient && !payload.leadId && !payload.clientId) {
      toast.error('Choose a contact or enter an email/phone recipient')
      return
    }

    setSending(true)
    try {
      await cpApi.post(URLS.reputation.requests, payload)
      toast.success(`Review invite sent via ${channel}`)
      onOpenChange(false)
      onSent()
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to send review request',
      )
    } finally {
      setSending(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Send Review Invitation"
      description="Invite a customer or lead to leave a review via Email, SMS, or WhatsApp."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
              Channel
            </label>
            <div className="flex gap-1.5">
              {REVIEW_REQUEST_CHANNELS.map((ch) => (
                <button
                  key={ch.value}
                  type="button"
                  onClick={() => setChannel(ch.value)}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-semibold border ${
                    channel === ch.value
                      ? 'bg-[var(--cp-primary,#10B981)]/15 border-[var(--cp-primary,#10B981)] text-[#10B981]'
                      : 'bg-[var(--cp-surface-2,#1A1A1A)] border-[var(--cp-border,#222)] text-[var(--cp-text-2,#999)]'
                  }`}
                >
                  {ch.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
              Review Link Source
            </label>
            <select
              value={sourceId}
              onChange={(e) => setSourceId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-white"
            >
              <option value="">-- First active source --</option>
              {sources.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.displayName} ({s.provider})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex gap-1.5">
          {(
            [
              { id: 'CLIENT', label: 'Client' },
              { id: 'LEAD', label: 'Lead' },
              { id: 'MANUAL', label: 'Manual Contact' },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setRecipientType(m.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                recipientType === m.id
                  ? 'bg-neutral-800 border-neutral-600 text-white'
                  : 'bg-[var(--cp-surface-2,#1A1A1A)] border-[var(--cp-border,#222)] text-[var(--cp-text-3,#888)]'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {recipientType === 'CLIENT' && (
          <select
            value={selectedClientId}
            onChange={(e) => handleSelectClient(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-white"
          >
            <option value="">-- Choose client --</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({channel === 'EMAIL' ? c.email || 'no email' : c.phone || 'no phone'})
              </option>
            ))}
          </select>
        )}

        {recipientType === 'LEAD' && (
          <select
            value={selectedLeadId}
            onChange={(e) => handleSelectLead(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-white"
          >
            <option value="">-- Choose lead --</option>
            {leads.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name} ({channel === 'EMAIL' ? l.email || 'no email' : l.phone || 'no phone'})
              </option>
            ))}
          </select>
        )}

        <div>
          <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
            {channel === 'EMAIL' ? 'Recipient Email' : 'Recipient Phone (E.164)'}
          </label>
          <input
            type={channel === 'EMAIL' ? 'email' : 'text'}
            value={recipient}
            onChange={(e) => setRecipient(e.target.value)}
            placeholder={
              channel === 'EMAIL' ? 'client@company.com' : '+2348012345678'
            }
            className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-sm text-white"
          />
        </div>

        {channel === 'EMAIL' && (
          <div>
            <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
              Email Subject
            </label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-white"
            />
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
            Custom Message (optional — review link is included automatically)
          </label>
          <textarea
            rows={3}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Hi there! Thank you for choosing us. Mind sharing a quick 30-second review?"
            className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-white resize-none"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-[var(--cp-border,#222)]">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="px-4 py-2 rounded-lg text-xs font-medium text-[var(--cp-text-2,#AAA)] hover:bg-[var(--cp-surface-2,#1A1A1A)]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={sending}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--cp-primary,#10B981)] text-white text-xs font-semibold disabled:opacity-50"
          >
            <Send size={13} />
            {sending ? 'Sending...' : 'Send Invite'}
          </button>
        </div>
      </form>
    </Dialog>
  )
}
