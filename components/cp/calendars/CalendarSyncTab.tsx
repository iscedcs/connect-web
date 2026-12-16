'use client'

import { useCallback, useEffect, useState } from 'react'
import { AlertCircle, Link2, RefreshCw, Unlink } from 'lucide-react'
import { toast } from 'sonner'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import { CpStatusBadge } from '@/components/cp/shared/CpStatusBadge'
import type { CpCalendarConnection } from '@/lib/types/cp'

export function CalendarSyncTab() {
  const [connections, setConnections] = useState<CpCalendarConnection[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [serverNotice, setServerNotice] = useState('')
  const [editingCalId, setEditingCalId] = useState<Record<string, string>>({})

  const loadConnections = useCallback(async () => {
    setLoading(true)
    try {
      const res = await cpApi.get<any>(URLS.calendars.connections)
      const list: CpCalendarConnection[] = Array.isArray(res.data)
        ? res.data
        : res.data?.connections || res.data?.data || []
      setConnections(list)
      const calMap: Record<string, string> = {}
      for (const c of list) {
        calMap[c.id] = c.externalCalendarId || 'primary'
      }
      setEditingCalId(calMap)
    } catch (err: any) {
      toast.error(err.message || 'Failed to load calendar connections')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadConnections()
  }, [loadConnections])

  async function handleConnect(provider: 'google' | 'microsoft') {
    setBusy(true)
    setServerNotice('')
    try {
      const res = await cpApi.post<{ url: string }>(
        URLS.calendars.oauth_url.replace('{provider}', provider),
      )
      if (res.data?.url) {
        window.location.href = res.data.url
      }
    } catch (err: any) {
      const msg =
        err.message ||
        `${provider} calendar OAuth is not configured on the server`
      setServerNotice(msg)
      toast.error(msg)
    } finally {
      setBusy(false)
    }
  }

  async function handleUpdateConnection(
    connectionId: string,
    patch: {
      syncDirection?: CpCalendarConnection['syncDirection']
      externalCalendarId?: string
    },
  ) {
    setBusy(true)
    try {
      await cpApi.patch(
        URLS.calendars.update_connection.replace('{connectionId}', connectionId),
        patch,
      )
      toast.success('Connection settings updated')
      loadConnections()
    } catch (err: any) {
      toast.error(err.message || 'Failed to update connection')
    } finally {
      setBusy(false)
    }
  }

  async function handleSyncNow(connectionId: string) {
    setBusy(true)
    try {
      await cpApi.post(
        URLS.calendars.sync_connection.replace('{connectionId}', connectionId),
      )
      toast.success('Incremental sync queued')
      loadConnections()
    } catch (err: any) {
      toast.error(err.message || 'Failed to queue sync')
    } finally {
      setBusy(false)
    }
  }

  async function handleDisconnect(connectionId: string) {
    if (!confirm('Disconnect this external calendar?')) return
    setBusy(true)
    try {
      await cpApi.delete(
        URLS.calendars.disconnect.replace('{connectionId}', connectionId),
      )
      toast.success('Calendar disconnected')
      loadConnections()
    } catch (err: any) {
      toast.error(err.message || 'Failed to disconnect')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="p-5 rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-bold text-white">
            2-Way External Calendar Sync
          </h3>
          <p className="text-xs text-[var(--cp-text-3,#777)] mt-0.5">
            Connect Google Calendar or Microsoft Outlook to prevent double-booking and push LYNCON appointments.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => handleConnect('google')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-white hover:bg-white/10 disabled:opacity-50"
          >
            <Link2 size={14} />
            <span>Connect Google</span>
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => handleConnect('microsoft')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-white hover:bg-white/10 disabled:opacity-50"
          >
            <Link2 size={14} />
            <span>Connect Microsoft</span>
          </button>
        </div>
      </div>

      {serverNotice && (
        <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-2.5 text-xs text-amber-200">
          <AlertCircle size={16} className="shrink-0 mt-0.5 text-amber-400" />
          <span>{serverNotice}</span>
        </div>
      )}

      {loading ? (
        <div className="p-8 text-center text-xs text-[var(--cp-text-3,#777)] rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)]">
          Loading external calendar connections...
        </div>
      ) : connections.length === 0 ? (
        <div className="p-8 text-center text-xs text-[var(--cp-text-3,#777)] rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)]">
          No external calendars connected yet.
        </div>
      ) : (
        <div className="space-y-3">
          {connections.map((conn) => (
            <div
              key={conn.id}
              className="p-5 rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-white">
                      {conn.provider === 'GOOGLE'
                        ? 'Google Calendar'
                        : 'Microsoft Outlook'}
                    </span>
                    <CpStatusBadge status={conn.status} />
                  </div>
                  <p className="text-xs text-[var(--cp-text-2,#AAA)] mt-0.5">
                    {conn.externalAccountEmail || 'Connected account'}
                    {conn.lastSyncedAt &&
                      ` · Last synced ${new Date(conn.lastSyncedAt).toLocaleString()}`}
                  </p>
                  {conn.lastSyncError && (
                    <p className="text-[11px] text-red-400 mt-1">
                      {conn.lastSyncError}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleSyncNow(conn.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[var(--cp-primary,#10B981)]/15 text-[var(--cp-primary,#10B981)] hover:bg-[var(--cp-primary,#10B981)]/25"
                  >
                    <RefreshCw size={13} />
                    <span>Sync Now</span>
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleDisconnect(conn.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20"
                  >
                    <Unlink size={13} />
                    <span>Disconnect</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-[var(--cp-border,#222)]">
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--cp-text-3,#888)] mb-1">
                    Sync Direction
                  </label>
                  <select
                    value={conn.syncDirection}
                    disabled={busy}
                    onChange={(e) =>
                      handleUpdateConnection(conn.id, {
                        syncDirection: e.target
                          .value as CpCalendarConnection['syncDirection'],
                      })
                    }
                    className="w-full px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-white"
                  >
                    <option value="TWO_WAY">2-Way Sync</option>
                    <option value="ONE_WAY_TO_EXTERNAL">
                      Push LYNCON → External Only
                    </option>
                    <option value="ONE_WAY_FROM_EXTERNAL">
                      Pull Busy Times from External Only
                    </option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[var(--cp-text-3,#888)] mb-1">
                    External Calendar ID
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={editingCalId[conn.id] ?? ''}
                      onChange={(e) =>
                        setEditingCalId((prev) => ({
                          ...prev,
                          [conn.id]: e.target.value,
                        }))
                      }
                      className="flex-1 px-3 py-2 text-xs rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-white"
                    />
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        handleUpdateConnection(conn.id, {
                          externalCalendarId: editingCalId[conn.id] || 'primary',
                        })
                      }
                      className="px-3 py-2 text-xs font-semibold rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-white hover:bg-white/10"
                    >
                      Save
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
