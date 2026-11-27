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
  staffProfileId?: string | null
  createdAt: string
  updatedAt: string
}

export type CpMemberStatus = 'ACTIVE' | 'SUSPENDED' | 'REMOVED'

/** Mirrors the paginated envelope returned by list endpoints (`paginateResult`). */
export interface CpPaginated<T> {
  data: T[]
  meta: { total: number; page: number; limit: number; hasNext: boolean }
}

/** `CpStaffProfile` with its `member` relation, as returned by `/api/cp/staff`. */
export interface CpStaffMember {
  id: string
  workspaceId: string
  memberId: string
  authUserId: string
  name: string
  email: string | null
  photo: string | null
  jobTitle: string | null
  department: string | null
  phone: string | null
  bio: string | null
  staffNumber: string | null
  createdAt: string
  member: {
    id: string
    role: CpRole
    status: CpMemberStatus
    joinedAt: string | null
  }
}

/** `CpWorkspaceInvite` as returned by `/api/cp/staff/invites`. */
export interface CpStaffInvite {
  id: string
  email: string
  role: CpRole
  status: string
  expiresAt: string
  createdAt: string
  acceptedAt: string | null
  updatedAt?: string
}

/** `POST /api/cp/public/invites/preview` — what an emailed invite link is for. */
export interface CpInvitePreview {
  workspaceName: string
  inviterName: string
  role: CpRole
  email: string
  expiresAt: string
}

/** `GET /api/cp/me/invites` — a pending invitation addressed to the signed-in account. */
export interface CpMyInvite {
  id: string
  workspace: { id: string; slug: string; name: string }
  role: CpRole
  inviterName: string
  createdAt: string
  expiresAt: string
}

/** `POST /api/cp/me/invites/:id/accept` */
export interface CpAcceptedInvite {
  workspaceId: string
  workspaceSlug: string
  workspaceName: string
  role: CpRole
}

/** One row of `GET /api/cp/my-workspaces`. */
export interface CpMyWorkspaceMembership {
  memberId: string
  /** The caller's own staff profile id (null for owner rows without one). */
  staffProfileId: string | null
  role: CpRole
  status: string
  joinedAt: string | null
  workspace: { id: string; name: string; slug: string; status: string; organizationId: string }
}

/** The parts of `GET /api/cp/analytics/staff/{staffId}` the dashboard shows. */
export interface CpStaffMetrics {
  attendance: { totalDays: number }
  clients: { assignedCount: number }
  appointments: { total: number }
  invoices: { createdCount: number }
}

export type CpInvoiceStatus = 'DRAFT' | 'SENT' | 'PAID' | 'OVERDUE' | 'CANCELLED'

/** From Settings -> Company. */
export interface CpInvoiceDefaults {
  dueDays?: number
  currency?: string
  notes?: string
  bankDetails?: { bankName?: string; accountName?: string; accountNumber?: string }
}

/** Money and quantities are decimals serialised as strings. */
export interface CpInvoiceItem {
  id: string
  description: string
  quantity: string
  unitPrice: string
  total: string
  order: number
}

/** As returned by `/api/cp/invoices`. */
export interface CpInvoice {
  id: string
  invoiceNumber: string
  status: CpInvoiceStatus
  clientId: string
  createdByStaffId: string | null
  dueDate: string | null
  notes: string | null
  totalAmount: string
  taxAmount: string | null
  discountAmount: string | null
  currency: string
  sentAt: string | null
  paidAt: string | null
  paidVia: string | null
  externalRef: string | null
  createdAt: string
  items: CpInvoiceItem[]
  client: {
    id: string
    name: string
    email: string | null
    phone: string | null
    assignedStaffId: string | null
  }
  workspace?: {
    name: string
    companyProfile: {
      name: string | null
      contactEmail: string | null
      contactPhone: string | null
      invoiceDefaults?: CpInvoiceDefaults | null
    } | null
  }
}

export type CpAppointmentStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'RESCHEDULED'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'NO_SHOW'

/** As returned by `/api/cp/appointments`; related records depend on the endpoint. */
export interface CpAppointment {
  id: string
  workspaceId: string
  type: 'PUBLIC' | 'CLIENT'
  title: string
  reason: string | null
  notes: string | null
  scheduledAt: string
  endsAt: string | null
  status: CpAppointmentStatus
  clientId: string | null
  staffId: string | null
  leadId: string | null
  client?: { id: string; name: string; email: string | null; phone: string | null } | null
  staff?: { id: string; name: string } | null
  lead?: { id: string; name: string; email: string | null; phone: string | null } | null
  createdAt: string
}

export type CpLeadStatus = 'NEW' | 'CONTACTED' | 'VALIDATED' | 'REJECTED' | 'CONVERTED'
export type CpLeadSource = 'CARD_TAP' | 'QR_SCAN' | 'MANUAL' | 'FORM_SUBMIT'

export interface CpLead {
  id: string
  workspaceId: string
  name: string
  email: string | null
  phone: string | null
  source: CpLeadSource
  status: CpLeadStatus
  /** A staff profile id. */
  assignedStaffId: string | null
  notes: string | null
  convertedAt: string | null
  createdAt: string
}

/** The parts of a client record needed to pick one. */
export interface CpClientOption {
  id: string
  name: string
  email: string | null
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
  staffId: string
  /** The shift's UTC date. */
  date: string
  checkIn: string
  checkOut: string | null
  /** A decimal, serialised as a string. */
  hoursWorked: string | number | null
  isLate: boolean
  isOvertime: boolean
  autoCheckedOut: boolean
  overriddenAt: string | null
  overrideReason: string | null
  staff?: { id: string; name: string; photo: string | null; jobTitle: string | null }
}

export interface CpAttendancePage extends CpPaginated<CpAttendanceRecord> {
  summary: { totalDays: number; totalHours: number; lateDays: number; overtimeDays: number }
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
