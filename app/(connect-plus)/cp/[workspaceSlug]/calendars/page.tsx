'use client'

import { useCallback, useEffect, useState } from 'react'
import {
  CalendarClock,
  Clock,
  Copy,
  Edit2,
  Eye,
  Plus,
  RefreshCw,
  Trash2,
  Users,
} from 'lucide-react'
import { toast } from 'sonner'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import { useCpWorkspaceStore } from '@/stores/cp-workspace.store'
import { useCpRole } from '@/hooks/cp/useCpRole'
import { CpPageHeader } from '@/components/cp/shared/CpPageHeader'
import { CpStatusBadge } from '@/components/cp/shared/CpStatusBadge'
import { CalendarFormModal } from '@/components/cp/calendars/CalendarFormModal'
import { CalendarMembersModal } from '@/components/cp/calendars/CalendarMembersModal'
import { SlotPreviewModal } from '@/components/cp/calendars/SlotPreviewModal'
import { AvailabilityTab } from '@/components/cp/calendars/AvailabilityTab'
import { CalendarSyncTab } from '@/components/cp/calendars/CalendarSyncTab'
import type { CpCalendar } from '@/lib/types/cp'

export default function CalendarsPage() {
  const { workspaceId, workspaceSlug } = useCpWorkspaceStore()
  const { isClient, canManageStaff } = useCpRole()

  const [tab, setTab] = useState<'calendars' | 'availability' | 'sync'>('calendars')
  const [calendars, setCalendars] = useState<CpCalendar[]>([])
  const [loading, setLoading] = useState(true)

  const [showForm, setShowForm] = useState(false)
  const [editingCalendar, setEditingCalendar] = useState<CpCalendar | null>(null)
  const [membersCalendar, setMembersCalendar] = useState<CpCalendar | null>(null)
  const [previewCalendar, setPreviewCalendar] = useState<CpCalendar | null>(null)

  const loadCalendars = useCallback(async () => {
    if (!workspaceId || isClient) return
    setLoading(true)
    try {
      const res = await cpApi.get<any>(URLS.calendars.all)
      const list: CpCalendar[] = Array.isArray(res.data)
        ? res.data
        : res.data?.calendars || res.data?.data || []
      setCalendars(list)
    } catch (err: any) {
      toast.error(err.message || 'Failed to load calendars')
    } finally {
      setLoading(false)
    }
  }, [workspaceId, isClient])

  useEffect(() => {
    loadCalendars()
  }, [loadCalendars])

  async function handleDelete(cal: CpCalendar) {
    if (!confirm(`Delete booking calendar "${cal.name}"?`)) return
    try {
      await cpApi.delete(URLS.calendars.delete.replace('{calendarId}', cal.id))
      toast.success('Calendar deleted')
      loadCalendars()
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete calendar')
    }
  }

  function copyPublicLink(cal: CpCalendar) {
    const origin =
      typeof window !== 'undefined' ? window.location.origin : ''
    const url = `${origin}/public/${workspaceSlug}/book?calendar=${encodeURIComponent(cal.slug)}`
    navigator.clipboard
      .writeText(url)
      .then(() => toast.success('Public booking link copied'))
      .catch(() => toast.error('Could not copy link'))
  }

  if (isClient) {
    return (
      <div className="p-4 lg:p-8 max-w-4xl mx-auto">
        <div className="p-8 rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] text-center space-y-2">
          <h2 className="text-base font-bold text-white">Restricted Access</h2>
          <p className="text-xs text-[var(--cp-text-2,#888)]">
            Native booking calendars and availability settings are only available to workspace staff and admins.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-4 lg:p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <CpPageHeader
          title="Calendars & Availability"
          subtitle="Configure native booking calendars, round-robin hosts, working hours, and 2-way external sync"
        />

        {tab === 'calendars' && canManageStaff && (
          <button
            type="button"
            onClick={() => {
              setEditingCalendar(null)
              setShowForm(true)
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-[var(--cp-primary,#10B981)] text-white hover:opacity-90 w-fit"
          >
            <Plus size={15} />
            <span>New Calendar</span>
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 bg-[var(--cp-surface,#141414)] p-1.5 rounded-xl border border-[var(--cp-border,#222)] w-fit">
        <button
          type="button"
          onClick={() => setTab('calendars')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
            tab === 'calendars'
              ? 'bg-[var(--cp-primary,#10B981)] text-white'
              : 'text-[var(--cp-text-2,#AAA)] hover:text-white'
          }`}
        >
          <CalendarClock size={14} />
          <span>Booking Calendars</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('availability')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
            tab === 'availability'
              ? 'bg-[var(--cp-primary,#10B981)] text-white'
              : 'text-[var(--cp-text-2,#AAA)] hover:text-white'
          }`}
        >
          <Clock size={14} />
          <span>Availability</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('sync')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
            tab === 'sync'
              ? 'bg-[var(--cp-primary,#10B981)] text-white'
              : 'text-[var(--cp-text-2,#AAA)] hover:text-white'
          }`}
        >
          <RefreshCw size={14} />
          <span>Calendar Sync</span>
        </button>
      </div>

      {tab === 'calendars' && (
        <>
          {loading ? (
            <div className="p-10 text-center text-xs text-[var(--cp-text-3,#777)] rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)]">
              Loading calendars...
            </div>
          ) : calendars.length === 0 ? (
            <div className="p-10 text-center space-y-3 rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)]">
              <CalendarClock
                size={28}
                className="mx-auto text-[var(--cp-primary,#10B981)] opacity-80"
              />
              <p className="text-sm font-bold text-white">
                No native booking calendars yet
              </p>
              <p className="text-xs text-[var(--cp-text-3,#777)] max-w-md mx-auto">
                Create a personal, round-robin, or collective calendar so clients can book live slots directly from your public page.
              </p>
              {canManageStaff && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingCalendar(null)
                    setShowForm(true)
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-[var(--cp-primary,#10B981)] text-white"
                >
                  <Plus size={14} />
                  <span>Create First Calendar</span>
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {calendars.map((cal) => (
                <div
                  key={cal.id}
                  className="p-5 rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-white">
                          {cal.name}
                        </h3>
                        <p className="text-[11px] font-mono text-[var(--cp-text-3,#666)]">
                          /{cal.slug}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-500/15 text-blue-400">
                          {cal.mode}
                        </span>
                        <CpStatusBadge
                          status={cal.isActive ? 'ACTIVE' : 'INACTIVE'}
                        />
                      </div>
                    </div>

                    {cal.description && (
                      <p className="text-xs text-[var(--cp-text-2,#AAA)]">
                        {cal.description}
                      </p>
                    )}

                    <div className="flex flex-wrap gap-3 text-[11px] text-[var(--cp-text-3,#888)] pt-1">
                      <span>{cal.slotDurationMins} mins</span>
                      <span>· {cal.timezone}</span>
                      <span>
                        · {cal.members?.filter((m) => m.isActive).length || 0}{' '}
                        host(s)
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--cp-border,#222)]">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => copyPublicLink(cal)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-[var(--cp-text-2,#CCC)] hover:text-white"
                      >
                        <Copy size={12} />
                        <span>Copy Link</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewCalendar(cal)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-[var(--cp-text-2,#CCC)] hover:text-white"
                      >
                        <Eye size={12} />
                        <span>Preview Slots</span>
                      </button>
                    </div>

                    {canManageStaff && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setMembersCalendar(cal)}
                          className="p-1.5 rounded-lg text-[var(--cp-text-2,#AAA)] hover:text-white hover:bg-white/5"
                          title="Assign Hosts"
                        >
                          <Users size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCalendar(cal)
                            setShowForm(true)
                          }}
                          className="p-1.5 rounded-lg text-[var(--cp-text-2,#AAA)] hover:text-white hover:bg-white/5"
                          title="Edit Calendar"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(cal)}
                          className="p-1.5 rounded-lg text-[var(--cp-text-3,#666)] hover:text-red-400 hover:bg-red-500/10"
                          title="Delete Calendar"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {tab === 'availability' && <AvailabilityTab />}
      {tab === 'sync' && <CalendarSyncTab />}

      <CalendarFormModal
        open={showForm}
        onOpenChange={setShowForm}
        calendar={editingCalendar}
        onSaved={loadCalendars}
      />

      <CalendarMembersModal
        calendar={membersCalendar}
        onOpenChange={(open) => !open && setMembersCalendar(null)}
        onSaved={loadCalendars}
      />

      <SlotPreviewModal
        calendar={previewCalendar}
        onOpenChange={(open) => !open && setPreviewCalendar(null)}
      />
    </div>
  )
}
