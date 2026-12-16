'use client'

import { useCallback, useEffect, useState } from 'react'
import { Mail, Search, Tag as TagIcon } from 'lucide-react'
import { toast } from 'sonner'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import { useCpWorkspaceStore } from '@/stores/cp-workspace.store'
import { useCpRole } from '@/hooks/cp/useCpRole'
import { CpPageHeader } from '@/components/cp/shared/CpPageHeader'
import { Dialog } from '@/components/cp/shared/Dialog'
import { TagChip } from '@/components/cp/tags/TagChip'
import { TagManagerModal } from '@/components/cp/tags/TagManagerModal'
import type { CpClient, CpTag } from '@/lib/types/cp'

export default function ClientsPage() {
  const { workspaceId } = useCpWorkspaceStore()
  const { isClient, isStaff, canManageStaff } = useCpRole()

  const [clients, setClients] = useState<CpClient[]>([])
  const [tags, setTags] = useState<CpTag[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([])
  const [tagMatch, setTagMatch] = useState<'any' | 'all'>('any')

  const [selectedClientIds, setSelectedClientIds] = useState<string[]>([])
  const [bulkTagId, setBulkTagId] = useState('')
  const [bulkBusy, setBulkBusy] = useState(false)

  const [showTagManager, setShowTagManager] = useState(false)
  const [invitingClient, setInvitingClient] = useState<CpClient | null>(null)
  const [processing, setProcessing] = useState(false)

  const loadTags = useCallback(async () => {
    if (!workspaceId || isClient) return
    try {
      const res = await cpApi.get<any>(URLS.tags.all)
      const list: CpTag[] = Array.isArray(res.data)
        ? res.data
        : res.data?.tags || res.data?.data || []
      setTags(list)
    } catch {
      // Non-fatal
    }
  }, [workspaceId, isClient])

  const loadClients = useCallback(async () => {
    if (!workspaceId) return
    setLoading(true)
    try {
      if (isClient) {
        const res = await cpApi.get<CpClient>(URLS.clients.my_client)
        const client = (res.data as any)?.client ?? res.data
        setClients(client ? [client] : [])
        return
      }

      const params = new URLSearchParams()
      if (search.trim()) params.set('search', search.trim())
      if (selectedTagIds.length > 0) {
        params.set('tagIds', selectedTagIds.join(','))
        params.set('tagMatch', tagMatch)
      }
      const qs = params.toString()
      const base = isStaff ? URLS.clients.assigned : URLS.clients.all
      const res = await cpApi.get<any>(qs ? `${base}?${qs}` : base)
      const list: CpClient[] = Array.isArray(res.data)
        ? res.data
        : res.data?.data ?? res.data?.clients ?? []
      setClients(list)
      setSelectedClientIds([])
    } catch (err: any) {
      toast.error(err.message || 'Failed to load clients')
      setClients([])
    } finally {
      setLoading(false)
    }
  }, [workspaceId, isClient, isStaff, search, selectedTagIds, tagMatch])

  useEffect(() => {
    loadTags()
  }, [loadTags])

  useEffect(() => {
    loadClients()
  }, [loadClients])

  function toggleFilterTag(id: string) {
    setSelectedTagIds((prev) =>
      prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id],
    )
  }

  async function handleAddTag(clientId: string, tagId: string) {
    if (!tagId) return
    try {
      await cpApi.post(URLS.clients.add_tags.replace('{clientId}', clientId), {
        tagIds: [tagId],
      })
      toast.success('Tag attached')
      loadClients()
    } catch (err: any) {
      toast.error(err.message || 'Failed to attach tag')
    }
  }

  async function handleRemoveTag(clientId: string, tagId: string) {
    try {
      await cpApi.delete(
        URLS.clients.remove_tag
          .replace('{clientId}', clientId)
          .replace('{tagId}', tagId),
      )
      toast.success('Tag removed')
      loadClients()
    } catch (err: any) {
      toast.error(err.message || 'Failed to remove tag')
    }
  }

  async function handleBulkTags(action: 'add' | 'remove') {
    if (!bulkTagId || selectedClientIds.length === 0) return
    setBulkBusy(true)
    try {
      await cpApi.post(URLS.tags.bulk, {
        entityType: 'CLIENT',
        entityIds: selectedClientIds,
        ...(action === 'add'
          ? { addTagIds: [bulkTagId] }
          : { removeTagIds: [bulkTagId] }),
      })
      toast.success(
        action === 'add'
          ? `Tag added to ${selectedClientIds.length} client(s)`
          : `Tag removed from ${selectedClientIds.length} client(s)`,
      )
      setBulkTagId('')
      loadClients()
    } catch (err: any) {
      toast.error(err.message || 'Failed to update tags')
    } finally {
      setBulkBusy(false)
    }
  }

  async function handleSendPortalInvite(e: React.FormEvent) {
    e.preventDefault()
    if (!invitingClient) return
    setProcessing(true)
    try {
      const url = URLS.clients.invite.replace('{clientId}', invitingClient.id)
      await cpApi.post(url, {})
      toast.success(
        `Client portal registration email sent to ${invitingClient.email || invitingClient.name}!`,
      )
      setInvitingClient(null)
    } catch (err: any) {
      toast.error(err.message || 'Failed to send client portal invitation')
    } finally {
      setProcessing(false)
    }
  }

  return (
    <div className="p-4 lg:p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <CpPageHeader
          title="Client Directory & Management"
          subtitle="Manage client relationships, smart-list tags, and client self-service portal invites"
        />

        {!isClient && (
          <button
            type="button"
            onClick={() => setShowTagManager(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#2A2A2A)] text-white hover:bg-[var(--cp-surface-2,#1A1A1A)] w-fit"
          >
            <TagIcon size={14} />
            <span>{canManageStaff ? 'Manage Tags' : 'View Tags'}</span>
          </button>
        )}
      </div>

      {/* Search & Smart-list Tag Filter Bar */}
      {!isClient && (
        <div className="p-4 rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] space-y-3">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="relative w-full sm:w-80">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--cp-text-3,#666)]"
              />
              <input
                type="text"
                placeholder="Search clients by name, email, or phone..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-xs rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] text-white border border-[var(--cp-border,#333)] outline-none focus:border-[var(--cp-primary,#10B981)]"
              />
            </div>

            <div className="text-xs text-[var(--cp-text-2,#AAA)]">
              Clients shown: <strong className="text-white">{clients.length}</strong>
            </div>
          </div>

          {tags.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--cp-border,#222)]">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--cp-text-3,#777)]">
                Smart-list Tags:
              </span>
              {tags.map((tag) => (
                <TagChip
                  key={tag.id}
                  tag={tag}
                  selected={selectedTagIds.includes(tag.id)}
                  onClick={() => toggleFilterTag(tag.id)}
                />
              ))}
              {selectedTagIds.length > 1 && (
                <button
                  type="button"
                  onClick={() => setTagMatch((m) => (m === 'any' ? 'all' : 'any'))}
                  className="ml-auto px-2.5 py-1 text-[10px] font-semibold rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-[var(--cp-text-2,#AAA)] hover:text-white"
                >
                  Match: {tagMatch.toUpperCase()}
                </button>
              )}
              {selectedTagIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedTagIds([])}
                  className="text-[10px] text-[var(--cp-text-3,#888)] hover:text-white underline"
                >
                  Clear
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Bulk Tagging Bar */}
      {!isClient && selectedClientIds.length > 0 && tags.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 p-3 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-primary,#10B981)]/40">
          <span className="text-xs font-semibold text-white">
            {selectedClientIds.length} selected
          </span>
          <select
            value={bulkTagId}
            onChange={(e) => setBulkTagId(e.target.value)}
            className="px-2.5 py-1.5 text-xs rounded-lg bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-white"
          >
            <option value="">Select tag...</option>
            {tags.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={!bulkTagId || bulkBusy}
            onClick={() => handleBulkTags('add')}
            className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-[var(--cp-primary,#10B981)] text-white disabled:opacity-50"
          >
            Add Tag
          </button>
          <button
            type="button"
            disabled={!bulkTagId || bulkBusy}
            onClick={() => handleBulkTags('remove')}
            className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-red-500/15 text-red-300 disabled:opacity-50"
          >
            Remove Tag
          </button>
        </div>
      )}

      {/* Clients Table */}
      <div className="rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-xs text-[var(--cp-text-2,#888)]">
            Loading client directory...
          </div>
        ) : clients.length === 0 ? (
          <div className="p-8 text-center text-xs text-[var(--cp-text-2,#888)]">
            No clients found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--cp-surface-2,#1A1A1A)] text-[var(--cp-text-3,#777)] uppercase text-[10px] font-bold border-b border-[var(--cp-border,#222)]">
                <tr>
                  {!isClient && (
                    <th className="px-3 py-3 w-8">
                      <input
                        type="checkbox"
                        checked={
                          clients.length > 0 &&
                          selectedClientIds.length === clients.length
                        }
                        onChange={(e) =>
                          setSelectedClientIds(
                            e.target.checked ? clients.map((c) => c.id) : [],
                          )
                        }
                      />
                    </th>
                  )}
                  <th className="px-4 py-3">Client Contact</th>
                  <th className="px-4 py-3">Phone Number</th>
                  {!isClient && <th className="px-4 py-3">Tags</th>}
                  <th className="px-4 py-3">Created On</th>
                  {!isClient && <th className="px-4 py-3 text-right">Portal Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--cp-border,#222)] text-[var(--cp-text-2,#AAA)]">
                {clients.map((client) => {
                  const clientTagIds = new Set((client.tags || []).map((t) => t.id))
                  const availableTags = tags.filter((t) => !clientTagIds.has(t.id))
                  return (
                    <tr
                      key={client.id}
                      className="hover:bg-[var(--cp-surface-2,#1A1A1A)]/50 transition-colors"
                    >
                      {!isClient && (
                        <td className="px-3 py-3.5">
                          <input
                            type="checkbox"
                            checked={selectedClientIds.includes(client.id)}
                            onChange={(e) =>
                              setSelectedClientIds((prev) =>
                                e.target.checked
                                  ? [...prev, client.id]
                                  : prev.filter((id) => id !== client.id),
                              )
                            }
                          />
                        </td>
                      )}
                      <td className="px-4 py-3.5">
                        <div className="font-bold text-white">{client.name}</div>
                        <div className="text-[10px] text-[var(--cp-text-3,#666)]">
                          {client.email || 'No email'}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-[var(--cp-text-3,#666)] font-mono">
                        {client.phone || 'N/A'}
                      </td>
                      {!isClient && (
                        <td className="px-4 py-3.5">
                          <div className="flex flex-wrap items-center gap-1">
                            {(client.tags || []).map((t) => (
                              <TagChip
                                key={t.id}
                                tag={t}
                                onRemove={() => handleRemoveTag(client.id, t.id)}
                              />
                            ))}
                            {availableTags.length > 0 && (
                              <select
                                value=""
                                onChange={(e) => handleAddTag(client.id, e.target.value)}
                                className="px-2 py-0.5 text-[10px] rounded-full bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#333)] text-[var(--cp-text-3,#888)] outline-none"
                              >
                                <option value="">+ Tag</option>
                                {availableTags.map((t) => (
                                  <option key={t.id} value={t.id}>
                                    {t.name}
                                  </option>
                                ))}
                              </select>
                            )}
                          </div>
                        </td>
                      )}
                      <td className="px-4 py-3.5 text-[var(--cp-text-3,#666)]">
                        {new Date(client.createdAt).toLocaleDateString()}
                      </td>
                      {!isClient && (
                        <td className="px-4 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => setInvitingClient(client)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] text-[var(--cp-primary,#10B981)] hover:bg-[var(--cp-surface-3,#252525)] border border-[var(--cp-border,#333)] transition-colors"
                          >
                            <Mail size={14} />
                            <span>Send Portal Invite</span>
                          </button>
                        </td>
                      )}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <TagManagerModal
        open={showTagManager}
        onOpenChange={setShowTagManager}
        tags={tags}
        onChanged={() => {
          loadTags()
          loadClients()
        }}
      />

      <Dialog
        open={!!invitingClient}
        onOpenChange={(open) => !open && setInvitingClient(null)}
        title="Invite Client to Portal"
      >
        <form
          onSubmit={handleSendPortalInvite}
          className="space-y-4 text-xs text-[var(--cp-text-2,#AAA)]"
        >
          <p>
            Send an account registration email to{' '}
            <strong className="text-white">{invitingClient?.name}</strong> (
            {invitingClient?.email || 'no email'}) allowing them to view assigned
            invoices, proposals, and appointments online.
          </p>

          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={() => setInvitingClient(null)}
              className="px-4 py-2 font-semibold rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] text-[var(--cp-text-2,#AAA)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={processing}
              className="px-4 py-2 font-semibold rounded-lg bg-[var(--cp-primary,#10B981)] text-white hover:opacity-90 disabled:opacity-50"
            >
              {processing ? 'Sending Invite...' : 'Send Portal Invitation'}
            </button>
          </div>
        </form>
      </Dialog>
    </div>
  )
}
