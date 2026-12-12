'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { toast } from 'sonner'
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  MessageSquare,
  Plus,
  Radio,
  Search,
  Send,
  Settings,
  ShieldAlert,
  Sparkles,
  User,
} from 'lucide-react'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import { getCpSocket } from '@/lib/cp-socket'
import { formatRelativeTime } from '@/lib/cp-utils'
import { useCpRole } from '@/hooks/cp/useCpRole'
import { useCpWorkspaceStore } from '@/stores/cp-workspace.store'
import { CpPageHeader } from '@/components/cp/shared/CpPageHeader'
import { CpEmptyState } from '@/components/cp/shared/CpEmptyState'
import { CpStatusBadge } from '@/components/cp/shared/CpStatusBadge'
import { ChannelSettingsModal } from '@/components/cp/messaging/ChannelSettingsModal'
import { NewMessageModal } from '@/components/cp/messaging/NewMessageModal'
import { ConversationAiToolbar } from '@/components/cp/ai/ConversationAiToolbar'
import { ContentAiModal } from '@/components/cp/ai/ContentAiModal'
import {
  extractArray,
  isQuotaExceededError,
  MESSAGING_CHANNEL_META,
} from '@/components/cp/messaging/messaging-constants'
import type {
  CpChannelAccount,
  CpInboxConversation,
  CpInboxMessage,
  CpMessagingChannel,
  CpPaginatedMeta,
} from '@/lib/types/cp'

type ChannelFilter = 'ALL' | CpMessagingChannel

export default function UnifiedInboxPage() {
  const params = useParams()
  const slug = (params?.workspaceSlug || params?.slug || '') as string
  const { workspaceId } = useCpWorkspaceStore()
  const { isClient, canManageStaff } = useCpRole()

  const [channels, setChannels] = useState<CpChannelAccount[]>([])
  const [conversations, setConversations] = useState<CpInboxConversation[]>([])
  const [meta, setMeta] = useState<CpPaginatedMeta | null>(null)
  const [page, setPage] = useState(1)
  const [channelFilter, setChannelFilter] = useState<ChannelFilter>('ALL')
  const [unassignedOnly, setUnassignedOnly] = useState(false)
  const [search, setSearch] = useState('')
  const [loadingInbox, setLoadingInbox] = useState(true)

  const [activeConv, setActiveConv] = useState<CpInboxConversation | null>(null)
  const [messages, setMessages] = useState<CpInboxMessage[]>([])
  const [loadingMessages, setLoadingMessages] = useState(false)

  const [composerText, setComposerText] = useState('')
  const [showWaTemplate, setShowWaTemplate] = useState(false)
  const [waTemplateName, setWaTemplateName] = useState('')
  const [waTemplateLang, setWaTemplateLang] = useState('en_US')
  const [sending, setSending] = useState(false)
  const [quotaError, setQuotaError] = useState<string | null>(null)

  const [channelModalOpen, setChannelModalOpen] = useState(false)
  const [newMsgModalOpen, setNewMsgModalOpen] = useState(false)
  const [contentAiOpen, setContentAiOpen] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const activeConvIdRef = useRef<string | null>(null)

  useEffect(() => {
    activeConvIdRef.current = activeConv?.id ?? null
  }, [activeConv])

  const loadChannels = useCallback(async () => {
    if (!workspaceId || isClient) return
    try {
      const res = await cpApi.get(URLS.messaging.channels)
      setChannels(extractArray<CpChannelAccount>(res.data))
    } catch {
      setChannels([])
    }
  }, [workspaceId, isClient])

  const loadInbox = useCallback(
    async (selectConversationId?: string) => {
      if (!workspaceId || isClient) return
      setLoadingInbox(true)
      try {
        const res = await cpApi.get<{
          data: CpInboxConversation[]
          meta?: CpPaginatedMeta
        }>(URLS.messaging.inbox, {
          params: {
            page,
            limit: 25,
            ...(channelFilter !== 'ALL' ? { channel: channelFilter } : {}),
            ...(unassignedOnly ? { unassignedOnly: true } : {}),
            ...(search.trim() ? { search: search.trim() } : {}),
          },
        })
        const items = extractArray<CpInboxConversation>(res.data, ['data'])
        setConversations(items)
        setMeta(res.data?.meta ?? null)

        if (selectConversationId) {
          const found = items.find((c) => c.id === selectConversationId)
          if (found) setActiveConv(found)
        } else if (activeConvIdRef.current) {
          const refreshed = items.find((c) => c.id === activeConvIdRef.current)
          if (refreshed) setActiveConv(refreshed)
        }
      } catch (err: unknown) {
        toast.error(
          err instanceof Error ? err.message : 'Failed to load inbox threads',
        )
      } finally {
        setLoadingInbox(false)
      }
    },
    [workspaceId, isClient, page, channelFilter, unassignedOnly, search],
  )

  const loadMessages = useCallback(async (conversationId: string) => {
    setLoadingMessages(true)
    try {
      const url = URLS.messaging.messages.replace(
        '{conversationId}',
        conversationId,
      )
      const res = await cpApi.get<{ data: CpInboxMessage[] }>(url, {
        params: { page: 1, limit: 50 },
      })
      setMessages(extractArray<CpInboxMessage>(res.data, ['data']))
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to load messages',
      )
      setMessages([])
    } finally {
      setLoadingMessages(false)
    }
  }, [])

  useEffect(() => {
    loadChannels()
  }, [loadChannels])

  useEffect(() => {
    loadInbox()
  }, [loadInbox])

  useEffect(() => {
    if (!activeConv) {
      setMessages([])
      return
    }
    setQuotaError(null)
    loadMessages(activeConv.id)
  }, [activeConv?.id, loadMessages])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length])

  useEffect(() => {
    if (!workspaceId || isClient) return
    const socket = getCpSocket()
    if (!socket.connected) {
      socket.connect()
    }

    const handleIncoming = (payload: {
      conversationId?: string
      message?: CpInboxMessage
    }) => {
      if (!payload?.conversationId || !payload?.message) return
      if (payload.conversationId === activeConvIdRef.current) {
        setMessages((prev) => {
          if (prev.some((m) => m.id === payload.message!.id)) return prev
          return [...prev, payload.message!]
        })
      }
      loadInbox()
    }

    const handleHandoff = (payload?: {
      conversationId?: string
      reason?: string
    }) => {
      toast.warning(
        payload?.reason
          ? `AI handoff requested: ${payload.reason}`
          : 'AI employee handed off a conversation to a human agent',
      )
      loadInbox(activeConvIdRef.current ?? undefined)
    }

    socket.on('cp:message-received', handleIncoming)
    socket.on('cp:conversation-handoff', handleHandoff)
    return () => {
      socket.off('cp:message-received', handleIncoming)
      socket.off('cp:conversation-handoff', handleHandoff)
    }
  }, [workspaceId, isClient, loadInbox])

  async function handleSendReply(e: React.FormEvent) {
    e.preventDefault()
    if (!activeConv || !composerText.trim()) return

    setSending(true)
    setQuotaError(null)
    try {
      if (activeConv.channel === 'IN_APP') {
        const url = URLS.chat.send_message.replace('{convId}', activeConv.id)
        const res = await cpApi.post(url, { content: composerText.trim() })
        const created = (res.data?.message ?? res.data) as
          | CpInboxMessage
          | undefined
        if (created?.id) {
          setMessages((prev) =>
            prev.some((m) => m.id === created.id) ? prev : [...prev, created],
          )
        } else {
          await loadMessages(activeConv.id)
        }
      } else {
        const payload: Record<string, unknown> = {
          conversationId: activeConv.id,
          channel: activeConv.channel,
          content: composerText.trim(),
        }
        if (activeConv.channelAccountId) {
          payload.channelAccountId = activeConv.channelAccountId
        }
        if (activeConv.channel === 'WHATSAPP' && waTemplateName.trim()) {
          payload.templateName = waTemplateName.trim()
          if (waTemplateLang.trim()) {
            payload.templateLanguage = waTemplateLang.trim()
          }
        }
        const res = await cpApi.post<{
          conversationId: string
          message: CpInboxMessage
        }>(URLS.messaging.send, payload)
        if (res.data?.message) {
          setMessages((prev) =>
            prev.some((m) => m.id === res.data.message.id)
              ? prev
              : [...prev, res.data.message],
          )
        }
      }

      setComposerText('')
      setWaTemplateName('')
      loadInbox(activeConv.id)
    } catch (err: unknown) {
      if (isQuotaExceededError(err)) {
        setQuotaError(
          err instanceof Error
            ? err.message
            : 'Monthly allowance exhausted and credit balance is insufficient.',
        )
      } else {
        toast.error(
          err instanceof Error ? err.message : 'Failed to send message',
        )
      }
    } finally {
      setSending(false)
    }
  }

  function getConversationTitle(conv: CpInboxConversation): string {
    return (
      conv.lead?.name ||
      conv.client?.name ||
      conv.name ||
      conv.externalContactAddress ||
      'Conversation'
    )
  }

  if (isClient) {
    return (
      <div className="p-4 lg:p-8 max-w-4xl mx-auto">
        <CpEmptyState
          icon={<ShieldAlert size={28} />}
          title="Staff Access Required"
          description="The Omnichannel Inbox is reserved for workspace staff and administrators."
        />
      </div>
    )
  }

  const activeChannelCount = channels.filter((c) => c.status === 'ACTIVE').length

  return (
    <div className="p-4 lg:p-6 max-w-7xl mx-auto space-y-4">
      <CpPageHeader
        title="Unified Inbox"
        subtitle="Manage SMS, WhatsApp, and in-app customer conversations in one feed"
        rightAction={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setChannelModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--cp-surface,#141414)] hover:bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs font-semibold text-[var(--cp-text-1,#FFF)] transition-colors"
            >
              <Settings size={14} />
              Channels
              <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-[var(--cp-primary,#10B981)]/15 text-[#10B981]">
                {activeChannelCount}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setNewMsgModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--cp-primary,#10B981)] hover:opacity-90 text-xs font-semibold text-white transition-opacity"
            >
              <Plus size={14} />
              New Message
            </button>
          </div>
        }
      />

      {/* Split-Pane Inbox */}
      <div className="h-[calc(100vh-195px)] min-h-[520px] rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] overflow-hidden grid grid-cols-1 lg:grid-cols-[340px_1fr]">
        {/* Left Pane: Thread List */}
        <div
          className={`flex flex-col border-r border-[var(--cp-border,#222)] min-h-0 ${
            activeConv ? 'hidden lg:flex' : 'flex'
          }`}
        >
          {/* Filters */}
          <div className="p-3 space-y-2.5 border-b border-[var(--cp-border,#222)]">
            <div className="relative">
              <Search
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--cp-text-3,#666)]"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setPage(1)
                }}
                placeholder="Search contact or phone..."
                className="w-full pl-8 pr-3 py-2 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-[var(--cp-text-1,#FFF)] focus:outline-none focus:border-[var(--cp-primary,#10B981)]"
              />
            </div>

            <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
              {(['ALL', 'WHATSAPP', 'SMS', 'IN_APP'] as ChannelFilter[]).map(
                (ch) => (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => {
                      setChannelFilter(ch)
                      setPage(1)
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-colors ${
                      channelFilter === ch
                        ? 'bg-[var(--cp-primary,#10B981)]/15 text-[#10B981] border border-[var(--cp-primary,#10B981)]/30'
                        : 'text-[var(--cp-text-3,#888)] hover:text-white hover:bg-[var(--cp-surface-2,#1A1A1A)]'
                    }`}
                  >
                    {ch === 'ALL' ? 'All' : MESSAGING_CHANNEL_META[ch].label}
                  </button>
                ),
              )}
            </div>

            <label className="flex items-center gap-2 text-[11px] text-[var(--cp-text-2,#999)] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={unassignedOnly}
                onChange={(e) => {
                  setUnassignedOnly(e.target.checked)
                  setPage(1)
                }}
                className="rounded border-[var(--cp-border,#333)] bg-[var(--cp-surface-2,#1A1A1A)] text-[#10B981]"
              />
              Unassigned threads only
            </label>
          </div>

          {/* Conversation Items */}
          <div className="flex-1 overflow-y-auto divide-y divide-[var(--cp-border,#222)]">
            {loadingInbox ? (
              <div className="p-4 space-y-3">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className="h-16 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] animate-pulse"
                  />
                ))}
              </div>
            ) : conversations.length === 0 ? (
              <div className="p-6 text-center space-y-2">
                <MessageSquare
                  size={24}
                  className="mx-auto text-[var(--cp-text-3,#666)]"
                />
                <p className="text-xs font-medium text-[var(--cp-text-1,#FFF)]">
                  No conversations found
                </p>
                <p className="text-[11px] text-[var(--cp-text-3,#777)]">
                  Start an outbound SMS or WhatsApp thread or adjust your filter.
                </p>
              </div>
            ) : (
              conversations.map((conv) => {
                const isSelected = activeConv?.id === conv.id
                const chanMeta = MESSAGING_CHANNEL_META[conv.channel]
                const latestMsg = conv.messages?.[0]
                const entityBadge = conv.lead
                  ? 'Lead'
                  : conv.client
                    ? 'Client'
                    : 'Unassigned'

                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => setActiveConv(conv)}
                    className={`w-full text-left p-3.5 transition-colors hover:bg-[var(--cp-surface-2,#1A1A1A)] ${
                      isSelected
                        ? 'bg-[var(--cp-surface-2,#1A1A1A)] border-l-2 border-l-[#10B981]'
                        : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-[var(--cp-text-1,#FFF)] truncate">
                          {getConversationTitle(conv)}
                        </p>
                        {conv.externalContactAddress && (
                          <p className="text-[11px] text-[var(--cp-text-3,#777)] truncate">
                            {conv.externalContactAddress}
                          </p>
                        )}
                      </div>
                      <span className="text-[10px] text-[var(--cp-text-3,#666)] shrink-0">
                        {formatRelativeTime(
                          conv.lastMessageAt || conv.createdAt,
                        )}
                      </span>
                    </div>

                    {latestMsg?.content && (
                      <p className="text-[11px] text-[var(--cp-text-2,#999)] truncate mt-1.5">
                        {latestMsg.direction === 'OUTBOUND' ? 'You: ' : ''}
                        {latestMsg.content}
                      </p>
                    )}

                    <div className="flex items-center gap-1.5 mt-2">
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                          chanMeta?.badgeClass ?? ''
                        }`}
                      >
                        {chanMeta?.label ?? conv.channel}
                      </span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-neutral-800 text-neutral-300">
                        {entityBadge}
                      </span>
                    </div>
                  </button>
                )
              })
            )}
          </div>

          {/* Pagination */}
          {meta && meta.totalPages > 1 && (
            <div className="p-2.5 border-t border-[var(--cp-border,#222)] flex items-center justify-between text-[11px] text-[var(--cp-text-3,#888)]">
              <span>
                Page {meta.page} of {meta.totalPages}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="p-1 rounded hover:bg-[var(--cp-surface-2,#1A1A1A)] disabled:opacity-40"
                >
                  <ChevronLeft size={14} />
                </button>
                <button
                  type="button"
                  disabled={page >= meta.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="p-1 rounded hover:bg-[var(--cp-surface-2,#1A1A1A)] disabled:opacity-40"
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right Pane: Thread View & Composer */}
        <div
          className={`flex flex-col min-h-0 bg-[#101010] ${
            activeConv ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {!activeConv ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
              <div className="w-14 h-14 rounded-2xl bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] flex items-center justify-center text-[var(--cp-primary,#10B981)] mb-3">
                <Radio size={24} />
              </div>
              <h3 className="text-sm font-bold text-[var(--cp-text-1,#FFF)]">
                Select a conversation
              </h3>
              <p className="text-xs text-[var(--cp-text-3,#777)] max-w-xs mt-1">
                Choose a thread on the left or click &ldquo;New Message&rdquo; to
                start an SMS or WhatsApp conversation.
              </p>
            </div>
          ) : (
            <>
              {/* Thread Header */}
              <div className="px-4 py-3 border-b border-[var(--cp-border,#222)] bg-[var(--cp-surface,#141414)] flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => setActiveConv(null)}
                    className="lg:hidden p-1.5 -ml-1 rounded-lg hover:bg-[var(--cp-surface-2,#1A1A1A)] text-[var(--cp-text-2,#999)]"
                  >
                    <ArrowLeft size={16} />
                  </button>
                  <div className="w-9 h-9 rounded-full bg-[var(--cp-primary,#10B981)]/15 text-[#10B981] flex items-center justify-center shrink-0">
                    <User size={16} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-[var(--cp-text-1,#FFF)] truncate">
                        {getConversationTitle(activeConv)}
                      </h3>
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                          MESSAGING_CHANNEL_META[activeConv.channel]
                            ?.badgeClass ?? ''
                        }`}
                      >
                        {MESSAGING_CHANNEL_META[activeConv.channel]?.label ??
                          activeConv.channel}
                      </span>
                    </div>
                    <p className="text-[11px] text-[var(--cp-text-3,#888)] truncate">
                      {activeConv.externalContactAddress || 'Internal chat'}
                      {activeConv.channelAccount?.displayName
                        ? ` • via ${activeConv.channelAccount.displayName}`
                        : ''}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {activeConv.lead && (
                    <Link
                      href={`/cp/${slug}/leads`}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] hover:bg-neutral-800 border border-[var(--cp-border,#222)] text-[11px] text-[var(--cp-text-2,#AAA)]"
                    >
                      Lead <ExternalLink size={11} />
                    </Link>
                  )}
                  {activeConv.client && (
                    <Link
                      href={`/cp/${slug}/clients`}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] hover:bg-neutral-800 border border-[var(--cp-border,#222)] text-[11px] text-[var(--cp-text-2,#AAA)]"
                    >
                      Client <ExternalLink size={11} />
                    </Link>
                  )}
                </div>
              </div>

              {/* Message Feed */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {loadingMessages ? (
                  <div className="space-y-3">
                    {[1, 2, 3].map((i) => (
                      <div
                        key={i}
                        className="h-14 w-2/3 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] animate-pulse"
                      />
                    ))}
                  </div>
                ) : messages.length === 0 ? (
                  <p className="text-center text-xs text-[var(--cp-text-3,#777)] py-12">
                    No messages in this conversation yet.
                  </p>
                ) : (
                  messages.map((msg) => {
                    const isOutbound = msg.direction === 'OUTBOUND'
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${
                          isOutbound ? 'items-end' : 'items-start'
                        }`}
                      >
                        <div
                          className={`max-w-[80%] sm:max-w-[70%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                            isOutbound
                              ? 'bg-[#10B981]/15 border border-[#10B981]/30 text-[var(--cp-text-1,#FFF)]'
                              : 'bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-[var(--cp-text-1,#FFF)]'
                          }`}
                        >
                          <p className="whitespace-pre-wrap break-words">
                            {msg.content}
                          </p>
                          {msg.failureReason && (
                            <p className="text-[11px] text-red-400 mt-1.5 border-t border-red-500/20 pt-1">
                              Failed: {msg.failureReason}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 mt-1 px-1 text-[10px] text-[var(--cp-text-3,#777)]">
                          <span>{formatRelativeTime(msg.createdAt)}</span>
                          {isOutbound && msg.deliveryStatus && (
                            <>
                              <span>•</span>
                              {msg.deliveryStatus === 'DELIVERED' ||
                              msg.deliveryStatus === 'READ' ? (
                                <CheckCheck
                                  size={12}
                                  className="text-[#10B981]"
                                />
                              ) : msg.deliveryStatus === 'SENT' ? (
                                <Check size={12} className="text-blue-400" />
                              ) : msg.deliveryStatus === 'QUEUED' ? (
                                <Clock size={11} className="text-amber-400" />
                              ) : (
                                <CpStatusBadge
                                  status={msg.deliveryStatus}
                                  className="text-[9px] px-1.5 py-0"
                                />
                              )}
                              <span>{msg.deliveryStatus}</span>
                            </>
                          )}
                        </div>
                      </div>
                    )
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* AI Employee Conversation Toolbar */}
              <div className="px-3 pt-2.5">
                <ConversationAiToolbar
                  key={activeConv.id}
                  conversationId={activeConv.id}
                  initialMode={activeConv.aiMode ?? 'SUGGEST_ONLY'}
                  onApplyDraft={(draft) => setComposerText(draft)}
                  onModeChanged={(mode) =>
                    setActiveConv((prev) =>
                      prev ? { ...prev, aiMode: mode } : prev,
                    )
                  }
                />
              </div>

              {/* Composer */}
              <div className="p-3 border-t border-[var(--cp-border,#222)] bg-[var(--cp-surface,#141414)] space-y-2">
                {quotaError && (
                  <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <AlertTriangle
                        size={15}
                        className="text-amber-400 shrink-0"
                      />
                      <p className="text-xs text-amber-200 truncate">
                        {quotaError}
                      </p>
                    </div>
                    <Link
                      href={`/cp/${slug}/campaigns?tab=metering`}
                      className="px-2.5 py-1 rounded-md bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-[11px] font-semibold shrink-0"
                    >
                      Top up Credits
                    </Link>
                  </div>
                )}

                {activeConv.channel === 'WHATSAPP' && (
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => setShowWaTemplate((v) => !v)}
                      className="text-[11px] font-medium text-[var(--cp-text-3,#888)] hover:text-[#10B981]"
                    >
                      {showWaTemplate
                        ? 'Hide WhatsApp template options'
                        : '+ Optional WhatsApp template'}
                    </button>
                    {showWaTemplate && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <input
                          type="text"
                          value={waTemplateName}
                          onChange={(e) => setWaTemplateName(e.target.value)}
                          placeholder="Template name (optional)"
                          className="sm:col-span-2 px-2.5 py-1.5 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-[var(--cp-text-1,#FFF)] focus:outline-none focus:border-[var(--cp-primary,#10B981)]"
                        />
                        <input
                          type="text"
                          value={waTemplateLang}
                          onChange={(e) => setWaTemplateLang(e.target.value)}
                          placeholder="en_US"
                          className="px-2.5 py-1.5 rounded-lg bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-[var(--cp-text-1,#FFF)] focus:outline-none focus:border-[var(--cp-primary,#10B981)]"
                        />
                      </div>
                    )}
                  </div>
                )}

                <form
                  onSubmit={handleSendReply}
                  className="flex items-end gap-2"
                >
                  <textarea
                    rows={2}
                    value={composerText}
                    onChange={(e) => setComposerText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault()
                        handleSendReply(e)
                      }
                    }}
                    placeholder={`Reply via ${MESSAGING_CHANNEL_META[activeConv.channel]?.label ?? activeConv.channel}...`}
                    className="flex-1 px-3 py-2 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] border border-[var(--cp-border,#222)] text-xs text-[var(--cp-text-1,#FFF)] focus:outline-none focus:border-[var(--cp-primary,#10B981)] resize-none"
                  />
                  <button
                    type="button"
                    onClick={() => setContentAiOpen(true)}
                    title="Generate reply with Content AI"
                    className="h-10 px-3 rounded-xl bg-[var(--cp-surface-2,#1A1A1A)] hover:bg-neutral-800 border border-[var(--cp-border,#222)] text-[#10B981] text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors"
                  >
                    <Sparkles size={14} />
                    <span className="hidden sm:inline">Write with AI</span>
                  </button>
                  <button
                    type="submit"
                    disabled={sending || !composerText.trim()}
                    className="h-10 px-4 rounded-xl bg-[var(--cp-primary,#10B981)] hover:opacity-90 text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-40 shrink-0"
                  >
                    <Send size={14} />
                    {sending ? 'Sending' : 'Send'}
                  </button>
                </form>
              </div>
            </>
          )}
        </div>
      </div>

      <ChannelSettingsModal
        open={channelModalOpen}
        onOpenChange={setChannelModalOpen}
        channels={channels}
        canManage={canManageStaff}
        onSaved={loadChannels}
      />

      <NewMessageModal
        open={newMsgModalOpen}
        onOpenChange={setNewMsgModalOpen}
        workspaceSlug={slug}
        channels={channels}
        onOpenChannelSettings={() => setChannelModalOpen(true)}
        onSent={(conversationId) => loadInbox(conversationId)}
      />

      <ContentAiModal
        open={contentAiOpen}
        onOpenChange={setContentAiOpen}
        defaultContentType={
          activeConv?.channel === 'SMS'
            ? 'SMS_REPLY'
            : activeConv?.channel === 'WHATSAPP'
              ? 'WHATSAPP_REPLY'
              : 'SMS_REPLY'
        }
        contextConversationId={activeConv?.id}
        onApply={(text) => setComposerText(text)}
      />
    </div>
  )
}
