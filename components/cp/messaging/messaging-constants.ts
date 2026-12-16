import type {
  CpChannelProvider,
  CpMessagingChannel,
} from '@/lib/types/cp'

export const MESSAGING_CHANNEL_META: Record<
  CpMessagingChannel,
  {
    label: string
    badgeClass: string
    dotClass: string
  }
> = {
  SMS: {
    label: 'SMS',
    badgeClass: 'bg-blue-500/15 text-blue-400 border border-blue-500/30',
    dotClass: 'bg-blue-400',
  },
  WHATSAPP: {
    label: 'WhatsApp',
    badgeClass: 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30',
    dotClass: 'bg-emerald-400',
  },
  IN_APP: {
    label: 'In-App',
    badgeClass: 'bg-purple-500/15 text-purple-400 border border-purple-500/30',
    dotClass: 'bg-purple-400',
  },
}

export const CHANNEL_PROVIDER_META: Record<
  CpChannelProvider,
  {
    label: string
    channel: 'SMS' | 'WHATSAPP'
    description: string
  }
> = {
  TERMII: {
    label: 'Termii SMS',
    channel: 'SMS',
    description: 'Transactional & promotional SMS delivery via Termii.',
  },
  META_WHATSAPP: {
    label: 'Meta WhatsApp Cloud API',
    channel: 'WHATSAPP',
    description: 'Official WhatsApp Business Cloud API messaging & webhooks.',
  },
}

export function isQuotaExceededError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false
  const candidate = err as { status?: number; message?: string }
  if (candidate.status === 402) return true
  const msg = candidate.message?.toLowerCase() ?? ''
  return (
    msg.includes('quota') ||
    msg.includes('insufficient credit') ||
    msg.includes('payment required')
  )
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
