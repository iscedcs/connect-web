'use client'

import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import {
  Copy,
  MessageSquare,
  PhoneCall,
  Save,
  ShieldCheck,
  Webhook,
} from 'lucide-react'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import type { CpVoiceAgentConfig } from '@/lib/types/cp'
import { extractArray } from '../ai-constants'

interface CalendarOption {
  id: string
  name: string
}

interface Props {
  workspaceId?: string
  canManage: boolean
}

const VOICE_OPTIONS = [
  'Polly.Joanna',
  'Polly.Matthew',
  'Polly.Amy',
  'Polly.Brian',
  'alice',
]

export function VoiceConfigPanel({ workspaceId, canManage }: Props) {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [calendars, setCalendars] = useState<CalendarOption[]>([])

  const [isEnabled, setIsEnabled] = useState(false)
  const [phoneNumber, setPhoneNumber] = useState('')
  const [accountSid, setAccountSid] = useState('')
  const [authToken, setAuthToken] = useState('')
  const [clearAuthToken, setClearAuthToken] = useState(false)
  const [hasAuthToken, setHasAuthToken] = useState(false)
  const [voiceName, setVoiceName] = useState('Polly.Joanna')
  const [language, setLanguage] = useState('en-US')
  const [greetingMessage, setGreetingMessage] = useState(
    'Hello! Thanks for calling. How can I help you today?',
  )
  const [systemPrompt, setSystemPrompt] = useState('')
  const [recordCalls, setRecordCalls] = useState(true)
  const [transcribeCalls, setTranscribeCalls] = useState(true)
  const [allowBookingTool, setAllowBookingTool] = useState(true)
  const [defaultCalendarId, setDefaultCalendarId] = useState('')
  const [transferPhoneNumber, setTransferPhoneNumber] = useState('')
  const [handoffKeywords, setHandoffKeywords] = useState(
    'human, agent, representative, operator',
  )
  const [missedCallTextBackEnabled, setMissedCallTextBackEnabled] =
    useState(false)
  const [missedCallTextBackChannel, setMissedCallTextBackChannel] = useState<
    'SMS' | 'WHATSAPP'
  >('SMS')
  const [missedCallTextBackMessage, setMissedCallTextBackMessage] = useState('')

  const applyConfig = useCallback((cfg: CpVoiceAgentConfig) => {
    setIsEnabled(Boolean(cfg.isEnabled))
    setPhoneNumber(cfg.phoneNumber || '')
    setAccountSid(cfg.accountSid || '')
    setHasAuthToken(Boolean(cfg.hasAuthToken))
    setAuthToken('')
    setClearAuthToken(false)
    setVoiceName(cfg.voiceName || 'Polly.Joanna')
    setLanguage(cfg.language || 'en-US')
    setGreetingMessage(
      cfg.greetingMessage ||
        'Hello! Thanks for calling. How can I help you today?',
    )
    setSystemPrompt(cfg.systemPrompt || '')
    setRecordCalls(cfg.recordCalls ?? true)
    setTranscribeCalls(cfg.transcribeCalls ?? true)
    setAllowBookingTool(cfg.allowBookingTool ?? true)
    setDefaultCalendarId(cfg.defaultCalendarId || '')
    setTransferPhoneNumber(cfg.transferPhoneNumber || '')
    setHandoffKeywords((cfg.handoffKeywords ?? []).join(', '))
    setMissedCallTextBackEnabled(Boolean(cfg.missedCallTextBackEnabled))
    setMissedCallTextBackChannel(
      cfg.missedCallTextBackChannel === 'WHATSAPP' ? 'WHATSAPP' : 'SMS',
    )
    setMissedCallTextBackMessage(cfg.missedCallTextBackMessage || '')
  }, [])

  const loadConfig = useCallback(async () => {
    if (!workspaceId) return
    setLoading(true)
    try {
      const [cfgRes, calRes] = await Promise.all([
        cpApi.get<CpVoiceAgentConfig>(URLS.voice_ai.config),
        cpApi.get('/api/cp/calendars').catch(() => null),
      ])
      applyConfig(cfgRes.data)
      if (calRes) {
        setCalendars(
          extractArray<CalendarOption>(calRes.data, ['data', 'calendars']),
        )
      }
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to load Voice AI config',
      )
    } finally {
      setLoading(false)
    }
  }, [workspaceId, applyConfig])

  useEffect(() => {
    loadConfig()
  }, [loadConfig])

  const apiBase = (
    process.env.NEXT_PUBLIC_CONNECT_API_URL || 'https://test-connect-api.isce.app'
  ).replace(/\/+$/, '')
  const webhookPrefix = workspaceId
    ? `${apiBase}/api/cp/ai/voice/webhooks/${workspaceId}`
    : ''

  function copyWebhook(path: string, label: string) {
    if (!webhookPrefix) return
    navigator.clipboard
      .writeText(`${webhookPrefix}/${path}`)
      .then(() => toast.success(`${label} webhook URL copied`))
      .catch(() => toast.error('Copy failed'))
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!canManage) return

    const keywords = handoffKeywords
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)

    const payload: Record<string, unknown> = {
      isEnabled,
      provider: 'TWILIO',
      phoneNumber: phoneNumber.trim() || undefined,
      accountSid: accountSid.trim() || undefined,
      voiceName: voiceName.trim() || 'Polly.Joanna',
      language: language.trim() || 'en-US',
      greetingMessage: greetingMessage.trim() || undefined,
      systemPrompt: systemPrompt.trim() || undefined,
      recordCalls,
      transcribeCalls,
      allowBookingTool,
      defaultCalendarId: defaultCalendarId || undefined,
      transferPhoneNumber: transferPhoneNumber.trim() || undefined,
      handoffKeywords: keywords,
      missedCallTextBackEnabled,
      missedCallTextBackChannel,
      missedCallTextBackMessage: missedCallTextBackMessage.trim() || undefined,
    }

    if (clearAuthToken) payload.clearAuthToken = true
    else if (authToken.trim()) payload.authToken = authToken.trim()

    setSaving(true)
    try {
      const res = await cpApi.put<CpVoiceAgentConfig>(
        URLS.voice_ai.config,
        payload,
      )
      applyConfig(res.data)
      toast.success('Voice AI receptionist settings saved')
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to save Voice AI config',
      )
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-32 rounded-2xl bg-[var(--cp-surface,#141414)] animate-pulse" />
        <div className="h-72 rounded-2xl bg-[var(--cp-surface,#141414)] animate-pulse" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Twilio Webhook URLs Card */}
      {webhookPrefix && (
        <div className="p-5 rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] space-y-3">
          <div className="flex items-center gap-2">
            <Webhook size={16} className="text-[#10B981]" />
            <h3 className="text-sm font-bold text-[var(--cp-text-1,#FFF)]">
              Twilio Voice Webhook Endpoints
            </h3>
          </div>
          <p className="text-xs text-[var(--cp-text-3,#888)]">
            Configure these signed endpoints inside your Twilio Phone Number
            &rarr; Voice &amp; Fax settings.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {[
              { path: 'inbound', label: 'A Call Comes In (POST)' },
              { path: 'status', label: 'Call Status Changes (POST)' },
              { path: 'recording', label: 'Recording Status Callback (POST)' },
            ].map((item) => (
              <div
                key={item.path}
                className="p-3 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--cp-text-3,#777)]">
                    {item.label}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyWebhook(item.path, item.label)}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-black/30 hover:bg-neutral-800 text-[10px] text-[#10B981] font-semibold"
                  >
                    <Copy size={10} /> Copy
                  </button>
                </div>
                <p className="text-[11px] font-mono text-[var(--cp-text-2,#AAA)] truncate">
                  {webhookPrefix}/{item.path}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Voice Config Form */}
      <form
        onSubmit={handleSave}
        className="p-5 rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] space-y-5"
      >
        <div className="flex items-center justify-between pb-3 border-b border-[var(--cp-border,#222)]">
          <div className="flex items-center gap-2">
            <PhoneCall size={16} className="text-[#10B981]" />
            <h3 className="text-sm font-bold text-[var(--cp-text-1,#FFF)]">
              Twilio Voice AI Receptionist
            </h3>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--cp-text-1,#FFF)] cursor-pointer select-none">
            <input
              type="checkbox"
              disabled={!canManage}
              checked={isEnabled}
              onChange={(e) => setIsEnabled(e.target.checked)}
              className="rounded border-[var(--cp-border,#333)] bg-[var(--cp-surface-2,#1A1A1A)] text-[#10B981]"
            />
            Enable Voice AI Receptionist
          </label>
        </div>

        {/* Credentials */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
              Twilio Phone Number (E.164)
            </label>
            <input
              type="text"
              disabled={!canManage}
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              placeholder="+14155550100"
              className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-sm text-[var(--cp-text-1,#FFF)] disabled:opacity-60"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
              Twilio Account SID
            </label>
            <input
              type="text"
              disabled={!canManage}
              value={accountSid}
              onChange={(e) => setAccountSid(e.target.value)}
              placeholder="ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
              className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-sm text-[var(--cp-text-1,#FFF)] disabled:opacity-60"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-medium text-[var(--cp-text-2,#AAA)]">
                Twilio Auth Token
              </label>
              {hasAuthToken && !clearAuthToken && (
                <div className="flex items-center gap-1.5">
                  <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-emerald-400">
                    <ShieldCheck size={10} /> Saved
                  </span>
                  {canManage && (
                    <button
                      type="button"
                      onClick={() => {
                        setClearAuthToken(true)
                        setAuthToken('')
                      }}
                      className="text-[10px] text-red-400 hover:underline"
                    >
                      Clear
                    </button>
                  )}
                </div>
              )}
              {clearAuthToken && (
                <button
                  type="button"
                  onClick={() => setClearAuthToken(false)}
                  className="text-[10px] text-amber-400 hover:underline"
                >
                  Undo Clear
                </button>
              )}
            </div>
            <input
              type="password"
              disabled={!canManage || clearAuthToken}
              value={authToken}
              onChange={(e) => setAuthToken(e.target.value)}
              placeholder={
                hasAuthToken
                  ? '•••••••• (leave blank to keep)'
                  : 'Twilio Auth Token'
              }
              className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-sm text-[var(--cp-text-1,#FFF)] disabled:opacity-50"
            />
          </div>
        </div>

        {/* Voice, Greeting & Prompt */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
              TTS Voice Name
            </label>
            <input
              list="cp-voice-names"
              disabled={!canManage}
              value={voiceName}
              onChange={(e) => setVoiceName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-[var(--cp-text-1,#FFF)] disabled:opacity-60"
            />
            <datalist id="cp-voice-names">
              {VOICE_OPTIONS.map((v) => (
                <option key={v} value={v} />
              ))}
            </datalist>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
              Language / Locale
            </label>
            <input
              type="text"
              disabled={!canManage}
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              placeholder="en-US"
              className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-[var(--cp-text-1,#FFF)] disabled:opacity-60"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
              Human Transfer Phone (E.164)
            </label>
            <input
              type="text"
              disabled={!canManage}
              value={transferPhoneNumber}
              onChange={(e) => setTransferPhoneNumber(e.target.value)}
              placeholder="+2348099990000"
              className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-[var(--cp-text-1,#FFF)] disabled:opacity-60"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
            Greeting Message
          </label>
          <input
            type="text"
            disabled={!canManage}
            value={greetingMessage}
            onChange={(e) => setGreetingMessage(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-[var(--cp-text-1,#FFF)] disabled:opacity-60"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
            Voice Receptionist System Prompt
          </label>
          <textarea
            rows={3}
            disabled={!canManage}
            value={systemPrompt}
            onChange={(e) => setSystemPrompt(e.target.value)}
            placeholder="You are the front-desk receptionist. Answer FAQs concisely and help callers book a slot..."
            className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-[var(--cp-text-1,#FFF)] disabled:opacity-60"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-xs text-[var(--cp-text-1,#FFF)] cursor-pointer">
              <input
                type="checkbox"
                disabled={!canManage}
                checked={recordCalls}
                onChange={(e) => setRecordCalls(e.target.checked)}
                className="rounded border-[var(--cp-border,#333)] text-[#10B981]"
              />
              Record inbound &amp; outbound calls
            </label>
            <label className="flex items-center gap-2 text-xs text-[var(--cp-text-1,#FFF)] cursor-pointer">
              <input
                type="checkbox"
                disabled={!canManage}
                checked={transcribeCalls}
                onChange={(e) => setTranscribeCalls(e.target.checked)}
                className="rounded border-[var(--cp-border,#333)] text-[#10B981]"
              />
              Auto-summarize transcripts with AI after call completion
            </label>
            <label className="flex items-center gap-2 text-xs text-[var(--cp-text-1,#FFF)] cursor-pointer">
              <input
                type="checkbox"
                disabled={!canManage}
                checked={allowBookingTool}
                onChange={(e) => setAllowBookingTool(e.target.checked)}
                className="rounded border-[var(--cp-border,#333)] text-[#10B981]"
              />
              Allow callers to check slots &amp; book appointments
            </label>
          </div>

          <div className="space-y-3">
            {calendars.length > 0 && (
              <div>
                <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
                  Default Booking Calendar
                </label>
                <select
                  disabled={!canManage || !allowBookingTool}
                  value={defaultCalendarId}
                  onChange={(e) => setDefaultCalendarId(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-[var(--cp-text-1,#FFF)] disabled:opacity-40"
                >
                  <option value="">-- First active workspace calendar --</option>
                  {calendars.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
                Handoff Transfer Keywords (comma-separated)
              </label>
              <input
                type="text"
                disabled={!canManage}
                value={handoffKeywords}
                onChange={(e) => setHandoffKeywords(e.target.value)}
                placeholder="human, agent, representative, operator"
                className="w-full px-3 py-1.5 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-[var(--cp-text-1,#FFF)] disabled:opacity-60"
              />
            </div>
          </div>
        </div>

        {/* Missed Call Text Back */}
        <div className="p-4 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <MessageSquare size={14} className="text-[#10B981]" />
              <span className="text-xs font-bold text-[var(--cp-text-1,#FFF)]">
                Missed-Call Text-Back Automation
              </span>
            </div>
            <label className="flex items-center gap-2 text-xs text-[var(--cp-text-1,#FFF)] cursor-pointer">
              <input
                type="checkbox"
                disabled={!canManage}
                checked={missedCallTextBackEnabled}
                onChange={(e) => setMissedCallTextBackEnabled(e.target.checked)}
                className="rounded border-[var(--cp-border,#333)] text-[#10B981]"
              />
              Enable Auto Text-Back
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-[var(--cp-text-2,#AAA)] mb-1">
                Channel
              </label>
              <select
                disabled={!canManage || !missedCallTextBackEnabled}
                value={missedCallTextBackChannel}
                onChange={(e) =>
                  setMissedCallTextBackChannel(
                    e.target.value as 'SMS' | 'WHATSAPP',
                  )
                }
                className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] text-xs text-[var(--cp-text-1,#FFF)] disabled:opacity-40"
              >
                <option value="SMS">SMS</option>
                <option value="WHATSAPP">WHATSAPP</option>
              </select>
            </div>
            <div className="sm:col-span-3">
              <label className="block text-[11px] font-medium text-[var(--cp-text-2,#AAA)] mb-1">
                Missed-Call Auto Reply Copy
              </label>
              <input
                type="text"
                disabled={!canManage || !missedCallTextBackEnabled}
                value={missedCallTextBackMessage}
                onChange={(e) => setMissedCallTextBackMessage(e.target.value)}
                placeholder="Sorry we missed your call! Reply here or book online and our team will get right back to you."
                className="w-full px-3 py-1.5 rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] text-xs text-[var(--cp-text-1,#FFF)] disabled:opacity-40"
              />
            </div>
          </div>
        </div>

        {canManage && (
          <div className="flex justify-end pt-2 border-t border-[var(--cp-border,#222)]">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--cp-primary,#10B981)] hover:opacity-90 text-white text-xs font-semibold disabled:opacity-50"
            >
              <Save size={14} />
              {saving ? 'Saving...' : 'Save Voice Settings'}
            </button>
          </div>
        )}
      </form>
    </div>
  )
}
