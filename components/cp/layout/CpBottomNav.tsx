'use client'

import Link from 'next/link'
import { useParams, usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  Users,
  UserCheck,
  Calendar,
  Briefcase,
  Clock,
  CreditCard,
  MessageSquare,
  Receipt,
  MoreHorizontal,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useCpWorkspaceStore } from '@/stores/cp-workspace.store'
import { canAccess, isCpManager, type CpSection } from '@/lib/cp-nav'
import type { CpRole } from '@/lib/types/cp'

const TABS: Record<string, { icon: typeof Users; label: string; href: CpSection }> = {
  dashboard:    { icon: LayoutDashboard, label: 'Summary',  href: 'dashboard' },
  team:         { icon: Briefcase,       label: 'Team',     href: 'team' },
  invoices:     { icon: Receipt,         label: 'Invoices', href: 'invoices' },
  leads:        { icon: UserCheck,       label: 'Leads',    href: 'leads' },
  appointments: { icon: Calendar,        label: 'Appts',    href: 'appointments' },
  attendance:   { icon: Clock,           label: 'Clock',    href: 'attendance' },
  chat:         { icon: MessageSquare,   label: 'Chat',     href: 'chat' },
  more:         { icon: MoreHorizontal,  label: 'More',     href: 'more' },
}

/** Five slots, chosen for what each role does most. */
function tabsFor(role: CpRole | undefined) {
  const keys = isCpManager(role)
    ? ['dashboard', 'team', 'invoices', 'appointments', 'more']
    : role === 'STAFF'
      ? ['dashboard', 'leads', 'appointments', 'attendance', 'more']
      : ['dashboard', 'appointments', 'chat', 'more']
  return keys.map((key) => TABS[key]).filter((tab) => canAccess(tab.href, role))
}

export function CpBottomNav() {
  const params  = useParams()
  const pathname = usePathname()
  const slug    = (params?.workspaceSlug || params?.slug) as string
  const role    = useCpWorkspaceStore((s) => s.role)

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-50 flex lg:hidden"
      style={{
        background: 'var(--cp-surface)',
        borderTop: '1px solid var(--cp-border)',
        paddingBottom: 'env(safe-area-inset-bottom)',
        height: 'calc(64px + env(safe-area-inset-bottom))',
      }}
    >
      {tabsFor(role).map((tab) => {
        const href    = `/cp/${slug}/${tab.href}`
        const active  = pathname?.startsWith(href)
        const Icon    = tab.icon

        return (
          <Link
            key={tab.href}
            href={href}
            className="flex flex-1 flex-col items-center justify-center gap-0.5 min-w-0"
          >
            <Icon
              size={22}
              className={cn(
                'transition-colors',
                active
                  ? 'text-[var(--cp-primary)]'
                  : 'text-[var(--cp-text-3)]',
              )}
            />
            {active && (
              <span className="text-[10px] font-medium text-[var(--cp-primary)] leading-none">
                {tab.label}
              </span>
            )}
          </Link>
        )
      })}
    </nav>
  )
}
