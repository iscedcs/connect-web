'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { toast } from 'sonner'
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  FlaskConical,
  KeyRound,
  Save,
  ShieldCheck,
  Sparkles,
  XCircle,
} from 'lucide-react'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import type {
  CpAiAgentConfig,
  CpAiKeyMode,
  CpAiMessagingChannel,
  CpAiProvider,
  CpAiTestConnectionResult,
} from '@/lib/types/cp'
import { AI_PROVIDER_META, extractArray } from './ai-constants'

interface CalendarOption {
  id: string
  name: string
}

interface Props {
  workspaceId?: string
  canManage: boolean
  isCreator: boolean
}

const DEFAULT_MODEL_SET = new Set(
  Object.values(AI_PROVIDER_META).map((m) => m.defaultModel),
)

export function AiConfigPanel({ workspaceId, canManage, isCreator }: Props) {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState<CpAiTestConnectionResult | null>(
    null,
  )

  const [platformPluginEnabled, setPlatformPluginEnabled] = useState(true)
  const [calendars, setCalendars] = useState<CalendarOption[]>([])

  // Editable config fields
  const [isEnabled, setIsEnabled] = useState(false)
  const [keyMode, setKeyMode] = useState<CpAiKeyMode>('PLATFORM')
  const [provider, setProvider] = useState<CpAiProvider>('GEMINI')
  const [model, setModel] = useState('gemini-2.5-flash')
  const [apiKey, setApiKey] = useState('')
  const [clearApiKey, setClearApiKey] = useState(false)
  const [hasCustomApiKey, setHasCustomApiKey] = useState(false)
  const [customBaseUrl, setCustomBaseUrl] = useState('')
  const [awsRegion, setAwsRegion] = useState('')
  const [sagemakerEndpoint, setSagemakerEndpoint] = useState('')
  const [awsSecretKey, setAwsSecretKey] = useState('')
  const [clearAwsSecretKey, setClearAwsSecretKey] = useState(false)
  const [hasAwsSecret, setHasAwsSecret] = useState(false)

  const [name, setName] = useState('Workspace Assistant')
  const [systemPrompt, setSystemPrompt] = useState('')
  const [temperature, setTemperature] = useState('0.4')
  const [maxTokensPerReply, setMaxTokensPerReply] = useState('400')
  const [enabledChannels, setEnabledChannels] = useState<
    CpAiMessagingChannel[]
  >(['WHATSAPP', 'SMS', 'IN_APP'])
  const [allowBookingTool, setAllowBookingTool] = useState(true)
  const [defaultCalendarId, setDefaultCalendarId] = useState('')
  const [handoffKeywords, setHandoffKeywords] = useState(
    'human, agent, representative, support, manager',
  )
  const [confidenceThreshold, setConfidenceThreshold] = useState('0.6')
  const [fallbackMessage, setFallbackMessage] = useState('')

  const applyConfig = useCallback((cfg: CpAiAgentConfig) => {
    setIsEnabled(Boolean(cfg.isEnabled))
    setKeyMode(cfg.keyMode || 'PLATFORM')
    setProvider(cfg.provider || 'GEMINI')
    setModel(cfg.model || 'gemini-2.5-flash')
    setHasCustomApiKey(Boolean(cfg.hasCustomApiKey))
    setHasAwsSecret(Boolean(cfg.hasAwsSecret))
    setCustomBaseUrl(cfg.customBaseUrl || '')
    setAwsRegion(cfg.awsRegion || '')
    setSagemakerEndpoint(cfg.sagemakerEndpoint || '')
    setApiKey('')
    setAwsSecretKey('')
    setClearApiKey(false)
    setClearAwsSecretKey(false)

    setName(cfg.name || 'Workspace Assistant')
    setSystemPrompt(cfg.systemPrompt || '')
    setTemperature(String(cfg.temperature ?? 0.4))
    setMaxTokensPerReply(String(cfg.maxTokensPerReply ?? 400))
    setEnabledChannels(
      cfg.enabledChannels?.length
        ? cfg.enabledChannels
        : ['WHATSAPP', 'SMS', 'IN_APP'],
    )
    setAllowBookingTool(cfg.allowBookingTool ?? true)
    setDefaultCalendarId(cfg.defaultCalendarId || '')
    setHandoffKeywords((cfg.handoffKeywords ?? []).join(', '))
    setConfidenceThreshold(String(cfg.confidenceThreshold ?? 0.6))
    setFallbackMessage(cfg.fallbackMessage || '')
  }, [])

  const loadAll = useCallback(async () => {
    if (!workspaceId) return
    setLoading(true)
    try {
      const [cfgRes, calRes, subRes] = await Promise.all([
        cpApi.get<CpAiAgentConfig>(URLS.ai.config),
        cpApi.get('/api/cp/calendars').catch(() => null),
        isCreator
          ? cpApi
              .get(URLS.organization_subscriptions.active)
              .catch(() => null)
          : Promise.resolve(null),
      ])

      applyConfig(cfgRes.data)
      if (calRes) {
        setCalendars(
          extractArray<CalendarOption>(calRes.data, ['data', 'calendars']),
        )
      }
      if (subRes?.data) {
        const subObj = (subRes.data as { subscription?: { aiPluginEnabled?: boolean } })
          .subscription ?? (subRes.data as { aiPluginEnabled?: boolean })
        if (typeof subObj.aiPluginEnabled === 'boolean') {
          setPlatformPluginEnabled(subObj.aiPluginEnabled)
        }
      }
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to load AI configuration',
      )
    } finally {
      setLoading(false)
    }
  }, [workspaceId, isCreator, applyConfig])

  useEffect(() => {
    loadAll()
  }, [loadAll])

  function handleModeChange(nextMode: CpAiKeyMode) {
    setKeyMode(nextMode)
    setTestResult(null)
    if (nextMode === 'PLATFORM') {
      setProvider('GEMINI')
      if (!model.trim() || DEFAULT_MODEL_SET.has(model.trim())) {
        setModel(AI_PROVIDER_META.GEMINI.defaultModel)
      }
    }
  }

  function handleProviderChange(nextProv: CpAiProvider) {
    setProvider(nextProv)
    setTestResult(null)
    if (!model.trim() || DEFAULT_MODEL_SET.has(model.trim())) {
      setModel(AI_PROVIDER_META[nextProv].defaultModel)
    }
  }

  function toggleChannel(ch: CpAiMessagingChannel) {
    setEnabledChannels((prev) =>
      prev.includes(ch) ? prev.filter((item) => item !== ch) : [...prev, ch],
    )
  }

  async function handleTestConnection() {
    setTesting(true)
    setTestResult(null)
    try {
      const payload: Record<string, unknown> = {
        keyMode,
        provider: keyMode === 'PLATFORM' ? 'GEMINI' : provider,
        model: model.trim() || undefined,
      }
      if (keyMode === 'BYOK') {
        if (apiKey.trim()) payload.apiKey = apiKey.trim()
        if (customBaseUrl.trim()) payload.customBaseUrl = customBaseUrl.trim()
        if (provider === 'SAGEMAKER') {
          if (awsRegion.trim()) payload.awsRegion = awsRegion.trim()
          if (sagemakerEndpoint.trim()) {
            payload.sagemakerEndpoint = sagemakerEndpoint.trim()
          }
          if (awsSecretKey.trim()) payload.awsSecretKey = awsSecretKey.trim()
        }
      }
      const res = await cpApi.post<CpAiTestConnectionResult>(
        URLS.ai.config_test,
        payload,
      )
      setTestResult(res.data)
      if (res.data.ok) {
        toast.success(`Connection verified (${res.data.latencyMs}ms)`)
      } else {
        toast.error(res.data.error || 'Connection probe failed')
      }
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to test AI connection',
      )
    } finally {
      setTesting(false)
    }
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
      keyMode,
      provider: keyMode === 'PLATFORM' ? 'GEMINI' : provider,
      model: model.trim() || AI_PROVIDER_META[provider].defaultModel,
      name: name.trim() || 'Workspace Assistant',
      systemPrompt: systemPrompt.trim(),
      temperature: Math.min(2, Math.max(0, Number(temperature) || 0.4)),
      maxTokensPerReply: Math.min(
        2000,
        Math.max(50, Math.round(Number(maxTokensPerReply) || 400)),
      ),
      enabledChannels,
      allowBookingTool,
      defaultCalendarId: defaultCalendarId || null,
      handoffKeywords: keywords,
      confidenceThreshold: Math.min(
        1,
        Math.max(0, Number(confidenceThreshold) || 0.6),
      ),
      fallbackMessage: fallbackMessage.trim() || null,
    }

    if (keyMode === 'BYOK') {
      if (clearApiKey) payload.clearApiKey = true
      else if (apiKey.trim()) payload.apiKey = apiKey.trim()

      if (provider === 'CUSTOM_OPENAI' || provider === 'SAGEMAKER') {
        payload.customBaseUrl = customBaseUrl.trim() || null
      }
      if (provider === 'SAGEMAKER') {
        payload.awsRegion = awsRegion.trim() || null
        payload.sagemakerEndpoint = sagemakerEndpoint.trim() || null
        if (clearAwsSecretKey) payload.clearAwsSecretKey = true
        else if (awsSecretKey.trim()) payload.awsSecretKey = awsSecretKey.trim()
      }
    }

    setSaving(true)
    try {
      const res = await cpApi.put<CpAiAgentConfig>(URLS.ai.config, payload)
      applyConfig(res.data)
      toast.success('AI Employee configuration saved')
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to save AI configuration',
      )
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-44 rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] animate-pulse" />
        <div className="h-64 rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] animate-pulse" />
      </div>
    )
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {/* Hybrid AI / BYOK Section */}
      <div className="p-5 rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <KeyRound size={16} className="text-[#10B981]" />
              <h3 className="text-sm font-bold text-[var(--cp-text-1,#FFF)]">
                AI Execution Mode & Provider (Hybrid / BYOK)
              </h3>
              {keyMode === 'BYOK' && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  <ShieldCheck size={11} />
                  Platform Credits Bypassed (BYOK)
                </span>
              )}
            </div>
            <p className="text-xs text-[var(--cp-text-3,#888)]">
              Use Connect Plus Platform AI (metered via AI_TOKENS) or bring your
              own provider key (OpenAI, Claude, Gemini, OpenRouter, or AWS
              SageMaker).
            </p>
          </div>

          {canManage && (
            <button
              type="button"
              disabled={testing}
              onClick={handleTestConnection}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] hover:bg-neutral-800 border border-[var(--cp-border,#222)] text-xs font-semibold text-[var(--cp-text-1,#FFF)] shrink-0 disabled:opacity-50"
            >
              <FlaskConical size={14} className="text-[#10B981]" />
              {testing ? 'Testing...' : 'Test Connection'}
            </button>
          )}
        </div>

        {/* Platform Plugin Disabled Warning */}
        {keyMode === 'PLATFORM' && !platformPluginEnabled && (
          <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <AlertTriangle
                size={16}
                className="text-amber-400 shrink-0 mt-0.5"
              />
              <p className="text-xs text-amber-200 leading-relaxed">
                Platform AI is currently disabled on your organization
                subscription. Enable the AI plugin in Billing or switch this
                workspace to <strong>Bring Your Own Key (BYOK)</strong> below.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {isCreator && (
                <Link
                  href="/cp/org/subscription"
                  className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 text-[11px] font-semibold"
                >
                  Open Billing Settings
                </Link>
              )}
              {canManage && (
                <button
                  type="button"
                  onClick={() => handleModeChange('BYOK')}
                  className="px-2.5 py-1.5 rounded-lg bg-[var(--cp-primary,#10B981)] text-white text-[11px] font-semibold"
                >
                  Switch to BYOK
                </button>
              )}
            </div>
          </div>
        )}

        {/* Mode Selector */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            disabled={!canManage}
            onClick={() => handleModeChange('PLATFORM')}
            className={`p-4 rounded-xl border text-left transition-colors ${
              keyMode === 'PLATFORM'
                ? 'bg-[var(--cp-primary,#10B981)]/10 border-[var(--cp-primary,#10B981)] text-white'
                : 'bg-[var(--cp-surface-2,#1A1A1A)] border-[var(--cp-border,#222)] text-[var(--cp-text-2,#999)] hover:text-white'
            } disabled:opacity-70`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold flex items-center gap-1.5">
                <Sparkles size={14} className="text-[#10B981]" />
                Platform Managed (PLATFORM)
              </span>
              {keyMode === 'PLATFORM' && (
                <CheckCircle2 size={14} className="text-[#10B981]" />
              )}
            </div>
            <p className="text-[11px] opacity-80 mt-1">
              Zero API key setup. Uses platform Gemini metered via workspace
              AI_TOKENS quota & credits.
            </p>
          </button>

          <button
            type="button"
            disabled={!canManage}
            onClick={() => handleModeChange('BYOK')}
            className={`p-4 rounded-xl border text-left transition-colors ${
              keyMode === 'BYOK'
                ? 'bg-[var(--cp-primary,#10B981)]/10 border-[var(--cp-primary,#10B981)] text-white'
                : 'bg-[var(--cp-surface-2,#1A1A1A)] border-[var(--cp-border,#222)] text-[var(--cp-text-2,#999)] hover:text-white'
            } disabled:opacity-70`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold flex items-center gap-1.5">
                <KeyRound size={14} className="text-[#10B981]" />
                Bring Your Own Key (BYOK — Optional)
              </span>
              {keyMode === 'BYOK' && (
                <CheckCircle2 size={14} className="text-[#10B981]" />
              )}
            </div>
            <p className="text-[11px] opacity-80 mt-1">
              Connect OpenAI, Anthropic Claude, Gemini, OpenRouter/vLLM, or AWS
              SageMaker. Works even when org Platform AI is disabled.
            </p>
          </button>
        </div>

        {/* Provider Fields */}
        {keyMode === 'PLATFORM' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
                Platform Model
              </label>
              <input
                type="text"
                disabled={!canManage}
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder="gemini-2.5-flash"
                className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-sm text-[var(--cp-text-1,#FFF)] focus:outline-none focus:border-[var(--cp-primary,#10B981)] disabled:opacity-60"
              />
            </div>
          </div>
        ) : (
          <div className="space-y-4 pt-2 border-t border-[var(--cp-border,#222)]">
            <div>
              <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-2">
                BYOK Provider
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-2">
                {(Object.keys(AI_PROVIDER_META) as CpAiProvider[]).map((prov) => {
                  const meta = AI_PROVIDER_META[prov]
                  const selected = provider === prov
                  return (
                    <button
                      key={prov}
                      type="button"
                      disabled={!canManage}
                      onClick={() => handleProviderChange(prov)}
                      className={`p-2.5 rounded-xl border text-left transition-colors ${
                        selected
                          ? 'bg-neutral-800 border-[#10B981] text-white'
                          : 'bg-[var(--cp-surface-2,#1A1A1A)] border-[var(--cp-border,#222)] text-[var(--cp-text-2,#999)] hover:text-white'
                      }`}
                    >
                      <p className="text-xs font-bold truncate">{meta.label}</p>
                      <p className="text-[10px] opacity-75 mt-0.5 line-clamp-2">
                        {meta.description}
                      </p>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
                  Model Name *
                </label>
                <input
                  type="text"
                  disabled={!canManage}
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  placeholder={AI_PROVIDER_META[provider].defaultModel}
                  className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-sm text-[var(--cp-text-1,#FFF)] focus:outline-none focus:border-[var(--cp-primary,#10B981)] disabled:opacity-60"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-[var(--cp-text-2,#AAA)]">
                    {provider === 'SAGEMAKER'
                      ? 'AWS Access Key ID / Proxy Key'
                      : 'API Key (Encrypted at Rest)'}
                  </label>
                  {hasCustomApiKey && !clearApiKey && (
                    <div className="flex items-center gap-2">
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/15 text-emerald-400">
                        Saved
                      </span>
                      {canManage && (
                        <button
                          type="button"
                          onClick={() => {
                            setClearApiKey(true)
                            setApiKey('')
                          }}
                          className="text-[10px] text-red-400 hover:underline"
                        >
                          Clear Key
                        </button>
                      )}
                    </div>
                  )}
                  {clearApiKey && (
                    <button
                      type="button"
                      onClick={() => setClearApiKey(false)}
                      className="text-[10px] text-amber-400 hover:underline"
                    >
                      Keep Saved Key
                    </button>
                  )}
                </div>
                <input
                  type="password"
                  disabled={!canManage || clearApiKey}
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder={
                    clearApiKey
                      ? 'Key will be cleared on save'
                      : hasCustomApiKey
                        ? '•••••••••••••••• (leave blank to keep)'
                        : 'Paste secret key...'
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-sm text-[var(--cp-text-1,#FFF)] focus:outline-none focus:border-[var(--cp-primary,#10B981)] disabled:opacity-50"
                />
              </div>
            </div>

            {(provider === 'CUSTOM_OPENAI' || provider === 'SAGEMAKER') && (
              <div>
                <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
                  {provider === 'SAGEMAKER'
                    ? 'HTTPS OpenAI-Compatible Proxy URL (leave blank for native AWS SigV4)'
                    : 'HTTPS Custom Base URL *'}
                </label>
                <input
                  type="url"
                  disabled={!canManage}
                  value={customBaseUrl}
                  onChange={(e) => setCustomBaseUrl(e.target.value)}
                  placeholder="https://openrouter.ai/api/v1"
                  className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-sm text-[var(--cp-text-1,#FFF)] focus:outline-none focus:border-[var(--cp-primary,#10B981)] disabled:opacity-60"
                />
              </div>
            )}

            {provider === 'SAGEMAKER' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 rounded-xl bg-black/25 border border-[var(--cp-border,#222)]">
                <div>
                  <label className="block text-[11px] font-medium text-[var(--cp-text-2,#AAA)] mb-1">
                    AWS Region
                  </label>
                  <input
                    type="text"
                    disabled={!canManage}
                    value={awsRegion}
                    onChange={(e) => setAwsRegion(e.target.value)}
                    placeholder="us-east-1"
                    className="w-full px-3 py-1.5 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-[var(--cp-text-1,#FFF)]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[var(--cp-text-2,#AAA)] mb-1">
                    SageMaker Endpoint Name
                  </label>
                  <input
                    type="text"
                    disabled={!canManage}
                    value={sagemakerEndpoint}
                    onChange={(e) => setSagemakerEndpoint(e.target.value)}
                    placeholder="my-llama3-endpoint"
                    className="w-full px-3 py-1.5 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-[var(--cp-text-1,#FFF)]"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-medium text-[var(--cp-text-2,#AAA)]">
                      AWS Secret Key
                    </label>
                    {hasAwsSecret && !clearAwsSecretKey && (
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] text-emerald-400 font-semibold">
                          Saved
                        </span>
                        {canManage && (
                          <button
                            type="button"
                            onClick={() => {
                              setClearAwsSecretKey(true)
                              setAwsSecretKey('')
                            }}
                            className="text-[10px] text-red-400 hover:underline"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                  <input
                    type="password"
                    disabled={!canManage || clearAwsSecretKey}
                    value={awsSecretKey}
                    onChange={(e) => setAwsSecretKey(e.target.value)}
                    placeholder={
                      hasAwsSecret
                        ? '•••••••• (keep saved)'
                        : 'AWS Secret Access Key'
                    }
                    className="w-full px-3 py-1.5 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-[var(--cp-text-1,#FFF)] disabled:opacity-50"
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* Probe Result Banner */}
        {testResult && (
          <div
            className={`p-3 rounded-xl border text-xs flex items-start gap-2.5 ${
              testResult.ok
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
                : 'bg-red-500/10 border-red-500/30 text-red-200'
            }`}
          >
            {testResult.ok ? (
              <CheckCircle2 size={15} className="text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <XCircle size={15} className="text-red-400 shrink-0 mt-0.5" />
            )}
            <div className="space-y-0.5">
              <p className="font-semibold">
                {testResult.ok
                  ? `Connected to ${testResult.provider} (${testResult.model}) in ${testResult.latencyMs}ms`
                  : `Connection test failed (${testResult.provider})`}
              </p>
              {testResult.preview && (
                <p className="text-[11px] opacity-85">
                  Preview reply: &ldquo;{testResult.preview}&rdquo;
                </p>
              )}
              {testResult.error && (
                <p className="text-[11px] opacity-90">{testResult.error}</p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Agent Persona & Automation Settings */}
      <div className="p-5 rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-[var(--cp-border,#222)]">
          <div className="flex items-center gap-2">
            <Bot size={16} className="text-[#10B981]" />
            <h3 className="text-sm font-bold text-[var(--cp-text-1,#FFF)]">
              Conversation AI Employee Settings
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
            Enable Autonomous Replies
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
              Agent Display Name
            </label>
            <input
              type="text"
              disabled={!canManage}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Studio Concierge"
              className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-sm text-[var(--cp-text-1,#FFF)] disabled:opacity-60"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
              Temperature (0 – 2)
            </label>
            <input
              type="number"
              step="0.1"
              min="0"
              max="2"
              disabled={!canManage}
              value={temperature}
              onChange={(e) => setTemperature(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-sm text-[var(--cp-text-1,#FFF)] disabled:opacity-60"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
              Max Tokens Per Reply
            </label>
            <input
              type="number"
              min="50"
              max="2000"
              disabled={!canManage}
              value={maxTokensPerReply}
              onChange={(e) => setMaxTokensPerReply(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-sm text-[var(--cp-text-1,#FFF)] disabled:opacity-60"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
            System Prompt & Persona Instructions
          </label>
          <textarea
            rows={4}
            disabled={!canManage}
            value={systemPrompt}
            onChange={(e) => setSystemPrompt(e.target.value)}
            placeholder="You are a warm, concise assistant representing our business..."
            className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-[var(--cp-text-1,#FFF)] focus:outline-none focus:border-[var(--cp-primary,#10B981)] disabled:opacity-60"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-2">
              Enabled Auto-Reply Channels
            </label>
            <div className="flex flex-wrap gap-2">
              {(['WHATSAPP', 'SMS', 'IN_APP'] as CpAiMessagingChannel[]).map(
                (ch) => {
                  const checked = enabledChannels.includes(ch)
                  return (
                    <button
                      key={ch}
                      type="button"
                      disabled={!canManage}
                      onClick={() => toggleChannel(ch)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                        checked
                          ? 'bg-[var(--cp-primary,#10B981)]/15 border-[var(--cp-primary,#10B981)] text-[#10B981]'
                          : 'bg-[var(--cp-surface-2,#1A1A1A)] border-[var(--cp-border,#222)] text-[var(--cp-text-3,#888)]'
                      }`}
                    >
                      {ch}
                    </button>
                  )
                },
              )}
            </div>
          </div>

          <div className="space-y-2">
            <label className="flex items-center gap-2 text-xs font-medium text-[var(--cp-text-1,#FFF)] cursor-pointer select-none">
              <input
                type="checkbox"
                disabled={!canManage}
                checked={allowBookingTool}
                onChange={(e) => setAllowBookingTool(e.target.checked)}
                className="rounded border-[var(--cp-border,#333)] bg-[var(--cp-surface-2,#1A1A1A)] text-[#10B981]"
              />
              Allow AI to check calendar availability & book appointments
            </label>

            {calendars.length > 0 && (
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
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
              Human Handoff Trigger Keywords (comma-separated)
            </label>
            <input
              type="text"
              disabled={!canManage}
              value={handoffKeywords}
              onChange={(e) => setHandoffKeywords(e.target.value)}
              placeholder="human, agent, representative, support, manager"
              className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-[var(--cp-text-1,#FFF)] disabled:opacity-60"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
              Confidence Threshold (0 – 1)
            </label>
            <input
              type="number"
              step="0.05"
              min="0"
              max="1"
              disabled={!canManage}
              value={confidenceThreshold}
              onChange={(e) => setConfidenceThreshold(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-[var(--cp-text-1,#FFF)] disabled:opacity-60"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[var(--cp-text-2,#AAA)] mb-1">
            Handoff / Fallback Message (optional)
          </label>
          <input
            type="text"
            disabled={!canManage}
            value={fallbackMessage}
            onChange={(e) => setFallbackMessage(e.target.value)}
            placeholder="A member of our team will follow up with you shortly."
            className="w-full px-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-[var(--cp-text-1,#FFF)] disabled:opacity-60"
          />
        </div>

        {canManage && (
          <div className="flex justify-end pt-2 border-t border-[var(--cp-border,#222)]">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--cp-primary,#10B981)] hover:opacity-90 text-white text-xs font-semibold disabled:opacity-50"
            >
              <Save size={14} />
              {saving ? 'Saving...' : 'Save AI Configuration'}
            </button>
          </div>
        )}
      </div>
    </form>
  )
}
