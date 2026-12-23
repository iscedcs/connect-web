'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import {
  LayoutDashboard,
  Users,
  UserCheck,
  Calendar,
  CalendarClock,
  FileSignature,
  GitBranch,
  Briefcase,
  Clock,
  CreditCard,
  MessageSquare,
  Inbox,
  Mail,
  Sparkles,
  PhoneCall,
  Star,
  ClipboardList,
  Globe,
  Layers,
  Palette,
  Receipt,
  Settings,
  Building,
  ArrowLeft,
  LogOut,
  ChevronRight,
} from 'lucide-react'
import { useCpWorkspaceStore } from '@/stores/cp-workspace.store'
import { getCurrentUser } from '@/actions/auth'
import { CpPageHeader } from '@/components/cp/shared/CpPageHeader'

export default function MobileMorePage() {
  const { workspaceSlug, workspaceName } = useCpWorkspaceStore()
  const [user, setUser] = useState<UserInfo | null>(null)

  useEffect(() => {
    getCurrentUser().then(setUser)
  }, [])

  const displayName =
    user ?
      `${user.firstName || ''} ${user.lastName || ''}`.trim() ||
      user.email ||
      'User'
    : 'User'

  const userInitial =
    user?.firstName?.[0]?.toUpperCase() ??
    user?.email?.[0]?.toUpperCase() ??
    'U'

  const navGroups = [
    {
      title: 'Core CRM',
      items: [
        { icon: LayoutDashboard, label: 'Dashboard', href: `/cp/${workspaceSlug}/dashboard` },
        { icon: Users, label: 'Leads & CRM', href: `/cp/${workspaceSlug}/leads` },
        { icon: UserCheck, label: 'Clients', href: `/cp/${workspaceSlug}/clients` },
        { icon: Inbox, label: 'Unified Inbox', href: `/cp/${workspaceSlug}/inbox` },
        { icon: Calendar, label: 'Appointments', href: `/cp/${workspaceSlug}/appointments` },
        { icon: CalendarClock, label: 'Calendars & Availability', href: `/cp/${workspaceSlug}/calendars` },
        { icon: FileSignature, label: 'Proposals', href: `/cp/${workspaceSlug}/proposals` },
        { icon: Receipt, label: 'Invoices & Billing', href: `/cp/${workspaceSlug}/invoices` },
      ],
    },
    {
      title: 'Automation & Marketing',
      items: [
        { icon: GitBranch, label: 'Workflows', href: `/cp/${workspaceSlug}/workflows` },
        { icon: Mail, label: 'Campaigns & Metering', href: `/cp/${workspaceSlug}/campaigns` },
        { icon: Star, label: 'Reputation', href: `/cp/${workspaceSlug}/reputation` },
        { icon: ClipboardList, label: 'Surveys & Quizzes', href: `/cp/${workspaceSlug}/surveys` },
      ],
    },
    {
      title: 'AI Suite',
      items: [
        { icon: Sparkles, label: 'AI Employees', href: `/cp/${workspaceSlug}/ai` },
        { icon: PhoneCall, label: 'Voice AI', href: `/cp/${workspaceSlug}/ai/voice` },
      ],
    },
    {
      title: 'Growth & Agency',
      items: [
        { icon: Globe, label: 'Funnels & Domains', href: `/cp/${workspaceSlug}/funnels` },
        { icon: Layers, label: 'Snapshots', href: `/cp/${workspaceSlug}/snapshots` },
        { icon: Palette, label: 'White-Label SaaS', href: `/cp/${workspaceSlug}/white-label` },
      ],
    },
    {
      title: 'Team & Operations',
      items: [
        { icon: Briefcase, label: 'Team / Staff', href: `/cp/${workspaceSlug}/team` },
        { icon: Clock, label: 'Attendance', href: `/cp/${workspaceSlug}/attendance` },
        { icon: CreditCard, label: 'LYNCON Cards', href: `/cp/${workspaceSlug}/cards` },
        { icon: MessageSquare, label: 'Chat', href: `/cp/${workspaceSlug}/chat` },
      ],
    },
    {
      title: 'System & Account',
      items: [
        { icon: Settings, label: 'Workspace Settings', href: `/cp/${workspaceSlug}/settings` },
        { icon: Building, label: 'Organization Dashboard', href: '/cp/org' },
        { icon: ArrowLeft, label: 'Back to LYNCON Main', href: '/dashboard' },
      ],
    },
  ]

  return (
    <div className="p-4 space-y-6 max-w-lg mx-auto pb-24">
      <CpPageHeader
        title="Account & Navigation"
        subtitle={`Overview for ${workspaceName || 'LYNCON Plus'}`}
      />

      {/* User Session Info Card */}
      <div className="p-4 rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] flex items-center gap-3">
        <div className="w-12 h-12 rounded-full bg-[var(--cp-primary,#10B981)] flex items-center justify-center text-white text-base font-bold shrink-0 overflow-hidden">
          {user?.displayPicture ? (
            <img src={user.displayPicture} alt={displayName} className="w-full h-full object-cover" />
          ) : (
            userInitial
          )}
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-bold text-sm text-[var(--cp-text-1,#FFF)] truncate">
            {displayName}
          </h3>
          {user?.email && (
            <p className="text-xs text-[var(--cp-text-3,#888)] truncate mt-0.5">
              {user.email}
            </p>
          )}
          {user?.userType && (
            <span className="inline-block mt-1 text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-[var(--cp-primary,#10B981)]/10 text-[var(--cp-primary,#10B981)]">
              {user.userType}
            </span>
          )}
        </div>
      </div>

      {/* Navigation Sections */}
      {navGroups.map((group) => (
        <div key={group.title} className="space-y-2">
          <p className="px-1 text-[10px] font-semibold uppercase tracking-widest text-[var(--cp-text-3,#666)]">
            {group.title}
          </p>
          <div className="rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] divide-y divide-[var(--cp-border,#222)] overflow-hidden">
            {group.items.map((item) => {
              const Icon = item.icon
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  className="flex items-center justify-between p-3.5 hover:bg-[var(--cp-surface-2,#1F1F1F)] transition-colors group"
                >
                  <div className="flex items-center gap-3 text-sm text-[var(--cp-text-1,#FFF)]">
                    <Icon size={18} className="text-[var(--cp-text-3,#888)] group-hover:text-[var(--cp-primary,#10B981)] transition-colors" />
                    <span>{item.label}</span>
                  </div>
                  <ChevronRight size={16} className="text-[var(--cp-text-3,#555)]" />
                </Link>
              )
            })}
          </div>
        </div>
      ))}

      {/* Logout Action */}
      <div className="pt-2">
        <Link
          href="/auth/logout"
          prefetch={false}
          className="w-full flex items-center justify-center gap-2 p-3.5 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 font-semibold text-sm hover:bg-red-500/20 transition-colors"
        >
          <LogOut size={18} />
          <span>Log Out of LYNCON Plus</span>
        </Link>
      </div>
    </div>
  )
}
