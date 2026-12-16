// ── LYNCON Plus shared types ──

export type CpRole = 'CREATOR' | 'WORKSPACE_ADMIN' | 'STAFF' | 'CLIENT'

export interface CpContext {
  workspaceId: string
  workspaceSlug: string
  organizationId: string
  role: CpRole
  memberId: string
  staffProfileId?: string
  clientId?: string
}

export interface CpWorkspace {
  id: string
  slug: string
  name: string
  logo?: string
  category?: string
  address?: string
  phone?: string
  email?: string
  naicsCode?: string
  description?: string
  status: 'ACTIVE' | 'SUSPENDED' | 'ARCHIVED'
  organizationId: string
  role?: CpRole
  memberId?: string
  createdAt: string
  updatedAt: string
}

export interface CpStaffMember {
  id: string
  workspaceId?: string
  userId?: string
  name: string
  email: string
  avatar?: string
  jobTitle?: string
  department?: string
  role: CpRole
  status: 'ACTIVE' | 'SUSPENDED' | 'INACTIVE'
  joinedAt?: string
  createdAt?: string
}

export interface CpInvoice {
  id: string
  workspaceId?: string
  invoiceNumber: string
  clientId?: string
  clientName?: string
  clientEmail?: string
  lineItems: CpLineItem[]
  subtotal: number
  tax: number
  discount?: number
  shipping?: number
  total: number
  status: 'DRAFT' | 'SENT' | 'UNPAID' | 'PAID' | 'OVERDUE' | 'CANCELLED'
  dueDate?: string
  instructions?: string
  payTo?: string
  createdById?: string
  createdByName?: string
  createdAt: string
  updatedAt?: string
}

export interface CpLineItem {
  id?: string
  description: string
  quantity: number
  unitPrice: number
  total: number
}

export type AppointmentType = 'ONSITE' | 'REMOTE'
export type AppointmentStatus = 'PENDING' | 'CONFIRMED' | 'SCHEDULED' | 'COMPLETED' | 'CANCELLED'

export interface CpAppointment {
  id: string
  workspaceId?: string
  title: string
  clientId?: string
  clientName: string
  clientEmail?: string
  staffId?: string
  staffName?: string
  staffAvatar?: string
  type: AppointmentType
  status: AppointmentStatus
  scheduledAt: string
  durationMinutes?: number
  duration?: number
  location?: string
  meetingUrl?: string
  meetingLink?: string
  platform?: 'GOOGLE_MEET' | 'ZOOM' | 'CUSTOM'
  notes?: string
  createdAt: string
}

export interface CpLead {
  id: string
  workspaceId?: string
  name: string
  email?: string
  phone?: string
  source?: 'CARD_TAP' | 'FORM_SUBMIT' | 'MANUAL' | 'NFC Tap' | 'Public Booking' | string
  status: 'NEW' | 'CONTACTED' | 'VALIDATED' | 'REJECTED'
  assignedStaffId?: string
  assignedStaffName?: string
  assignedStaffAvatar?: string
  notes?: string
  createdAt: string
  updatedAt?: string
}

export interface CpClient {
  id: string
  workspaceId?: string
  name: string
  email?: string
  phone?: string
  company?: string
  avatar?: string
  assignedStaffId?: string
  assignedStaffName?: string
  assignedStaffAvatar?: string
  status?: 'ACTIVE' | 'INACTIVE'
  clientSince?: string
  createdAt: string
  appointments?: CpAppointment[]
  invoices?: CpInvoice[]
}

export interface CpAttendanceRecord {
  id: string
  workspaceId?: string
  staffId?: string
  staffName: string
  staffAvatar?: string
  date?: string
  checkIn: string
  checkOut?: string
  hoursWorked?: number
  overtime?: number
  status: 'CHECKED_IN' | 'CHECKED_OUT' | 'ON_TIME' | 'LATE' | 'ABSENT' | 'AUTO'
  overriddenBy?: string
  overriddenAt?: string
  overrideReason?: string
}

export interface CpConnectCard {
  id: string
  workspaceId: string
  cardCode: string
  status: 'ACTIVE' | 'UNASSIGNED' | 'SUSPENDED' | 'LOST'
  assignedToId?: string
  assignedToName?: string
  pairedById?: string
  pairedByName?: string
  pairedAt?: string
  tapConfig?: {
    enableBook: boolean
    enableSave: boolean
    enableView: boolean
  }
  deviceId?: string
}

export interface CpChatAttachment {
  url: string
  storageKey: string
  name: string
  type: string
  size: number
}

export interface CpPresignAttachmentResponse {
  uploadUrl: string
  storageKey: string
  publicUrl: string
  expiresAt: string
}

export interface CpConversationLastMessage {
  content?: string
  createdAt?: string
  senderRole?: string
}

export interface CpConversation {
  id: string
  workspaceId?: string
  type?: 'WORKSPACE_GROUP' | 'DIRECT' | 'CLIENT_STAFF'
  isGroup?: boolean
  name?: string | null
  lastMessage?: string | CpConversationLastMessage | null
  lastMessageAt?: string | null
  unreadCount?: number
  participants?: CpConversationParticipant[]
  isPinned?: boolean
  updatedAt?: string
}

export interface CpConversationParticipant {
  id: string
  name: string
  avatar?: string
  role?: CpRole
}

export interface CpMessage {
  id: string
  conversationId: string
  senderId?: string
  senderName?: string
  senderRole?: 'STAFF' | 'CLIENT' | string
  senderAvatar?: string
  type?: 'TEXT' | 'IMAGE' | 'AUDIO' | 'FILE' | 'SYSTEM'
  content: string
  attachments?: CpChatAttachment[] | null
  fileUrl?: string
  isSystem?: boolean
  createdAt: string
  readBy?: string[]
}

export interface CpNotification {
  id: string
  workspaceId: string
  type: 'LEAD_ADDED' | 'INVOICE_SENT' | 'APPOINTMENT_BOOKED' | 'STAFF_JOINED' | 'PAYMENT_RECEIVED'
  title: string
  body?: string
  source?: string
  read: boolean
  actionUrl?: string
  createdAt: string
}

export interface CpAnalytics {
  profileViews: number
  followers?: number
  taps?: number
  tapCount?: number
  leadsCaptured?: number
  activeDevices?: number
  activeStaff?: number
  trends?: {
    profileViews: number
    followers: number
    tapCount: number
  }
}

export interface CpInvite {
  id: string
  email: string
  role: CpRole
  token?: string
  status: 'PENDING' | 'ACCEPTED' | 'EXPIRED' | 'REVOKED'
  expiresAt?: string
  createdAt: string
  workspaceName?: string
  workspaceLogo?: string
}

export interface CpJob {
  id: string
  title: string
  description?: string
  location?: string
  salaryRange?: string
  applicationsCount?: number
  createdAt: string
}

export interface CpApplication {
  id: string
  jobId: string
  applicantName: string
  applicantEmail: string
  coverLetter?: string
  status?: string
  createdAt: string
}

export interface CpTalent {
  id: string
  name: string
  title: string
  skills: string[]
  location?: string
  rating?: number
  avatar?: string
}

export interface AuditLog {
  id: string
  action: string
  actor: string
  actorEmail?: string
  targetResource: string
  ipAddress?: string
  createdAt: string
  status: 'SUCCESS' | 'FAILURE'
  title?: string
  description?: string
  workspaceId?: string
}

export type CpWorkflowStatus = 'DRAFT' | 'ACTIVE' | 'PAUSED' | 'ARCHIVED'

export type CpWorkflowTriggerType =
  | 'LEAD_CREATED'
  | 'LEAD_STAGE_CHANGED'
  | 'TAG_ADDED'
  | 'TAG_REMOVED'
  | 'APPOINTMENT_BOOKED'
  | 'APPOINTMENT_RESCHEDULED'
  | 'APPOINTMENT_CANCELLED'
  | 'PROPOSAL_SENT'
  | 'PROPOSAL_SIGNED'
  | 'PROPOSAL_DECLINED'
  | 'CARD_TAPPED'
  | 'FORM_SUBMITTED'
  | 'INVOICE_OVERDUE'
  | 'MESSAGE_RECEIVED'
  | 'CALL_MISSED'
  | 'CALL_COMPLETED'
  | 'REVIEW_RECEIVED'

export type CpWorkflowStepType =
  | 'ACTION'
  | 'DELAY'
  | 'CONDITION_IF_ELSE'
  | 'WEBHOOK'

export type CpWorkflowActionType =
  | 'SEND_EMAIL'
  | 'SEND_NOTIFICATION'
  | 'ASSIGN_STAFF'
  | 'MOVE_PIPELINE_STAGE'
  | 'ADD_TAG'
  | 'REMOVE_TAG'
  | 'SEND_SMS'
  | 'SEND_WHATSAPP'
  | 'REQUEST_REVIEW'

export type CpWorkflowConditionOperator =
  | 'EQUALS'
  | 'NOT_EQUALS'
  | 'CONTAINS'
  | 'IN'
  | 'EXISTS'
  | 'GT'
  | 'LT'
  | 'HAS_TAG'
  | 'IN_STAGE'
  | 'IN_PIPELINE'

export type CpWorkflowExecutionStatus =
  | 'RUNNING'
  | 'WAITING'
  | 'COMPLETED'
  | 'FAILED'
  | 'CANCELLED'

export interface CpWorkflowStep {
  id?: string
  clientKey: string
  name: string
  type: CpWorkflowStepType
  actionType?: CpWorkflowActionType | null
  config: Record<string, unknown>
  nextStepKey?: string | null
  trueStepKey?: string | null
  falseStepKey?: string | null
  positionX?: number
  positionY?: number
}

export interface CpWorkflow {
  id: string
  workspaceId: string
  name: string
  description?: string | null
  status: CpWorkflowStatus
  triggerType: CpWorkflowTriggerType
  triggerConfig?: Record<string, unknown>
  entryStepKey?: string | null
  allowReEntry: boolean
  version: number
  steps?: CpWorkflowStep[]
  _count?: {
    steps: number
    executions: number
  }
  createdAt: string
  updatedAt: string
}

export interface CpWorkflowStepLog {
  id: string
  executionId: string
  stepKey: string
  stepName: string
  stepType: CpWorkflowStepType
  status: 'SUCCESS' | 'FAILED' | 'WAITING' | 'SKIPPED'
  branchTaken?: 'TRUE' | 'FALSE' | null
  outputSummary?: Record<string, unknown> | null
  errorMessage?: string | null
  executedAt: string
}

export interface CpWorkflowExecution {
  id: string
  workspaceId: string
  workflowId: string
  workflowVersion: number
  triggerType: CpWorkflowTriggerType
  triggerPayload?: Record<string, unknown>
  entityType?: string | null
  entityId?: string | null
  status: CpWorkflowExecutionStatus
  currentStepKey?: string | null
  resumeAt?: string | null
  stepsExecuted: number
  errorMessage?: string | null
  completedAt?: string | null
  cancelledAt?: string | null
  createdAt: string
  workflow?: {
    id: string
    name: string
    triggerType: CpWorkflowTriggerType
  }
  logs?: CpWorkflowStepLog[]
}

export interface CpWorkflowTestResult {
  dryRun: boolean
  workflowId?: string
  stepsEvaluated?: number
  trace?: Array<{
    stepKey: string
    stepName: string
    type: CpWorkflowStepType
    actionType?: CpWorkflowActionType | null
    branchTaken?: 'TRUE' | 'FALSE'
    operator?: string
    simulatedDelayMs?: number
    simulated?: boolean
  }>
  execution?: CpWorkflowExecution | null
}
