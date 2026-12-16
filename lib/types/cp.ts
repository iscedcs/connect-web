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

export type CpPipelineStageCategory = 'OPEN' | 'WON' | 'LOST'

export interface CpTag {
  id: string
  name: string
  slug: string
  color: string
  _count?: {
    leadTags: number
    clientTags: number
  }
}

export interface CpPipelineStage {
  id: string
  pipelineId: string
  name: string
  position: number
  color: string
  winProbability: number
  category: CpPipelineStageCategory
  leadCount?: number
  totalDealValue?: string
}

export interface CpPipeline {
  id: string
  workspaceId: string
  name: string
  description?: string | null
  isDefault: boolean
  stages: CpPipelineStage[]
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
  pipelineId?: string | null
  stageId?: string | null
  stageOrder?: number
  dealValue?: string | null
  currency?: string
  stageEnteredAt?: string | null
  pipeline?: { id: string; name: string } | null
  stage?: {
    id: string
    name: string
    color: string
    category: CpPipelineStageCategory
    winProbability: number
  } | null
  tags?: CpTag[]
  createdAt: string
  updatedAt?: string
}

export interface CpPipelineBoardStage {
  id: string
  name: string
  position: number
  color: string
  winProbability: number
  category: CpPipelineStageCategory
  leadCount: number
  totalDealValue: string
  weightedDealValue: string
  leads: CpLead[]
}

export interface CpPipelineBoard {
  pipeline: {
    id: string
    name: string
    description?: string | null
    isDefault: boolean
  }
  summary: {
    totalLeads: number
    totalDealValue: string
    totalWeightedDealValue: string
  }
  stages: CpPipelineBoardStage[]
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
  tags?: CpTag[]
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

export type CpCalendarMode = 'PERSONAL' | 'ROUND_ROBIN' | 'COLLECTIVE'
export type CpRoundRobinStrategy = 'LEAST_RECENTLY_ASSIGNED' | 'WEIGHTED'

export interface CpCalendarMember {
  id: string
  staffId: string
  weight: number
  priority: number
  isActive: boolean
  staff?: {
    id: string
    name: string
    email: string
    photo?: string | null
    jobTitle?: string | null
  }
}

export interface CpCalendar {
  id: string
  workspaceId: string
  name: string
  slug: string
  description?: string | null
  mode: CpCalendarMode
  roundRobinStrategy: CpRoundRobinStrategy
  timezone: string
  slotDurationMins: number
  slotIntervalMins: number
  bufferBeforeMins: number
  bufferAfterMins: number
  minNoticeMins: number
  maxBookingDaysAhead: number
  maxBookingsPerDay?: number | null
  autoConfirm: boolean
  isActive: boolean
  locationType?: string | null
  locationValue?: string | null
  reminderOffsetsMins?: number[] | null
  members: CpCalendarMember[]
}

export interface CpCalendarSlotDay {
  date: string
  slots: Array<{
    startsAt: string
    endsAt: string
    availableStaffCount: number
  }>
}

export interface CpCalendarSlotsResponse {
  calendarId: string
  timezone: string
  from: string
  to: string
  days: CpCalendarSlotDay[]
}

export interface CpStaffAvailabilityWindow {
  id?: string
  dayOfWeek: number
  startTime: string
  endTime: string
  timezone: string
  isActive: boolean
}

export interface CpStaffAvailabilityOverride {
  id: string
  date: string
  isUnavailable: boolean
  startTime?: string | null
  endTime?: string | null
  timezone?: string | null
  reason?: string | null
}

export interface CpStaffAvailability {
  staffId: string
  windows: CpStaffAvailabilityWindow[]
  overrides: CpStaffAvailabilityOverride[]
}

export interface CpCalendarConnection {
  id: string
  workspaceId: string
  staffId: string
  provider: 'GOOGLE' | 'MICROSOFT'
  externalAccountEmail?: string | null
  externalCalendarId?: string | null
  syncDirection: 'ONE_WAY_TO_EXTERNAL' | 'ONE_WAY_FROM_EXTERNAL' | 'TWO_WAY'
  status: string
  lastSyncedAt?: string | null
  lastSyncError?: string | null
  createdAt: string
}

export interface CpAppointmentReminder {
  id: string
  appointmentId: string
  offsetMinutes: number
  scheduledFor: string
  status: 'SCHEDULED' | 'SENT' | 'CANCELLED' | 'FAILED'
  sentAt?: string | null
  cancelledAt?: string | null
  errorMessage?: string | null
}

export type CpProposalStatus =
  | 'DRAFT'
  | 'SENT'
  | 'VIEWED'
  | 'SIGNED'
  | 'DECLINED'
  | 'EXPIRED'
  | 'CANCELLED'

export interface CpProposalSection {
  heading: string
  body: string
}

export interface CpProposalItem {
  id?: string
  description: string
  quantity: number | string
  unitPrice: number | string
  total?: number | string
  order?: number
}

export interface CpProposal {
  id: string
  workspaceId: string
  proposalNumber: string
  title: string
  status: CpProposalStatus
  leadId?: string | null
  clientId?: string | null
  recipientName: string
  recipientEmail?: string | null
  sections: CpProposalSection[]
  items: CpProposalItem[]
  subtotal: string | number
  taxAmount: string | number
  discountAmount: string | number
  totalAmount: string | number
  currency: string
  validUntil?: string | null
  notes?: string | null
  autoSendInvoice: boolean
  sentAt?: string | null
  viewedAt?: string | null
  signedAt?: string | null
  declinedAt?: string | null
  declineReason?: string | null
  signerName?: string | null
  signerEmail?: string | null
  signatureType?: 'DRAWN' | 'TYPED' | null
  lead?: { id: string; name: string; email?: string | null; status?: string } | null
  client?: { id: string; name: string; email?: string | null } | null
  convertedInvoice?: {
    id: string
    invoiceNumber: string
    status: string
    totalAmount: string | number
    currency: string
  } | null
  createdAt: string
}

export interface CpPublicProposal {
  id: string
  proposalNumber: string
  title: string
  status: CpProposalStatus
  recipientName: string
  sections: CpProposalSection[]
  items: CpProposalItem[]
  subtotal: string | number
  taxAmount: string | number
  discountAmount: string | number
  totalAmount: string | number
  currency: string
  validUntil?: string | null
  notes?: string | null
  signedAt?: string | null
  signerName?: string | null
  workspace: {
    name: string
    logo: string | null
    contactEmail: string | null
  }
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

// ─── Phase 3: Omnichannel Messaging (§10.18) ───────────────────

export type CpMessagingChannel = 'IN_APP' | 'SMS' | 'WHATSAPP'
export type CpChannelProvider = 'TERMII' | 'META_WHATSAPP'
export type CpChannelAccountStatus = 'ACTIVE' | 'INACTIVE' | 'ERROR'
export type CpMessageDirection = 'INBOUND' | 'OUTBOUND'
export type CpMessageDeliveryStatus =
  | 'QUEUED'
  | 'SENT'
  | 'DELIVERED'
  | 'READ'
  | 'FAILED'

export interface CpChannelAccount {
  id: string
  workspaceId: string
  provider: CpChannelProvider
  channel: 'SMS' | 'WHATSAPP'
  displayName: string
  phoneNumber?: string | null
  senderId?: string | null
  externalAccountId?: string | null
  verifyToken?: string | null
  isDefault: boolean
  status: CpChannelAccountStatus
  hasCredentials?: boolean
  hasWebhookSecret?: boolean
  webhookUrl?: string | null
  createdAt: string
  updatedAt?: string
}

export interface CpInboxMessage {
  id: string
  conversationId: string
  senderId: string
  senderRole?: string
  direction: CpMessageDirection
  deliveryStatus: CpMessageDeliveryStatus
  content: string
  externalMessageId?: string | null
  failureReason?: string | null
  deliveredAt?: string | null
  createdAt: string
}

export interface CpInboxConversation {
  id: string
  workspaceId: string
  channel: CpMessagingChannel
  name?: string | null
  externalContactAddress?: string | null
  channelAccountId?: string | null
  leadId?: string | null
  clientId?: string | null
  lastMessageAt?: string | null
  aiMode?: CpAiConversationMode
  createdAt: string
  client?: {
    id: string
    name: string
    phone?: string | null
    email?: string | null
  } | null
  lead?: {
    id: string
    name: string
    phone?: string | null
    email?: string | null
  } | null
  channelAccount?: {
    id: string
    provider: CpChannelProvider
    channel: 'SMS' | 'WHATSAPP'
    displayName: string
  } | null
  messages?: Array<{
    id: string
    content: string
    direction: CpMessageDirection
    deliveryStatus: CpMessageDeliveryStatus
    createdAt: string
  }>
}

// ─── Phase 3: Email Campaigns & Metering (§10.19) ──────────────

export type CpEmailCampaignStatus =
  | 'DRAFT'
  | 'SCHEDULED'
  | 'SENDING'
  | 'SENT'
  | 'CANCELLED'
  | 'FAILED'

export type CpEmailEventType =
  | 'SENT'
  | 'DELIVERED'
  | 'OPENED'
  | 'CLICKED'
  | 'BOUNCED'
  | 'COMPLAINED'
  | 'UNSUBSCRIBED'
  | 'FAILED'

export interface CpEmailTemplate {
  id: string
  workspaceId: string
  name: string
  subject: string
  htmlBody: string
  textBody?: string | null
  category?: string | null
  createdAt: string
  updatedAt?: string
}

export interface CpCampaignAudienceFilter {
  entityType?: 'ALL' | 'LEADS' | 'CLIENTS'
  tagIds?: string[]
  pipelineId?: string
  stageId?: string
}

export interface CpEmailCampaign {
  id: string
  workspaceId: string
  templateId?: string | null
  name: string
  subject: string
  htmlBody: string
  textBody?: string | null
  fromName?: string | null
  replyTo?: string | null
  audienceFilter?: CpCampaignAudienceFilter | null
  status: CpEmailCampaignStatus
  scheduledAt?: string | null
  completedAt?: string | null
  cancelledAt?: string | null
  totalRecipients: number
  sentCount: number
  failedCount: number
  createdAt: string
  updatedAt?: string
  template?: { id: string; name: string } | null
}

export interface CpCampaignAudiencePreview {
  campaignId: string
  eligibleCount: number
  suppressedCount: number
  sample: Array<{
    email: string
    name?: string | null
    source?: string
  }>
}

export interface CpCampaignAnalytics {
  campaignId: string
  status: CpEmailCampaignStatus
  totalRecipients: number
  sentCount: number
  failedCount: number
  events: Record<CpEmailEventType, number>
  rates: {
    openRate: number
    clickRate: number
    bounceRate: number
  }
}

export interface CpEmailUnsubscribe {
  id: string
  workspaceId: string
  email: string
  reason?: string | null
  sourceCampaignId?: string | null
  unsubscribedAt: string
}

export type CpUsageChannel = 'EMAIL' | 'SMS' | 'WHATSAPP' | 'AI_TOKENS'
export type CpUsageEntryType = 'USAGE_DEBIT' | 'CREDIT_GRANT' | 'CREDIT_TOPUP'

export interface CpMeteringChannelStat {
  monthlyAllowance: number
  usedThisMonth: number
  remainingAllowance: number
  unitCost: number
}

export interface CpMeteringSummary {
  workspaceId: string
  plan: string
  periodStart: string
  creditBalance: string
  channels: Record<CpUsageChannel, CpMeteringChannelStat>
}

export interface CpUsageLedgerEntry {
  id: string
  workspaceId: string
  channel: CpUsageChannel
  entryType: CpUsageEntryType
  units: number
  unitCost: string | number
  totalCost: string | number
  balanceAfter?: string | number | null
  description?: string | null
  referenceType?: string | null
  referenceId?: string | null
  createdAt: string
}

export interface CpPaginatedMeta {
  total: number
  page: number
  limit: number
  totalPages: number
}

// ─── Phase 4: AI Employees & Hybrid BYOK (§10.20) ──────────────

export type CpAiKeyMode = 'PLATFORM' | 'BYOK'
export type CpAiProvider =
  | 'GEMINI'
  | 'OPENAI'
  | 'ANTHROPIC'
  | 'CUSTOM_OPENAI'
  | 'SAGEMAKER'

export type CpAiContentType =
  | 'EMAIL_CAMPAIGN'
  | 'SMS_REPLY'
  | 'WHATSAPP_REPLY'
  | 'PROPOSAL_COPY'
  | 'SERVICE_DESCRIPTION'

export type CpAiTone = 'PROFESSIONAL' | 'FRIENDLY' | 'PERSUASIVE' | 'CONCISE'

export type CpAiConversationMode =
  | 'AUTO'
  | 'SUGGEST_ONLY'
  | 'PAUSED'
  | 'HANDED_OFF'

export type CpAiMessagingChannel = 'IN_APP' | 'SMS' | 'WHATSAPP'

export interface CpAiAgentConfig {
  id: string | null
  workspaceId: string
  isEnabled: boolean
  keyMode: CpAiKeyMode
  provider: CpAiProvider
  customBaseUrl: string | null
  awsRegion: string | null
  sagemakerEndpoint: string | null
  hasCustomApiKey: boolean
  hasAwsSecret: boolean
  name: string
  systemPrompt: string
  model: string
  temperature: number
  maxTokensPerReply: number
  enabledChannels: CpAiMessagingChannel[]
  allowBookingTool: boolean
  defaultCalendarId: string | null
  handoffKeywords: string[]
  confidenceThreshold: number
  fallbackMessage: string | null
  createdAt?: string | null
  updatedAt?: string | null
}

export interface CpAiTestConnectionResult {
  ok: boolean
  keyMode: CpAiKeyMode
  provider: CpAiProvider
  model: string
  latencyMs: number
  preview?: string
  error?: string
}

export interface CpAiKnowledgeItem {
  id: string
  workspaceId: string
  title: string
  content: string
  category?: string | null
  sourceFileId?: string | null
  isActive: boolean
  createdAt: string
  updatedAt?: string
}

export interface CpAiGenerationLog {
  id: string
  workspaceId: string
  kind: string
  contentType?: CpAiContentType | null
  conversationId?: string | null
  model: string
  promptTokens: number
  completionTokens: number
  totalTokens: number
  toolCallsUsed?: Array<{ tool: string; args?: unknown; ok?: boolean }> | null
  handedOff?: boolean
  createdAt: string
}

export interface CpAiGenerateContentResponse {
  logId: string
  contentType: CpAiContentType
  model: string
  content: string
  usage: {
    promptTokens: number
    completionTokens: number
    totalTokens: number
  }
}

export interface CpAiSuggestReplyResponse {
  logId: string
  conversationId: string
  draftReply: string
  handedOff: boolean
  toolCallsUsed: Array<{ tool: string; args?: unknown; ok?: boolean }>
  model: string
  usage: {
    promptTokens: number
    completionTokens: number
    totalTokens: number
  }
}

// ─── Phase 4: Voice AI & Call Tracking (§10.21) ────────────────

export type CpVoiceProvider = 'TWILIO'
export type CpVoiceCallDirection = 'INBOUND' | 'OUTBOUND'
export type CpVoiceCallStatus =
  | 'RINGING'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'MISSED'
  | 'NO_ANSWER'
  | 'BUSY'
  | 'FAILED'
  | 'VOICEMAIL'

export type CpVoiceSentiment = 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE'

export interface CpVoiceAgentConfig {
  id: string | null
  workspaceId: string
  isEnabled: boolean
  provider: CpVoiceProvider
  phoneNumber: string | null
  accountSid: string | null
  hasAuthToken: boolean
  voiceName: string
  language: string
  greetingMessage: string
  systemPrompt: string | null
  recordCalls: boolean
  transcribeCalls: boolean
  allowBookingTool: boolean
  defaultCalendarId: string | null
  transferPhoneNumber: string | null
  handoffKeywords: string[]
  missedCallTextBackEnabled: boolean
  missedCallTextBackChannel: 'SMS' | 'WHATSAPP'
  missedCallTextBackMessage: string | null
  createdAt?: string | null
  updatedAt?: string | null
}

export interface CpVoiceTurn {
  role: 'caller' | 'assistant' | 'system'
  text: string
  timestamp: string
  toolCalls?: Array<Record<string, unknown>>
}

export interface CpVoiceCall {
  id: string
  workspaceId: string
  externalCallSid: string
  direction: CpVoiceCallDirection
  status: CpVoiceCallStatus
  fromNumber: string
  toNumber: string
  durationSeconds?: number | null
  recordingUrl?: string | null
  recordingStorageKey?: string | null
  recordingDurationSeconds?: number | null
  transcript?: string | null
  turns?: CpVoiceTurn[] | null
  aiSummary?: string | null
  sentiment?: CpVoiceSentiment | null
  handedOff?: boolean
  handoffReason?: string | null
  missedCallTextBackSentAt?: string | null
  startedAt: string
  endedAt?: string | null
  lead?: {
    id: string
    name: string
    phone?: string | null
    email?: string | null
  } | null
  client?: {
    id: string
    name: string
    phone?: string | null
    email?: string | null
  } | null
}

// ─── Phase 5: External Reputation Management (§10.22) ───────────

export type CpReputationProvider = 'GOOGLE' | 'FACEBOOK' | 'MANUAL'
export type CpReviewStatus = 'NEW' | 'REPLIED' | 'IGNORED' | 'FLAGGED'
export type CpReviewRequestChannel = 'EMAIL' | 'SMS' | 'WHATSAPP'

export interface CpReputationOverview {
  totalReviews: number
  averageRating: number
  repliedCount: number
  replyRate: number
  requestsSent: number
  starDistribution: Record<number, number>
}

export interface CpReputationSource {
  id: string
  workspaceId: string
  provider: CpReputationProvider
  displayName: string
  reviewUrl: string
  externalLocationId?: string | null
  isActive: boolean
  hasOAuthTokens: boolean
  lastSyncedAt?: string | null
  createdAt: string
  updatedAt?: string
}

export interface CpExternalReview {
  id: string
  workspaceId: string
  sourceId: string
  provider: CpReputationProvider
  externalReviewId: string
  reviewerName: string
  reviewerPhotoUrl?: string | null
  rating: number
  comment?: string | null
  reviewCreatedAt: string
  status: CpReviewStatus
  aiDraftReply?: string | null
  replyText?: string | null
  repliedAt?: string | null
  source?: {
    id: string
    displayName: string
    provider: CpReputationProvider
  } | null
}

export interface CpReviewRequest {
  id: string
  workspaceId: string
  sourceId?: string | null
  channel: CpReviewRequestChannel
  recipient: string
  leadId?: string | null
  clientId?: string | null
  subject?: string | null
  message?: string | null
  status: string
  errorMessage?: string | null
  sentAt?: string | null
  createdAt: string
}

// ─── Phase 5: Conditional Surveys & Quiz Funnels (§10.23) ──────

export type CpSurveyStatus = 'ACTIVE' | 'INACTIVE'
export type CpSurveyFieldType =
  | 'text'
  | 'email'
  | 'phone'
  | 'number'
  | 'textarea'
  | 'select'
  | 'radio'
  | 'checkbox'

export interface CpSurveyFieldDef {
  key: string
  label: string
  type: CpSurveyFieldType
  required?: boolean
  placeholder?: string
  options?: string[]
}

export interface CpSurveyPageDef {
  id: string
  title?: string
  fields?: CpSurveyFieldDef[]
}

export type CpSurveyConditionOperator =
  | 'EQUALS'
  | 'NOT_EQUALS'
  | 'CONTAINS'
  | 'GT'
  | 'GTE'
  | 'LT'
  | 'LTE'
  | 'IN'
  | 'IS_ANSWERED'

export interface CpSurveyLogicRule {
  id?: string
  fromPageId?: string
  fieldKey: string
  operator: CpSurveyConditionOperator
  value?: unknown
  action: 'JUMP_TO_PAGE' | 'DISQUALIFY' | 'END_SURVEY'
  targetPageId?: string
  reason?: string
}

export interface CpSurveyScoreRule {
  fieldKey: string
  equals?: unknown
  points: number
}

export interface CpSurveyScoreBand {
  minScore: number
  maxScore?: number
  tierName: string
  tagIds?: string[]
  tagNames?: string[]
  pipelineId?: string
  stageId?: string
  redirectUrl?: string
}

export interface CpSurveyScoringConfig {
  rules?: CpSurveyScoreRule[]
  bands?: CpSurveyScoreBand[]
}

export interface CpSurveyForm {
  id: string
  workspaceId: string
  title: string
  description?: string | null
  form_type?: string | null
  formType?: string | null
  status: CpSurveyStatus
  is_visible?: boolean
  isMultiStep: boolean
  fields?: CpSurveyFieldDef[] | null
  pages?: CpSurveyPageDef[] | null
  logicRules?: CpSurveyLogicRule[] | null
  scoringRules?: CpSurveyScoringConfig | null
  defaultPipelineId?: string | null
  defaultStageId?: string | null
  createdAt: string
  updatedAt?: string
}

export interface CpSurveySubmission {
  id: string
  formId: string
  answers: Record<string, unknown>
  score?: number | null
  scoreTier?: string | null
  matchedTags?: string[]
  leadId?: string | null
  submitted_at: string
}

export interface CpSurveyLogicEvaluation {
  nextPageId: string | null
  disqualified: boolean
  disqualifyReason: string | null
  ended: boolean
}

export interface CpSurveySubmitResponse {
  submissionId: string
  formId: string
  score: number
  scoreTier: string | null
  matchedTags: string[]
  leadId: string | null
  disqualified: boolean
  disqualifyReason: string | null
  redirectUrl: string | null
}

// ─── Phase 6: Workspace Snapshots (§10.24) ──────────────────────

export interface CpSnapshotPayload {
  schemaVersion: number
  exportedAt: string
  pipelines: Array<Record<string, unknown>>
  tags: Array<Record<string, unknown>>
  emailTemplates: Array<Record<string, unknown>>
  surveys: Array<Record<string, unknown>>
  workflows: Array<Record<string, unknown>>
  funnels: Array<Record<string, unknown>>
}

export interface CpWorkspaceSnapshot {
  id: string
  organizationId: string
  sourceWorkspaceId?: string | null
  name: string
  description?: string | null
  schemaVersion?: number
  payload?: CpSnapshotPayload | null
  createdAt: string
  updatedAt?: string
}

export interface CpSnapshotImportResult {
  snapshotId?: string
  targetWorkspaceId: string
  imported: Record<string, number>
}

// ─── Phase 6: Funnels & Custom Domains (§10.25) ────────────────

export type CpFunnelStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'
export type CpDomainStatus = 'PENDING' | 'VERIFIED' | 'FAILED'

export type CpFunnelBlockType =
  | 'HERO'
  | 'FEATURES'
  | 'TEXT'
  | 'CTA'
  | 'TESTIMONIAL'
  | 'IMAGE'
  | 'BOOKING_CTA'

export interface CpFunnelBlock {
  id: string
  type: CpFunnelBlockType | (string & {})
  props: Record<string, unknown>
}

export interface CpFunnelPage {
  id: string
  funnelId: string
  title: string
  slug: string
  path: string
  stepOrder: number
  isPublished: boolean
  blocks?: CpFunnelBlock[] | null
  seoMeta?: Record<string, unknown> | null
  createdAt?: string
  updatedAt?: string
}

export interface CpWorkspaceDomain {
  id: string
  workspaceId: string
  funnelId?: string | null
  hostname: string
  cnameTarget: string
  verificationToken: string
  status: CpDomainStatus
  verifiedAt?: string | null
  lastCheckedAt?: string | null
  lastError?: string | null
  matchedVia?: string | null
  dnsInstructions?: {
    cname?: { name: string; target: string }
    txt?: { name: string; value: string }
  }
  createdAt: string
}

export interface CpFunnel {
  id: string
  workspaceId: string
  name: string
  slug: string
  description?: string | null
  status: CpFunnelStatus
  seoTitle?: string | null
  seoDescription?: string | null
  faviconUrl?: string | null
  themeConfig?: {
    primaryColor?: string
    backgroundColor?: string
    accentColor?: string
    [key: string]: unknown
  } | null
  pages?: CpFunnelPage[]
  domains?: CpWorkspaceDomain[]
  createdAt: string
  updatedAt?: string
}

export interface CpPublicSitePayload {
  hostname?: string
  workspace: {
    id: string
    name: string
    slug: string
  }
  branding?: CpPublicBranding | null
  funnel: {
    id: string
    name: string
    slug: string
    seoTitle?: string | null
    seoDescription?: string | null
    faviconUrl?: string | null
    themeConfig?: Record<string, unknown> | null
  }
  page: CpFunnelPage | null
  pages: Array<{
    id: string
    title: string
    slug: string
    path: string
    stepOrder: number
  }>
}

// ─── Phase 6: White-Label SaaS & Reselling (§10.25) ────────────

export interface CpWhiteLabelDnsInstructions {
  appCnameRecord?: {
    name: string
    type: string
    target: string
  } | null
  mailerRecords?: {
    spf?: { name: string; type: string; value: string }
    dkim?: { name: string; type: string; note: string }
  } | null
}

export interface CpWhiteLabelConfig {
  id: string | null
  organizationId: string
  isEnabled: boolean
  brandName?: string | null
  logoUrl?: string | null
  faviconUrl?: string | null
  primaryColor?: string | null
  accentColor?: string | null
  customAppDomain?: string | null
  supportEmail?: string | null
  customMailerDomain?: string | null
  dkimSelector?: string | null
  dkimVerified?: boolean
  spfVerified?: boolean
  resellerEnabled?: boolean
  dnsInstructions?: CpWhiteLabelDnsInstructions
}

export interface CpAgencyPlan {
  id: string
  organizationId: string
  name: string
  slug: string
  description?: string | null
  priceMonthly: number
  currency: string
  storeProductId?: string | null
  snapshotId?: string | null
  limits?: Record<string, unknown> | null
  isActive: boolean
  createdAt: string
  updatedAt?: string
}

export interface CpProvisionSubAccountResult {
  workspace: {
    id: string
    name: string
    slug: string
  }
  snapshotApplied?: string | null
  imported?: Record<string, number> | null
}

export interface CpPublicBranding {
  isEnabled?: boolean
  brandName?: string | null
  logoUrl?: string | null
  faviconUrl?: string | null
  primaryColor?: string | null
  accentColor?: string | null
  supportEmail?: string | null
}
