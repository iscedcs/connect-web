'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import {
  CheckCircle2,
  Copy,
  Edit3,
  KeyRound,
  Plus,
  Radio,
  ShieldCheck,
  Trash2,
} from 'lucide-react'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import { Dialog } from '@/components/cp/shared/Dialog'
import { CpStatusBadge } from '@/components/cp/shared/CpStatusBadge'
import type {
  CpChannelAccount,
  CpChannelAccountStatus,
  CpChannelProvider,
} from '@/lib/types/cp'
import {
  CHANNEL_PROVIDER_META,
  MESSAGING_CHANNEL_META,
} from './messaging-constants'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  channels: CpChannelAccount[]
  canManage: boolean
  onSaved: () => void
}

interface ChannelFormState {
  provider: CpChannelProvider
  displayName: string
  phoneNumber: string
  senderId: string
  externalAccountId: string
  apiKey: string
  accessToken: string
  webhookSecret: string
  verifyToken: string
  termiiChannel: string
  isDefault: boolean
  status: CpChannelAccountStatus
}

const INITIAL_FORM: ChannelFormState = {
  provider: 'TERMII',
  displayName: '',
  phoneNumber: '',
  senderId: '',
  externalAccountId: '',
  apiKey: '',
  accessToken: '',
  webhookSecret: '',
  verifyToken: '',
  termiiChannel: 'generic',
  isDefault: false,
  status: 'ACTIVE',
}

export function ChannelSettingsModal({
  open,
  onOpenChange,
  channels,
  canManage,
  onSaved,
}: Props) {
  const [editing, setEditing] = useState<CpChannelAccount | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState<ChannelFormState>(INITIAL_FORM)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  function openCreate(provider: CpChannelProvider = 'TERMII') {
    setEditing(null)
    setForm({ ...INITIAL_FORM, provider })
    setShowForm(true)
  }

  function openEdit(account: CpChannelAccount) {
    setEditing(account)
    setForm({
      provider: account.provider,
      displayName: account.displayName || '',
      phoneNumber: account.phoneNumber || '',
      senderId: account.senderId || '',
      externalAccountId: account.externalAccountId || '',
      apiKey: '',
      accessToken: '',
      webhookSecret: '',
      verifyToken: account.verifyToken || '',
      termiiChannel: 'generic',
      isDefault: account.isDefault,
      status: account.status,
    })
    setShowForm(true)
  }

  function copyValue(value: string, label: string) {
    if (!value) return
    navigator.clipboard
      .writeText(value)
      .then(() => toast.success(`${label} copied`))
      .catch(() => toast.error(`Failed to copy ${label}`))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!canManage) return

    const providerMeta = CHANNEL_PROVIDER_META[form.provider]
    if (!form.displayName.trim()) {
      toast.error('Display name is required')
      return
    }

    if (!editing) {
      if (form.provider === 'TERMII' && !form.apiKey.trim()) {
        toast.error('Termii API Key is required')
        return
      }
      if (form.provider === 'META_WHATSAPP') {
        if (!form.accessToken.trim()) {
          toast.error('Meta Access Token is required')
          return
        }
        if (!form.externalAccountId.trim()) {
          toast.error('Meta Phone Number ID is required')
          return
        }
      }
    }

    setSaving(true)
    try {
      if (editing) {
        const payload: Record<string, unknown> = {
          displayName: form.displayName.trim(),
          phoneNumber: form.phoneNumber.trim() || undefined,
          isDefault: form.isDefault,
          status: form.status,
        }
        if (form.provider === 'TERMII') {
          if (form.senderId.trim()) payload.senderId = form.senderId.trim()
          if (form.termiiChannel.trim()) {
            payload.termiiChannel = form.termiiChannel.trim()
          }
          if (form.apiKey.trim()) payload.apiKey = form.apiKey.trim()
        } else {
          if (form.externalAccountId.trim()) {
            payload.externalAccountId = form.externalAccountId.trim()
          }
          if (form.verifyToken.trim()) payload.verifyToken = form.verifyToken.trim()
          if (form.accessToken.trim()) payload.accessToken = form.accessToken.trim()
        }
        if (form.webhookSecret.trim()) {
          payload.webhookSecret = form.webhookSecret.trim()
        }

        const url = URLS.messaging.channel_one.replace('{channelId}', editing.id)
        await cpApi.patch(url, payload)
        toast.success('Channel account updated')
      } else {
        const payload: Record<string, unknown> = {
          provider: form.provider,
          channel: providerMeta.channel,
          displayName: form.displayName.trim(),
          phoneNumber: form.phoneNumber.trim() || undefined,
          isDefault: form.isDefault,
        }
        if (form.provider === 'TERMII') {
          payload.apiKey = form.apiKey.trim()
          if (form.senderId.trim()) payload.senderId = form.senderId.trim()
          if (form.termiiChannel.trim()) {
            payload.termiiChannel = form.termiiChannel.trim()
          }
        } else {
          payload.accessToken = form.accessToken.trim()
          payload.externalAccountId = form.externalAccountId.trim()
          if (form.verifyToken.trim()) payload.verifyToken = form.verifyToken.trim()
        }
        if (form.webhookSecret.trim()) {
          payload.webhookSecret = form.webhookSecret.trim()
        }

        await cpApi.post(URLS.messaging.channels, payload)
        toast.success(`${providerMeta.label} channel connected`)
      }

      setShowForm(false)
      setEditing(null)
      onSaved()
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to save channel account',
      )
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(channelId: string) {
    setDeletingId(channelId)
    try {
      const url = URLS.messaging.channel_one.replace('{channelId}', channelId)
      await cpApi.delete(url)
      toast.success('Channel account removed')
      setConfirmDeleteId(null)
      onSaved()
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to delete channel account',
      )
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(val) => {
        if (!val) {
          setShowForm(false)
          setEditing(null)
          setConfirmDeleteId(null)
        }
        onOpenChange(val)
      }}
      title="Messaging Channels (SMS & WhatsApp)"
      description="Connect Termii SMS or Meta WhatsApp Cloud API accounts to send and receive omnichannel messages."
      className="lg:max-w-2xl"
    >
      <div className="space-y-4">
        {!showForm ? (
          <>
            {canManage && (
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--cp-border,#222)]">
                <p className="text-xs text-[var(--cp-text-2,#888)]">
                  {channels.length} configured channel{channels.length === 1 ? '' : 's'}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openCreate('TERMII')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-500/15 hover:bg-blue-500/25 text-blue-400 text-xs font-semibold border border-blue-500/30 transition-colors"
                  >
                    <Plus size={14} /> Connect Termii SMS
                  </button>
                  <button
                    type="button"
                    onClick={() => openCreate('META_WHATSAPP')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--cp-primary,#10B981)] hover:opacity-90 text-white text-xs font-semibold transition-opacity"
                  >
                    <Plus size={14} /> Connect WhatsApp
                  </button>
                </div>
              </div>
            )}

            {channels.length === 0 ? (
              <div className="py-10 text-center space-y-2 border border-dashed border-[var(--cp-border,#222)] rounded-xl">
                <Radio className="w-8 h-8 text-[var(--cp-text-3,#666)] mx-auto" />
                <p className="text-sm font-medium text-[var(--cp-text-1,#FFF)]">
                  No external channels connected yet
                </p>
                <p className="text-xs text-[var(--cp-text-3,#888)] max-w-sm mx-auto">
                  {canManage
                    ? 'Add a Termii SMS or Meta WhatsApp Cloud API account above to enable outbound messaging and webhook ingestion.'
                    : 'Ask a Workspace Admin or Creator to configure SMS or WhatsApp channel credentials.'}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {channels.map((ch) => {
                  const chanMeta = MESSAGING_CHANNEL_META[ch.channel]
                  const provMeta = CHANNEL_PROVIDER_META[ch.provider]
                  return (
                    <div
                      key={ch.id}
                      className="p-3.5 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-[var(--cp-text-1,#FFF)] truncate">
                              {ch.displayName}
                            </span>
                            <span
                              className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${chanMeta?.badgeClass ?? ''}`}
                            >
                              {chanMeta?.label ?? ch.channel}
                            </span>
                            <CpStatusBadge status={ch.status} />
                            {ch.isDefault && (
                              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400">
                                Default
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[var(--cp-text-3,#888)]">
                            {provMeta?.label ?? ch.provider}
                            {ch.phoneNumber ? ` • ${ch.phoneNumber}` : ''}
                            {ch.senderId ? ` • Sender ID: ${ch.senderId}` : ''}
                            {ch.externalAccountId
                              ? ` • Phone ID: ${ch.externalAccountId}`
                              : ''}
                          </p>
                        </div>

                        {canManage && (
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => openEdit(ch)}
                              className="p-1.5 rounded-lg text-[var(--cp-text-2,#999)] hover:text-white hover:bg-black/30 transition-colors"
                              title="Edit channel"
                            >
                              <Edit3 size={14} />
                            </button>
                            {confirmDeleteId === ch.id ? (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={deletingId === ch.id}
                                  onClick={() => handleDelete(ch.id)}
                                  className="px-2 py-1 rounded bg-red-600 hover:bg-red-500 text-white text-[11px] font-semibold disabled:opacity-50"
                                >
                                  {deletingId === ch.id ? '...' : 'Confirm'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="px-2 py-1 rounded bg-neutral-700 text-neutral-200 text-[11px]"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(ch.id)}
                                className="p-1.5 rounded-lg text-red-400/80 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                                title="Delete channel"
                              >
                                <Trash2 size={14} />
                              </button>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Masked Credential Indicators */}
                      <div className="flex flex-wrap items-center gap-2 text-[11px]">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border ${
                            ch.hasCredentials
                              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                              : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                          }`}
                        >
                          <KeyRound size={11} />
                          {ch.hasCredentials
                            ? 'API Credentials Encrypted'
                            : 'Missing Credentials'}
                        </span>
                        {ch.hasWebhookSecret && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-500/10 text-blue-400 border border-blue-500/20">
                            <ShieldCheck size={11} />
                            Webhook Secret Set
                          </span>
                        )}
                        {ch.verifyToken && (
                          <button
                            type="button"
                            onClick={() => copyValue(ch.verifyToken!, 'Verify Token')}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-neutral-800 text-neutral-300 border border-neutral-700 hover:bg-neutral-700"
                          >
                            <Copy size={11} />
                            Verify Token: {ch.verifyToken}
                          </button>
                        )}
                      </div>

                      {/* Webhook URL Copy Bar */}
                      {ch.webhookUrl && (
                        <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-black/30 border border-[var(--cp-border,#222)]">
                          <div className="min-w-0">
                            <span className="text-[10px] uppercase tracking-wider text-[var(--cp-text-3,#666)] block">
                              Webhook Callback URL
                            </span>
                            <p className="text-[11px] font-mono text-[var(--cp-text-2,#AAA)] truncate">
                              {ch.webhookUrl}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => copyValue(ch.webhookUrl!, 'Webhook URL')}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[var(--cp-surface,#141414)] hover:bg-neutral-800 text-xs text-[var(--cp-text-1,#FFF)] border border-[var(--cp-border,#222)] shrink-0"
                          >
                            <Copy size={12} /> Copy
                          </button>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-[var(--cp-border,#222)]">
              <h4 className="text-sm font-bold text-[var(--cp-text-1,#FFF)]">
                {editing ? `Edit ${editing.displayName}` : 'Connect Channel Account'}
              </h4>
              <button
                type="button"
                onClick={() => {
                  setShowForm(false)
                  setEditing(null)
                }}
                className="text-xs text-[var(--cp-text-2,#999)] hover:text-white"
              >
                Back to list
              </button>
            </div>

            {!editing && (
              <div>
                <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1.5">
                  Provider
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(['TERMII', 'META_WHATSAPP'] as CpChannelProvider[]).map((prov) => {
                    const meta = CHANNEL_PROVIDER_META[prov]
                    const selected = form.provider === prov
                    return (
                      <button
                        key={prov}
                        type="button"
                        onClick={() => setForm((f) => ({ ...f, provider: prov }))}
                        className={`p-3 rounded-xl border text-left transition-colors ${
                          selected
                            ? 'bg-[var(--cp-primary,#10B981)]/15 border-[var(--cp-primary,#10B981)] text-white'
                            : 'bg-[var(--cp-surface-2,#1A1A1A)] border-[var(--cp-border,#222)] text-[var(--cp-text-2,#999)] hover:text-white'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold">{meta.label}</span>
                          {selected && (
                            <CheckCircle2 size={14} className="text-[#10B981]" />
                          )}
                        </div>
                        <p className="text-[11px] opacity-75 mt-1">{meta.description}</p>
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
                  Display Name *
                </label>
                <input
                  type="text"
                  required
                  value={form.displayName}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, displayName: e.target.value }))
                  }
                  placeholder={
                    form.provider === 'TERMII'
                      ? 'Primary Termii SMS'
                      : 'Support WhatsApp Line'
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-sm text-[var(--cp-text-1,#FFF)] focus:outline-none focus:border-[var(--cp-primary,#10B981)]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
                  Phone Number (E.164 optional)
                </label>
                <input
                  type="text"
                  value={form.phoneNumber}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, phoneNumber: e.target.value }))
                  }
                  placeholder="+2348012345678"
                  className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-sm text-[var(--cp-text-1,#FFF)] focus:outline-none focus:border-[var(--cp-primary,#10B981)]"
                />
              </div>
            </div>

            {form.provider === 'TERMII' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
                    Termii API Key {editing ? '(leave blank to keep existing)' : '*'}
                  </label>
                  <input
                    type="password"
                    required={!editing}
                    value={form.apiKey}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, apiKey: e.target.value }))
                    }
                    placeholder={
                      editing ? '••••••••••••••••' : 'Enter Termii Live/Test API Key'
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-sm text-[var(--cp-text-1,#FFF)] focus:outline-none focus:border-[var(--cp-primary,#10B981)]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
                    Sender ID
                  </label>
                  <input
                    type="text"
                    value={form.senderId}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, senderId: e.target.value }))
                    }
                    placeholder="LYNCON"
                    maxLength={32}
                    className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-sm text-[var(--cp-text-1,#FFF)] focus:outline-none focus:border-[var(--cp-primary,#10B981)]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
                    Termii Route Channel
                  </label>
                  <select
                    value={form.termiiChannel}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, termiiChannel: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-sm text-[var(--cp-text-1,#FFF)] focus:outline-none focus:border-[var(--cp-primary,#10B981)]"
                  >
                    <option value="generic">generic (Standard)</option>
                    <option value="dnd">dnd (DND Bypass)</option>
                    <option value="whatsapp">whatsapp (Termii WA)</option>
                  </select>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
                    Meta Graph API Access Token{' '}
                    {editing ? '(leave blank to keep existing)' : '*'}
                  </label>
                  <input
                    type="password"
                    required={!editing}
                    value={form.accessToken}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, accessToken: e.target.value }))
                    }
                    placeholder={
                      editing ? '••••••••••••••••' : 'EAAG... System User Token'
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-sm text-[var(--cp-text-1,#FFF)] focus:outline-none focus:border-[var(--cp-primary,#10B981)]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
                    Meta Phone Number ID *
                  </label>
                  <input
                    type="text"
                    required={!editing}
                    value={form.externalAccountId}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, externalAccountId: e.target.value }))
                    }
                    placeholder="109876543210987"
                    className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-sm text-[var(--cp-text-1,#FFF)] focus:outline-none focus:border-[var(--cp-primary,#10B981)]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
                    Webhook Verify Token
                  </label>
                  <input
                    type="text"
                    value={form.verifyToken}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, verifyToken: e.target.value }))
                    }
                    placeholder="Optional hub.verify_token"
                    className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-sm text-[var(--cp-text-1,#FFF)] focus:outline-none focus:border-[var(--cp-primary,#10B981)]"
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
                  Webhook Secret {editing ? '(leave blank to keep existing)' : '(optional)'}
                </label>
                <input
                  type="password"
                  value={form.webhookSecret}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, webhookSecret: e.target.value }))
                  }
                  placeholder={editing ? '••••••••••••••••' : 'HMAC signature verification secret'}
                  className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-sm text-[var(--cp-text-1,#FFF)] focus:outline-none focus:border-[var(--cp-primary,#10B981)]"
                />
              </div>

              {editing && (
                <div>
                  <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
                    Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        status: e.target.value as CpChannelAccountStatus,
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-sm text-[var(--cp-text-1,#FFF)] focus:outline-none focus:border-[var(--cp-primary,#10B981)]"
                  >
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="INACTIVE">INACTIVE</option>
                  </select>
                </div>
              )}
            </div>

            <label className="flex items-center gap-2 text-xs text-[var(--cp-text-2,#AAA)] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={form.isDefault}
                onChange={(e) =>
                  setForm((f) => ({ ...f, isDefault: e.target.checked }))
                }
                className="rounded border-[var(--cp-border,#333)] bg-[var(--cp-surface-2,#1A1A1A)] text-[#10B981]"
              />
              Set as workspace default for{' '}
              {CHANNEL_PROVIDER_META[form.provider].channel}
            </label>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--cp-border,#222)]">
              <button
                type="button"
                onClick={() => {
                  setShowForm(false)
                  setEditing(null)
                }}
                className="px-4 py-2 rounded-lg text-xs font-medium text-[var(--cp-text-2,#AAA)] hover:bg-[var(--cp-surface-2,#1A1A1A)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-lg bg-[var(--cp-primary,#10B981)] hover:opacity-90 text-white text-xs font-semibold disabled:opacity-50"
              >
                {saving
                  ? 'Saving...'
                  : editing
                    ? 'Save Changes'
                    : 'Connect Channel'}
              </button>
            </div>
          </form>
        )}
      </div>
    </Dialog>
  )
}
