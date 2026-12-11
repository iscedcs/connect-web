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

export interface CpConversation {
  id: string
  workspaceId?: string
  type?: 'WORKSPACE_GROUP' | 'DIRECT' | 'CLIENT_STAFF'
  isGroup?: boolean
  name: string
  lastMessage?: string
  lastMessageAt?: string
  unreadCount?: number
  participants?: CpConversationParticipant[]
  isPinned?: boolean
  updatedAt: string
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
  senderName: string
  senderAvatar?: string
  type?: 'TEXT' | 'IMAGE' | 'AUDIO' | 'FILE' | 'SYSTEM'
  content: string
  fileUrl?: string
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
