import type { CpRole } from '@/lib/types/cp'

/**
 * Who sees what inside a workspace (`/cp/<slug>/<section>`). Mirrors the API's
 * `@CpRoles` — see docs/specs/cp-dashboard-and-navigation.md §2. This only
 * shapes the UI; the API is the security boundary.
 *
 * Every menu, tab bar and the workspace layout read this. Don't keep a second
 * copy in a component.
 */
export type CpSection =
  | 'dashboard'
  | 'more'
  | 'team'
  | 'invoices'
  | 'appointments'
  | 'leads'
  | 'clients'
  | 'attendance'
  | 'cards'
  | 'chat'
  | 'settings'
  | 'invites'
  | 'jobs'
  | 'talent'
  | 'shop'

const MANAGERS: CpRole[] = ['CREATOR', 'WORKSPACE_ADMIN']
const TEAM: CpRole[] = [...MANAGERS, 'STAFF']
const EVERYONE: CpRole[] = [...TEAM, 'CLIENT']

const ACCESS: Record<CpSection, CpRole[]> = {
  dashboard: EVERYONE,
  more: EVERYONE,
  team: MANAGERS,
  invoices: TEAM, // staff: their assigned clients only
  appointments: EVERYONE,
  leads: TEAM,
  clients: MANAGERS,
  attendance: TEAM,
  cards: MANAGERS,
  chat: EVERYONE,
  settings: MANAGERS,
  invites: MANAGERS,
  jobs: MANAGERS,
  talent: MANAGERS,
  shop: MANAGERS,
}

export function isCpManager(role: CpRole | undefined): boolean {
  return !!role && MANAGERS.includes(role)
}

/** Until the role is known, only the overview (and its menu) is available. */
export function canAccess(section: CpSection, role: CpRole | undefined): boolean {
  if (!role) return section === 'dashboard' || section === 'more'
  return ACCESS[section].includes(role)
}

/** The section a `/cp/<slug>/...` path belongs to, or null if it isn't a listed one. */
export function sectionFromPath(pathname: string | null): CpSection | null {
  const segment = pathname?.split('/')[3]
  return segment && segment in ACCESS ? (segment as CpSection) : null
}
