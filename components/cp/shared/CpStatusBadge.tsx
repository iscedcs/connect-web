import { cn } from '@/lib/utils'

export type Status =
  | 'ACTIVE' | 'INACTIVE' | 'PAUSED' | 'ARCHIVED'
  | 'DRAFT' | 'SENT' | 'VIEWED' | 'SIGNED' | 'DECLINED' | 'EXPIRED'
  | 'PAID' | 'UNPAID' | 'OVERDUE' | 'CANCELLED'
  | 'PENDING' | 'CONFIRMED' | 'SCHEDULED' | 'RESCHEDULED' | 'COMPLETED'
  | 'RUNNING' | 'WAITING' | 'FAILED' | 'SUCCESS' | 'SKIPPED'
  | 'SUSPENDED' | 'NEW' | 'CONTACTED' | 'VALIDATED' | 'REJECTED'
  | 'ON_TIME' | 'LATE' | 'ABSENT' | 'AUTO' | 'CHECKED_IN' | 'CHECKED_OUT'
  | 'UNASSIGNED' | 'LOST' | 'DISCONNECTED' | 'ERROR'
  | 'SENDING' | 'QUEUED' | 'DELIVERED' | 'READ' | 'OPENED' | 'CLICKED'
  | 'BOUNCED' | 'UNSUBSCRIBED' | 'COMPLAINED'
  | 'USAGE_DEBIT' | 'CREDIT_GRANT' | 'CREDIT_TOPUP' | 'INBOUND' | 'OUTBOUND'
  | (string & {})

const statusConfig: Record<
  string,
  { label: string; bg: string; text: string }
> = {
  ACTIVE:       { label: 'Active',       bg: 'bg-[var(--cp-primary,#10B981)]/15', text: 'text-[var(--cp-primary,#10B981)]' },
  INACTIVE:     { label: 'Inactive',     bg: 'bg-[var(--cp-text-3,#555)]/15',  text: 'text-[var(--cp-text-3,#555)]' },
  DRAFT:        { label: 'Draft',        bg: 'bg-[var(--cp-text-3,#555)]/15',  text: 'text-[var(--cp-text-3,#555)]' },
  SENT:         { label: 'Sent',         bg: 'bg-blue-500/15',                  text: 'text-blue-400' },
  SENDING:      { label: 'Sending',      bg: 'bg-amber-500/15',                 text: 'text-amber-400' },
  QUEUED:       { label: 'Queued',       bg: 'bg-amber-500/15',                 text: 'text-amber-400' },
  DELIVERED:    { label: 'Delivered',    bg: 'bg-[var(--cp-primary,#10B981)]/15', text: 'text-[var(--cp-primary,#10B981)]' },
  READ:         { label: 'Read',         bg: 'bg-[var(--cp-primary,#10B981)]/15', text: 'text-[var(--cp-primary,#10B981)]' },
  OPENED:       { label: 'Opened',       bg: 'bg-emerald-500/15',               text: 'text-emerald-400' },
  CLICKED:      { label: 'Clicked',      bg: 'bg-cyan-500/15',                  text: 'text-cyan-400' },
  BOUNCED:      { label: 'Bounced',      bg: 'bg-orange-500/15',                text: 'text-orange-400' },
  FAILED:       { label: 'Failed',       bg: 'bg-red-500/15',                   text: 'text-red-400' },
  UNSUBSCRIBED: { label: 'Unsubscribed', bg: 'bg-neutral-500/15',               text: 'text-neutral-300' },
  COMPLAINED:   { label: 'Complained',   bg: 'bg-red-500/15',                   text: 'text-red-400' },
  ERROR:        { label: 'Error',        bg: 'bg-red-500/15',                   text: 'text-red-400' },
  USAGE_DEBIT:  { label: 'Usage Debit',  bg: 'bg-amber-500/15',                 text: 'text-amber-400' },
  CREDIT_GRANT: { label: 'Credit Grant', bg: 'bg-[var(--cp-primary,#10B981)]/15', text: 'text-[var(--cp-primary,#10B981)]' },
  CREDIT_TOPUP: { label: 'Credit Topup', bg: 'bg-blue-500/15',                  text: 'text-blue-400' },
  INBOUND:      { label: 'Inbound',      bg: 'bg-sky-500/15',                   text: 'text-sky-400' },
  OUTBOUND:     { label: 'Outbound',     bg: 'bg-[var(--cp-primary,#10B981)]/15', text: 'text-[var(--cp-primary,#10B981)]' },
  PAID:         { label: 'Paid',         bg: 'bg-[var(--cp-primary,#10B981)]/15', text: 'text-[var(--cp-primary,#10B981)]' },
  UNPAID:     { label: 'Unpaid',      bg: 'bg-amber-500/15',            text: 'text-amber-400' },
  OVERDUE:    { label: 'Overdue',     bg: 'bg-red-500/15',              text: 'text-red-400' },
  CANCELLED:  { label: 'Cancelled',   bg: 'bg-[var(--cp-text-3,#555)]/15',  text: 'text-[var(--cp-text-3,#555)]' },
  PENDING:    { label: 'Pending',     bg: 'bg-amber-500/15',            text: 'text-amber-400' },
  CONFIRMED:  { label: 'Confirmed',   bg: 'bg-[var(--cp-primary,#10B981)]/15', text: 'text-[var(--cp-primary,#10B981)]' },
  SCHEDULED:  { label: 'Scheduled',   bg: 'bg-[var(--cp-primary,#10B981)]/15', text: 'text-[var(--cp-primary,#10B981)]' },
  COMPLETED:  { label: 'Completed',   bg: 'bg-[var(--cp-primary,#10B981)]/15', text: 'text-[var(--cp-primary,#10B981)]' },
  SUSPENDED:  { label: 'Suspended',   bg: 'bg-red-500/15',              text: 'text-red-400' },
  NEW:        { label: 'New',         bg: 'bg-blue-500/15',             text: 'text-blue-400' },
  CONTACTED:  { label: 'Contacted',   bg: 'bg-amber-500/15',            text: 'text-amber-400' },
  VALIDATED:  { label: 'Validated',   bg: 'bg-[var(--cp-primary,#10B981)]/15', text: 'text-[var(--cp-primary,#10B981)]' },
  REJECTED:   { label: 'Rejected',    bg: 'bg-red-500/15',              text: 'text-red-400' },
  ON_TIME:    { label: 'On time',     bg: 'bg-[var(--cp-primary,#10B981)]/15', text: 'text-[var(--cp-primary,#10B981)]' },
  CHECKED_IN: { label: 'Checked In',  bg: 'bg-[var(--cp-primary,#10B981)]/15', text: 'text-[var(--cp-primary,#10B981)]' },
  CHECKED_OUT:{ label: 'Checked Out', bg: 'bg-[var(--cp-text-3,#555)]/15',  text: 'text-[var(--cp-text-3,#555)]' },
  LATE:       { label: 'Late',        bg: 'bg-amber-500/15',            text: 'text-amber-400' },
  ABSENT:     { label: 'Absent',      bg: 'bg-red-500/15',              text: 'text-red-400' },
  AUTO:       { label: 'Auto',        bg: 'bg-[var(--cp-text-3,#555)]/15',  text: 'text-[var(--cp-text-3,#555)]' },
  UNASSIGNED:  { label: 'Unassigned',  bg: 'bg-[var(--cp-text-3,#555)]/15',  text: 'text-[var(--cp-text-3,#555)]' },
  LOST:        { label: 'Lost',        bg: 'bg-red-500/15',              text: 'text-red-400' },
  VIEWED:      { label: 'Viewed',      bg: 'bg-purple-500/15',           text: 'text-purple-400' },
  SIGNED:      { label: 'Signed',      bg: 'bg-[var(--cp-primary,#10B981)]/15', text: 'text-[var(--cp-primary,#10B981)]' },
  DECLINED:    { label: 'Declined',    bg: 'bg-red-500/15',              text: 'text-red-400' },
  EXPIRED:     { label: 'Expired',     bg: 'bg-amber-500/15',            text: 'text-amber-400' },
  RESCHEDULED: { label: 'Rescheduled', bg: 'bg-amber-500/15',            text: 'text-amber-400' },
  DISCONNECTED:{ label: 'Disconnected',bg: 'bg-[var(--cp-text-3,#555)]/15',  text: 'text-[var(--cp-text-3,#555)]' },
  PAUSED:      { label: 'Paused',      bg: 'bg-amber-500/15',            text: 'text-amber-400' },
  ARCHIVED:    { label: 'Archived',    bg: 'bg-[var(--cp-text-3,#555)]/15',  text: 'text-[var(--cp-text-3,#555)]' },
  RUNNING:     { label: 'Running',     bg: 'bg-blue-500/15',             text: 'text-blue-400' },
  WAITING:     { label: 'Waiting',     bg: 'bg-purple-500/15',           text: 'text-purple-400' },
  SUCCESS:     { label: 'Success',     bg: 'bg-[var(--cp-primary,#10B981)]/15', text: 'text-[var(--cp-primary,#10B981)]' },
  SKIPPED:     { label: 'Skipped',     bg: 'bg-[var(--cp-text-3,#555)]/15',  text: 'text-[var(--cp-text-3,#555)]' },
}

interface Props {
  status: Status
  className?: string
}

export function CpStatusBadge({ status, className }: Props) {
  const cfg = statusConfig[status] ?? {
    label: status,
    bg:    'bg-[var(--cp-text-3,#555)]/15',
    text:  'text-[var(--cp-text-3,#555)]',
  }

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium',
        cfg.bg,
        cfg.text,
        className,
      )}
    >
      {cfg.label}
    </span>
  )
}
