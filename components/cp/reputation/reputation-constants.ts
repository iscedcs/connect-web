import type { CpReputationProvider, CpReviewRequestChannel } from '@/lib/types/cp'

export const REPUTATION_PROVIDERS: Array<{
  value: CpReputationProvider
  label: string
  hint: string
}> = [
  {
    value: 'GOOGLE',
    label: 'Google Business Profile',
    hint: 'Sync reviews & push replies via Google My Business API or manual review URL.',
  },
  {
    value: 'FACEBOOK',
    label: 'Facebook Page Reviews',
    hint: 'Connect your Facebook Page review link & Page access token.',
  },
  {
    value: 'MANUAL',
    label: 'Manual / Custom Link',
    hint: 'Track Trustpilot, Clutch, or direct testimonial links manually.',
  },
]

export const REVIEW_REPLY_TONES = [
  { value: 'WARM', label: 'Warm & Thankful' },
  { value: 'PROFESSIONAL', label: 'Professional' },
  { value: 'EMPATHETIC', label: 'Empathetic' },
  { value: 'CONCISE', label: 'Short & Concise' },
]

export const REVIEW_REQUEST_CHANNELS: Array<{
  value: CpReviewRequestChannel
  label: string
}> = [
  { value: 'EMAIL', label: 'Email' },
  { value: 'WHATSAPP', label: 'WhatsApp' },
  { value: 'SMS', label: 'SMS' },
]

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

export function isQuotaOrAiBlockedError(err: unknown): {
  kind: 'QUOTA' | 'PLUGIN_DISABLED' | 'UNCONFIGURED' | 'OTHER'
  message: string
} {
  const status =
    err && typeof err === 'object' ? (err as { status?: number }).status : undefined
  const message =
    err instanceof Error ? err.message : 'Request failed unexpectedly'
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
