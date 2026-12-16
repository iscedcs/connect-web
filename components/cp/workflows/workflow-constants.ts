import type {
  CpWorkflowActionType,
  CpWorkflowConditionOperator,
  CpWorkflowTriggerType,
} from '@/lib/types/cp'

export interface TriggerOption {
  value: CpWorkflowTriggerType
  label: string
  category: 'CRM' | 'Appointments' | 'Proposals' | 'Messaging & Calls' | 'Other'
}

export const WORKFLOW_TRIGGERS: TriggerOption[] = [
  { value: 'LEAD_CREATED', label: 'Lead Created', category: 'CRM' },
  { value: 'LEAD_STAGE_CHANGED', label: 'Lead Stage Changed', category: 'CRM' },
  { value: 'TAG_ADDED', label: 'Tag Added', category: 'CRM' },
  { value: 'TAG_REMOVED', label: 'Tag Removed', category: 'CRM' },
  { value: 'APPOINTMENT_BOOKED', label: 'Appointment Booked', category: 'Appointments' },
  { value: 'APPOINTMENT_RESCHEDULED', label: 'Appointment Rescheduled', category: 'Appointments' },
  { value: 'APPOINTMENT_CANCELLED', label: 'Appointment Cancelled', category: 'Appointments' },
  { value: 'PROPOSAL_SENT', label: 'Proposal Sent', category: 'Proposals' },
  { value: 'PROPOSAL_SIGNED', label: 'Proposal Signed', category: 'Proposals' },
  { value: 'PROPOSAL_DECLINED', label: 'Proposal Declined', category: 'Proposals' },
  { value: 'MESSAGE_RECEIVED', label: 'Message Received', category: 'Messaging & Calls' },
  { value: 'CALL_MISSED', label: 'Missed Call', category: 'Messaging & Calls' },
  { value: 'CALL_COMPLETED', label: 'Call Completed', category: 'Messaging & Calls' },
  { value: 'CARD_TAPPED', label: 'NFC Card Tapped', category: 'Other' },
  { value: 'FORM_SUBMITTED', label: 'Form / Survey Submitted', category: 'Other' },
  { value: 'INVOICE_OVERDUE', label: 'Invoice Overdue', category: 'Other' },
  { value: 'REVIEW_RECEIVED', label: 'Review Received', category: 'Other' },
]

export const WORKFLOW_ACTIONS: Array<{
  value: CpWorkflowActionType
  label: string
  description: string
}> = [
  { value: 'SEND_EMAIL', label: 'Send Email', description: 'Email the lead, client, or custom address' },
  { value: 'SEND_NOTIFICATION', label: 'Send In-App Notification', description: 'Notify assigned or selected staff' },
  { value: 'ASSIGN_STAFF', label: 'Assign Staff', description: 'Assign lead/client to a team member' },
  { value: 'MOVE_PIPELINE_STAGE', label: 'Move Pipeline Stage', description: 'Move lead to another pipeline stage' },
  { value: 'ADD_TAG', label: 'Add Tag(s)', description: 'Attach tags to lead or client' },
  { value: 'REMOVE_TAG', label: 'Remove Tag(s)', description: 'Detach tags from lead or client' },
  { value: 'SEND_SMS', label: 'Send SMS', description: 'Send SMS via configured messaging channel' },
  { value: 'SEND_WHATSAPP', label: 'Send WhatsApp', description: 'Send WhatsApp message to contact' },
  { value: 'REQUEST_REVIEW', label: 'Request Review', description: 'Send a review invite via Email, SMS, or WhatsApp' },
]

export const CONDITION_OPERATORS: Array<{
  value: CpWorkflowConditionOperator
  label: string
}> = [
  { value: 'EQUALS', label: 'Equals' },
  { value: 'NOT_EQUALS', label: 'Not Equals' },
  { value: 'CONTAINS', label: 'Contains' },
  { value: 'IN', label: 'In List' },
  { value: 'EXISTS', label: 'Exists (Non-empty)' },
  { value: 'GT', label: 'Greater Than' },
  { value: 'LT', label: 'Less Than' },
  { value: 'HAS_TAG', label: 'Has Tag' },
  { value: 'IN_STAGE', label: 'In Pipeline Stage' },
  { value: 'IN_PIPELINE', label: 'In Pipeline' },
]

export function formatTriggerLabel(trigger: CpWorkflowTriggerType): string {
  return WORKFLOW_TRIGGERS.find((t) => t.value === trigger)?.label ?? trigger
}

export function formatDelayLabel(ms: number): string {
  if (ms >= 86_400_000 && ms % 86_400_000 === 0) {
    const d = ms / 86_400_000
    return `${d} day${d === 1 ? '' : 's'}`
  }
  if (ms >= 3_600_000 && ms % 3_600_000 === 0) {
    const h = ms / 3_600_000
    return `${h} hour${h === 1 ? '' : 's'}`
  }
  if (ms >= 60_000 && ms % 60_000 === 0) {
    const m = ms / 60_000
    return `${m} minute${m === 1 ? '' : 's'}`
  }
  return `${Math.round(ms / 1000)}s`
}
