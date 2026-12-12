import type {
  CpAiContentType,
  CpAiConversationMode,
  CpAiProvider,
  CpAiTone,
} from '@/lib/types/cp'

export const AI_PROVIDER_META: Record<
  CpAiProvider,
  {
    label: string
    defaultModel: string
    description: string
  }
> = {
  GEMINI: {
    label: 'Google Gemini',
    defaultModel: 'gemini-2.5-flash',
    description: 'Google Generative Language OpenAI-compatible API.',
  },
  OPENAI: {
    label: 'OpenAI',
    defaultModel: 'gpt-4o-mini',
    description: 'GPT-4o, GPT-4.1, and reasoning models via api.openai.com.',
  },
  ANTHROPIC: {
    label: 'Anthropic Claude',
    defaultModel: 'claude-opus-5',
    description: 'Claude API using your own Anthropic console key.',
  },
  CUSTOM_OPENAI: {
    label: 'Custom OpenAI-Compatible',
    defaultModel: 'gpt-4o-mini',
    description: 'OpenRouter, Groq, Together AI, vLLM, or any HTTPS endpoint.',
  },
  SAGEMAKER: {
    label: 'AWS SageMaker Endpoint',
    defaultModel: 'sagemaker-default',
    description: 'Direct AWS SigV4 Runtime or HTTPS OpenAI-compatible proxy.',
  },
}

export const AI_CONTENT_TYPES: Array<{
  value: CpAiContentType
  label: string
}> = [
  { value: 'EMAIL_CAMPAIGN', label: 'Email Campaign' },
  { value: 'WHATSAPP_REPLY', label: 'WhatsApp Reply' },
  { value: 'SMS_REPLY', label: 'SMS Reply' },
  { value: 'PROPOSAL_COPY', label: 'Proposal Scope Copy' },
  { value: 'SERVICE_DESCRIPTION', label: 'Service Description' },
]

export const AI_TONES: Array<{ value: CpAiTone; label: string }> = [
  { value: 'PROFESSIONAL', label: 'Professional' },
  { value: 'FRIENDLY', label: 'Friendly' },
  { value: 'PERSUASIVE', label: 'Persuasive' },
  { value: 'CONCISE', label: 'Concise' },
]

export const CONVERSATION_AI_MODES: Array<{
  value: CpAiConversationMode
  label: string
  description: string
}> = [
  {
    value: 'AUTO',
    label: 'Auto Reply',
    description: 'AI automatically replies to inbound messages.',
  },
  {
    value: 'SUGGEST_ONLY',
    label: 'Suggest Only',
    description: 'Staff generates AI draft replies on demand.',
  },
  {
    value: 'PAUSED',
    label: 'Paused',
    description: 'AI disabled for this conversation.',
  },
  {
    value: 'HANDED_OFF',
    label: 'Human Handoff',
    description: 'Escalated to a human team member.',
  },
]

export type AiErrorKind = 'QUOTA' | 'PLUGIN_DISABLED' | 'UNCONFIGURED' | 'OTHER'

export function classifyAiError(err: unknown): {
  kind: AiErrorKind
  message: string
} {
  const status =
    err && typeof err === 'object' ? (err as { status?: number }).status : undefined
  const message =
    err instanceof Error ? err.message : 'AI request failed unexpectedly'
  const lower = message.toLowerCase()

  if (status === 402 || lower.includes('quota') || lower.includes('credit')) {
    return { kind: 'QUOTA', message }
  }
  if (
    status === 403 ||
    lower.includes('ai plugin is disabled') ||
    lower.includes('billing settings')
  ) {
    return { kind: 'PLUGIN_DISABLED', message }
  }
  if (
    status === 503 ||
    lower.includes('not configured') ||
    lower.includes('credentials')
  ) {
    return { kind: 'UNCONFIGURED', message }
  }
  return { kind: 'OTHER', message }
}

export function extractArray<T>(payload: unknown, keys: string[] = ['data']): T[] {
  if (Array.isArray(payload)) return payload as T[]
  if (payload && typeof payload === 'object') {
    const record = payload as Record<string, unknown>
    for (const k of keys) {
      if (Array.isArray(record[k])) return record[k] as T[]
    }
  }
  return []
}
