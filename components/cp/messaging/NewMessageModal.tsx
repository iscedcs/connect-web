'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { toast } from 'sonner'
import { AlertTriangle, Send } from 'lucide-react'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import { Dialog } from '@/components/cp/shared/Dialog'
import type { CpChannelAccount, CpClient, CpLead } from '@/lib/types/cp'
import {
  extractArray,
  isQuotaExceededError,
} from './messaging-constants'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  workspaceSlug: string
  channels: CpChannelAccount[]
  onOpenChannelSettings: () => void
  onSent: (conversationId: string) => void
}

type RecipientMode = 'MANUAL' | 'LEAD' | 'CLIENT'

export function NewMessageModal({
  open,
  onOpenChange,
  workspaceSlug,
  channels,
  onOpenChannelSettings,
  onSent,
}: Props) {
  const [channel, setChannel] = useState<'SMS' | 'WHATSAPP'>('WHATSAPP')
  const [channelAccountId, setChannelAccountId] = useState('')
  const [recipientMode, setRecipientMode] = useState<RecipientMode>('LEAD')
  const [leads, setLeads] = useState<CpLead[]>([])
  const [clients, setClients] = useState<CpClient[]>([])
  const [selectedLeadId, setSelectedLeadId] = useState('')
  const [selectedClientId, setSelectedClientId] = useState('')
  const [phone, setPhone] = useState('')
  const [content, setContent] = useState('')
  const [templateName, setTemplateName] = useState('')
  const [templateLanguage, setTemplateLanguage] = useState('en_US')
  const [sending, setSending] = useState(false)
  const [quotaError, setQuotaError] = useState<string | null>(null)

  const activeAccounts = channels.filter(
    (c) => c.channel === channel && c.status === 'ACTIVE',
  )

  useEffect(() => {
    if (!open) return
    setQuotaError(null)
    Promise.all([
      cpApi.get(URLS.leads.all).catch(() => null),
      cpApi.get(URLS.clients.all).catch(() => null),
    ]).then(([leadsRes, clientsRes]) => {
      if (leadsRes) {
        setLeads(extractArray<CpLead>(leadsRes.data, ['leads', 'data']))
      }
      if (clientsRes) {
        setClients(extractArray<CpClient>(clientsRes.data, ['clients', 'data']))
      }
    })
  }, [open])

  useEffect(() => {
    const def = activeAccounts.find((a) => a.isDefault) ?? activeAccounts[0]
    setChannelAccountId(def?.id ?? '')
  }, [channel, channels, open])

  function handleSelectLead(id: string) {
    setSelectedLeadId(id)
    const found = leads.find((l) => l.id === id)
    if (found?.phone) setPhone(found.phone)
  }

  function handleSelectClient(id: string) {
    setSelectedClientId(id)
    const found = clients.find((c) => c.id === id)
    if (found?.phone) setPhone(found.phone)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!content.trim()) {
      toast.error('Message content is required')
      return
    }
    if (activeAccounts.length === 0) {
      toast.error(`Configure an active ${channel} channel first`)
      return
    }

    const payload: Record<string, unknown> = {
      channel,
      content: content.trim(),
    }
    if (channelAccountId) payload.channelAccountId = channelAccountId
    if (recipientMode === 'LEAD' && selectedLeadId) {
      payload.leadId = selectedLeadId
    }
    if (recipientMode === 'CLIENT' && selectedClientId) {
      payload.clientId = selectedClientId
    }
    if (phone.trim()) payload.to = phone.trim()
    if (channel === 'WHATSAPP' && templateName.trim()) {
      payload.templateName = templateName.trim()
      if (templateLanguage.trim()) {
        payload.templateLanguage = templateLanguage.trim()
      }
    }

    setSending(true)
    setQuotaError(null)
    try {
      const res = await cpApi.post<{ conversationId: string }>(
        URLS.messaging.send,
        payload,
      )
      toast.success(`${channel} message queued`)
      setContent('')
      setPhone('')
      setSelectedLeadId('')
      setSelectedClientId('')
      setTemplateName('')
      onOpenChange(false)
      onSent(res.data.conversationId)
    } catch (err: unknown) {
      if (isQuotaExceededError(err)) {
        setQuotaError(
          err instanceof Error
            ? err.message
            : 'Monthly allowance exhausted and credit balance is insufficient.',
        )
      } else {
        toast.error(
          err instanceof Error ? err.message : 'Failed to send message',
        )
      }
    } finally {
      setSending(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="New Outbound Message"
      description="Start an SMS or WhatsApp thread with a lead, client, or phone number."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {quotaError && (
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-2.5">
            <AlertTriangle size={16} className="text-amber-400 shrink-0 mt-0.5" />
            <div className="flex-1 space-y-1.5">
              <p className="text-xs font-medium text-amber-200">{quotaError}</p>
              <Link
                href={`/cp/${workspaceSlug}/campaigns?tab=metering`}
                onClick={() => onOpenChange(false)}
                className="inline-flex items-center px-2.5 py-1 rounded-md bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-[11px] font-semibold"
              >
                Manage Usage & Credits
              </Link>
            </div>
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1.5">
            Channel
          </label>
          <div className="grid grid-cols-2 gap-2">
            {(['WHATSAPP', 'SMS'] as const).map((ch) => (
              <button
                key={ch}
                type="button"
                onClick={() => setChannel(ch)}
                className={`py-2 px-3 rounded-lg border text-xs font-semibold transition-colors ${
                  channel === ch
                    ? 'bg-[var(--cp-primary,#10B981)]/15 border-[var(--cp-primary,#10B981)] text-[#10B981]'
                    : 'bg-[var(--cp-surface-2,#1A1A1A)] border-[var(--cp-border,#222)] text-[var(--cp-text-2,#999)]'
                }`}
              >
                {ch === 'WHATSAPP' ? 'WhatsApp' : 'SMS'}
              </button>
            ))}
          </div>
        </div>

        {activeAccounts.length === 0 ? (
          <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/25 flex items-center justify-between gap-2">
            <p className="text-xs text-red-300">
              No active {channel} channel account configured.
            </p>
            <button
              type="button"
              onClick={() => {
                onOpenChange(false)
                onOpenChannelSettings()
              }}
              className="px-2.5 py-1 rounded-md bg-red-500/20 text-red-200 text-[11px] font-semibold shrink-0"
            >
              Configure
            </button>
          </div>
        ) : (
          <div>
            <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
              Sending Account
            </label>
            <select
              value={channelAccountId}
              onChange={(e) => setChannelAccountId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-sm text-[var(--cp-text-1,#FFF)] focus:outline-none focus:border-[var(--cp-primary,#10B981)]"
            >
              {activeAccounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.displayName} {a.phoneNumber ? `(${a.phoneNumber})` : ''}
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1.5">
            Recipient Source
          </label>
          <div className="flex gap-1.5">
            {(
              [
                { id: 'LEAD', label: 'Lead' },
                { id: 'CLIENT', label: 'Client' },
                { id: 'MANUAL', label: 'Phone Number' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setRecipientMode(m.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                  recipientMode === m.id
                    ? 'bg-neutral-800 border-neutral-600 text-white'
                    : 'bg-[var(--cp-surface-2,#1A1A1A)] border-[var(--cp-border,#222)] text-[var(--cp-text-3,#888)]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {recipientMode === 'LEAD' && (
          <div>
            <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
              Select Lead
            </label>
            <select
              value={selectedLeadId}
              onChange={(e) => handleSelectLead(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-sm text-[var(--cp-text-1,#FFF)] focus:outline-none focus:border-[var(--cp-primary,#10B981)]"
            >
              <option value="">-- Choose a lead --</option>
              {leads.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name} {l.phone ? `(${l.phone})` : '(no phone)'}
                </option>
              ))}
            </select>
          </div>
        )}

        {recipientMode === 'CLIENT' && (
          <div>
            <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
              Select Client
            </label>
            <select
              value={selectedClientId}
              onChange={(e) => handleSelectClient(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-sm text-[var(--cp-text-1,#FFF)] focus:outline-none focus:border-[var(--cp-primary,#10B981)]"
            >
              <option value="">-- Choose a client --</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} {c.phone ? `(${c.phone})` : '(no phone)'}
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
            Recipient Phone {recipientMode === 'MANUAL' ? '*' : '(auto-filled or override)'}
          </label>
          <input
            type="text"
            required={recipientMode === 'MANUAL'}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+2348012345678"
            className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-sm text-[var(--cp-text-1,#FFF)] focus:outline-none focus:border-[var(--cp-primary,#10B981)]"
          />
        </div>

        {channel === 'WHATSAPP' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
                WhatsApp Template Name (optional)
              </label>
              <input
                type="text"
                value={templateName}
                onChange={(e) => setTemplateName(e.target.value)}
                placeholder="hello_world"
                className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-[var(--cp-text-1,#FFF)] focus:outline-none focus:border-[var(--cp-primary,#10B981)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
                Language
              </label>
              <input
                type="text"
                value={templateLanguage}
                onChange={(e) => setTemplateLanguage(e.target.value)}
                placeholder="en_US"
                className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-[var(--cp-text-1,#FFF)] focus:outline-none focus:border-[var(--cp-primary,#10B981)]"
              />
            </div>
          </div>
        )}

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)]">
              Message *
            </label>
            <span className="text-[10px] text-[var(--cp-text-3,#666)]">
              {content.length} chars
            </span>
          </div>
          <textarea
            required
            rows={4}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Write your message..."
            className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-sm text-[var(--cp-text-1,#FFF)] focus:outline-none focus:border-[var(--cp-primary,#10B981)] resize-none"
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--cp-border,#222)]">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="px-4 py-2 rounded-lg text-xs font-medium text-[var(--cp-text-2,#AAA)] hover:bg-[var(--cp-surface-2,#1A1A1A)]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={sending || activeAccounts.length === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--cp-primary,#10B981)] hover:opacity-90 text-white text-xs font-semibold disabled:opacity-50"
          >
            <Send size={13} />
            {sending ? 'Sending...' : 'Send Message'}
          </button>
        </div>
      </form>
    </Dialog>
  )
}
