import type { CpEmailCampaignStatus, CpUsageChannel } from '@/lib/types/cp'

export const CAMPAIGN_STATUS_FILTERS: Array<{
  value: 'ALL' | CpEmailCampaignStatus
  label: string
}> = [
  { value: 'ALL', label: 'All' },
  { value: 'DRAFT', label: 'Draft' },
  { value: 'SCHEDULED', label: 'Scheduled' },
  { value: 'SENDING', label: 'Sending' },
  { value: 'SENT', label: 'Sent' },
  { value: 'CANCELLED', label: 'Cancelled' },
  { value: 'FAILED', label: 'Failed' },
]

export const CAMPAIGN_MERGE_TAGS = [
  { token: '{{firstName}}', label: 'First Name' },
  { token: '{{recipientName}}', label: 'Full Name' },
  { token: '{{workspace.name}}', label: 'Workspace Name' },
]

export const METERING_CHANNEL_META: Record<
  CpUsageChannel,
  {
    label: string
    unitLabel: string
    accentText: string
    barBg: string
  }
> = {
  EMAIL: {
    label: 'Email Campaigns',
    unitLabel: 'emails',
    accentText: 'text-blue-400',
    barBg: 'bg-blue-500',
  },
  SMS: {
    label: 'Outbound SMS',
    unitLabel: 'messages',
    accentText: 'text-cyan-400',
    barBg: 'bg-cyan-500',
  },
  WHATSAPP: {
    label: 'WhatsApp Messages',
    unitLabel: 'messages',
    accentText: 'text-emerald-400',
    barBg: 'bg-cp-primary',
  },
  AI_TOKENS: {
    label: 'AI Assistant Tokens',
    unitLabel: 'tokens',
    accentText: 'text-purple-400',
    barBg: 'bg-purple-500',
  },
}
