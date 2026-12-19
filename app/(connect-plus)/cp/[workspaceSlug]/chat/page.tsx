'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import {
  CheckCheck,
  Download,
  ExternalLink,
  FileText,
  Loader2,
  MessageSquare,
  Mic,
  Paperclip,
  Plus,
  Search,
  Send,
  X,
} from 'lucide-react'
import { getCurrentUser } from '@/actions/auth'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import { getCpSocket } from '@/lib/cp-socket'
import { useCpRole } from '@/hooks/cp/useCpRole'
import { useCpWorkspaceStore } from '@/stores/cp-workspace.store'
import { CpEmptyState } from '@/components/cp/shared/CpEmptyState'
import { CpPageHeader } from '@/components/cp/shared/CpPageHeader'
import { ConversationAiToolbar } from '@/components/cp/ai/ConversationAiToolbar'
import { NewDirectChatModal } from '@/components/cp/chat/NewDirectChatModal'
import {
  CHAT_ATTACHMENT_ACCEPT,
  CHAT_ATTACHMENT_MAX_COUNT,
  formatFileSize,
  uploadChatAttachment,
  validateChatFile,
} from '@/components/cp/chat/chat-attachments'
import type { CpChatAttachment, CpConversation, CpMessage } from '@/lib/types/cp'

interface PendingAttachment {
  id: string
  file: File
  previewUrl?: string
  uploading: boolean
  uploaded?: CpChatAttachment
}

function getConversationDisplayName(conv: CpConversation): string {
  if (conv.name?.trim()) return conv.name.trim()
  if (conv.type === 'DIRECT') return 'Direct Conversation'
  if (conv.type === 'CLIENT_STAFF') return 'Client Conversation'
  return 'Workspace Chat'
}

function getLastMessagePreview(conv: CpConversation): string {
  if (!conv.lastMessage) return 'No messages yet'
  if (typeof conv.lastMessage === 'string') return conv.lastMessage
  return conv.lastMessage.content || 'Sent an attachment'
}

function getConversationTime(conv: CpConversation): string {
  const iso = conv.lastMessageAt || conv.updatedAt
  if (!iso) return ''
  const d = new Date(iso)
  return Number.isNaN(d.getTime())
    ? ''
    : d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

export default function ChatPage() {
  const { workspaceId } = useCpWorkspaceStore()
  const { isClient } = useCpRole()

  const [currentUserId, setCurrentUserId] = useState<string | null>(null)
  const [conversations, setConversations] = useState<CpConversation[]>([])
  const [activeConv, setActiveConv] = useState<CpConversation | null>(null)
  const [messages, setMessages] = useState<CpMessage[]>([])
  const [loading, setLoading] = useState(true)
  const [loadingMessages, setLoadingMessages] = useState(false)
  const [messageText, setMessageText] = useState('')
  const [search, setSearch] = useState('')
  const [pendingFiles, setPendingFiles] = useState<PendingAttachment[]>([])
  const [sending, setSending] = useState(false)
  const [dragActive, setDragActive] = useState(false)
  const [newChatOpen, setNewChatOpen] = useState(false)

  const messagesEndRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const activeConvIdRef = useRef<string | null>(null)
  const pendingFilesRef = useRef<PendingAttachment[]>([])

  useEffect(() => {
    activeConvIdRef.current = activeConv?.id ?? null
  }, [activeConv])

  useEffect(() => {
    pendingFilesRef.current = pendingFiles
  }, [pendingFiles])

  useEffect(() => {
    getCurrentUser().then((u) => {
      if (u?.id) setCurrentUserId(u.id)
    })
  }, [])

  // Revoke any remaining blob URLs when unmounting.
  useEffect(() => {
    return () => {
      for (const item of pendingFilesRef.current) {
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl)
      }
    }
  }, [])

  const loadConversations = useCallback(
    async (selectConvId?: string) => {
      if (!workspaceId) return
      setLoading(true)
      try {
        const res = await cpApi.get<any>(URLS.chat.my_chat)
        const list: CpConversation[] = Array.isArray(res.data)
          ? res.data
          : Array.isArray(res.data?.conversations)
            ? res.data.conversations
            : Array.isArray(res.data?.data)
              ? res.data.data
              : []

        setConversations(list)
        if (selectConvId) {
          const picked = list.find((c) => c.id === selectConvId)
          if (picked) setActiveConv(picked)
        } else if (list.length > 0 && !activeConvIdRef.current) {
          setActiveConv(list[0])
        }
      } catch (err) {
        toast.error(
          err instanceof Error ? err.message : 'Failed to load conversations',
        )
        setConversations([])
      } finally {
        setLoading(false)
      }
    },
    [workspaceId],
  )

  const loadMessages = useCallback(async (convId: string) => {
    setLoadingMessages(true)
    try {
      const url = URLS.chat.get_message.replace('{convId}', convId)
      const res = await cpApi.get<any>(url)
      const rawList: CpMessage[] = Array.isArray(res.data)
        ? res.data
        : Array.isArray(res.data?.messages)
          ? res.data.messages
          : Array.isArray(res.data?.data)
            ? res.data.data
            : []

      const ordered = [...rawList].sort(
        (a, b) =>
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
      )
      setMessages(ordered)
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to load messages',
      )
      setMessages([])
    } finally {
      setLoadingMessages(false)
    }
  }, [])

  useEffect(() => {
    loadConversations()
  }, [loadConversations])

  useEffect(() => {
    if (!activeConv) {
      setMessages([])
      return
    }
    loadMessages(activeConv.id)
    const readUrl = URLS.chat.mark_as_read.replace('{convId}', activeConv.id)
    cpApi.patch(readUrl).catch(() => {})
  }, [activeConv?.id, loadMessages])

  useEffect(() => {
    if (!workspaceId) return
    const socket = getCpSocket()
    if (!socket.connected) {
      socket.connect()
    }

    const handleIncoming = (payload: any) => {
      const incoming: CpMessage | undefined = payload?.message ?? payload
      if (!incoming?.id || !incoming?.conversationId) return
      if (incoming.conversationId === activeConvIdRef.current) {
        setMessages((prev) =>
          prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming],
        )
      }
      loadConversations(activeConvIdRef.current ?? undefined)
    }

    const handleHandoff = (payload: {
      conversationId?: string
      reason?: string
    }) => {
      toast.warning(
        `AI handed off conversation: ${payload?.reason ?? 'Human attention needed'}`,
      )
    }

    socket.on('cp:message', handleIncoming)
    socket.on('cp:message-received', handleIncoming)
    socket.on('cp:conversation-handoff', handleHandoff)

    return () => {
      socket.off('cp:message', handleIncoming)
      socket.off('cp:message-received', handleIncoming)
      socket.off('cp:conversation-handoff', handleHandoff)
    }
  }, [workspaceId, loadConversations])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length])

  function addFiles(fileList: FileList | File[]) {
    const incoming = Array.from(fileList)
    if (incoming.length === 0) return

    const remainingSlots = CHAT_ATTACHMENT_MAX_COUNT - pendingFiles.length
    if (remainingSlots <= 0) {
      toast.error(`Maximum ${CHAT_ATTACHMENT_MAX_COUNT} attachments per message`)
      return
    }

    const accepted: PendingAttachment[] = []
    for (const file of incoming.slice(0, remainingSlots)) {
      const err = validateChatFile(file)
      if (err) {
        toast.error(err)
        continue
      }
      accepted.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        file,
        previewUrl: file.type.startsWith('image/')
          ? URL.createObjectURL(file)
          : undefined,
        uploading: false,
      })
    }

    if (incoming.length > remainingSlots) {
      toast.warning(
        `Only the first ${remainingSlots} file(s) were added (max ${CHAT_ATTACHMENT_MAX_COUNT} per message)`,
      )
    }

    if (accepted.length > 0) {
      setPendingFiles((prev) => [...prev, ...accepted])
    }
  }

  function removePendingFile(id: string) {
    setPendingFiles((prev) => {
      const target = prev.find((f) => f.id === id)
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl)
      return prev.filter((f) => f.id !== id)
    })
  }

  function clearAllPendingFiles() {
    setPendingFiles((prev) => {
      for (const f of prev) {
        if (f.previewUrl) URL.revokeObjectURL(f.previewUrl)
      }
      return []
    })
  }

  function handleSaveAllImages(images: CpChatAttachment[]) {
    images.forEach((img, index) => {
      setTimeout(() => {
        const a = document.createElement('a')
        a.href = img.url
        a.download = img.name || `image-${index + 1}`
        a.target = '_blank'
        a.rel = 'noopener noreferrer'
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
      }, index * 150)
    })
  }

  async function handleSendMessage(e: React.FormEvent) {
    e.preventDefault()
    if (!activeConv || sending) return
    const trimmedText = messageText.trim()
    if (!trimmedText && pendingFiles.length === 0) return

    setSending(true)
    try {
      const uploadedAttachments: CpChatAttachment[] = []

      for (const item of pendingFiles) {
        if (item.uploaded) {
          uploadedAttachments.push(item.uploaded)
          continue
        }
        setPendingFiles((prev) =>
          prev.map((f) => (f.id === item.id ? { ...f, uploading: true } : f)),
        )
        const uploaded = await uploadChatAttachment(activeConv.id, item.file)
        uploadedAttachments.push(uploaded)
        setPendingFiles((prev) =>
          prev.map((f) =>
            f.id === item.id ? { ...f, uploading: false, uploaded } : f,
          ),
        )
      }

      const sendUrl = URLS.chat.send_message.replace('{convId}', activeConv.id)
      const res = await cpApi.post<CpMessage>(sendUrl, {
        ...(trimmedText ? { content: trimmedText } : {}),
        ...(uploadedAttachments.length > 0
          ? { attachments: uploadedAttachments }
          : {}),
      })

      const created = res.data
      if (created?.id) {
        setMessages((prev) =>
          prev.some((m) => m.id === created.id) ? prev : [...prev, created],
        )
      } else {
        await loadMessages(activeConv.id)
      }

      setMessageText('')
      clearAllPendingFiles()
      loadConversations(activeConv.id)
    } catch (err) {
      setPendingFiles((prev) => prev.map((f) => ({ ...f, uploading: false })))
      toast.error(err instanceof Error ? err.message : 'Failed to send message')
    } finally {
      setSending(false)
    }
  }

  const filteredConvs = conversations.filter((c) => {
    const title = getConversationDisplayName(c).toLowerCase()
    const preview = getLastMessagePreview(c).toLowerCase()
    const q = search.trim().toLowerCase()
    return !q || title.includes(q) || preview.includes(q)
  })

  return (
    <div className="p-4 lg:p-8 max-w-7xl mx-auto h-[calc(100vh-120px)] flex flex-col space-y-4">
      {/* Top Header */}
      <CpPageHeader
        title="Team & Client Messages"
        subtitle="Real-time workspace conversations, voice notes, images, and file sharing"
      />

      {/* Main Split Chat Layout */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-3 rounded-2xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#222)] overflow-hidden">
        {/* Left Side (1 Col): Conversations Directory */}
        <div
          className={`border-r border-[var(--cp-border,#222)] flex flex-col h-full min-h-0 bg-[var(--cp-surface-2,#181818)]/40 ${
            activeConv ? 'hidden lg:flex' : 'flex'
          }`}
        >
          <div className="p-4 border-b border-[var(--cp-border,#222)] space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--cp-text-1,#FFF)]">
                Conversations
              </h4>
              {!isClient && (
                <button
                  type="button"
                  onClick={() => setNewChatOpen(true)}
                  title="New direct conversation"
                  className="p-1.5 rounded-lg text-[var(--cp-primary,#10B981)] hover:bg-[var(--cp-surface-2,#222)] transition-colors"
                >
                  <Plus size={18} />
                </button>
              )}
            </div>

            <div className="relative">
              <Search
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--cp-text-3,#666)]"
              />
              <input
                type="text"
                placeholder="Search conversations..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg bg-[var(--cp-surface,#141414)] text-[var(--cp-text-1,#FFF)] border border-[var(--cp-border,#333)] outline-none focus:border-[var(--cp-primary,#10B981)]"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-[var(--cp-border,#222)]">
            {loading ? (
              <div className="p-4 space-y-3">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="h-14 rounded-xl bg-[var(--cp-surface,#141414)] animate-pulse"
                  />
                ))}
              </div>
            ) : filteredConvs.length === 0 ? (
              <div className="p-6 text-center space-y-2">
                <MessageSquare
                  size={22}
                  className="mx-auto text-[var(--cp-text-3,#666)]"
                />
                <p className="text-xs text-[var(--cp-text-2,#999)]">
                  No conversations found
                </p>
              </div>
            ) : (
              filteredConvs.map((conv) => {
                const active = activeConv?.id === conv.id
                const displayName = getConversationDisplayName(conv)
                const preview = getLastMessagePreview(conv)
                const timeLabel = getConversationTime(conv)
                return (
                  <div
                    key={conv.id}
                    onClick={() => {
                      clearAllPendingFiles()
                      setActiveConv(conv)
                    }}
                    className={`p-4 cursor-pointer transition-colors ${
                      active
                        ? 'bg-[var(--cp-primary,#10B981)]/10 border-l-4 border-[var(--cp-primary,#10B981)]'
                        : 'hover:bg-[var(--cp-surface-2,#222)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h5 className="text-xs font-bold text-[var(--cp-text-1,#FFF)] truncate">
                        {displayName}
                      </h5>
                      {timeLabel && (
                        <span className="text-[10px] text-[var(--cp-text-3,#666)] shrink-0">
                          {timeLabel}
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-[var(--cp-text-2,#888)] truncate mt-1">
                      {preview}
                    </p>
                  </div>
                )
              })
            )}
          </div>
        </div>

        {/* Right Side (2 Cols): Active Thread Panel */}
        <div
          className={`lg:col-span-2 flex flex-col h-full min-h-0 bg-[var(--cp-surface,#141414)] ${
            activeConv ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {activeConv ? (
            <>
              {/* Thread Header */}
              <div className="p-4 border-b border-[var(--cp-border,#222)] flex items-center justify-between bg-[var(--cp-surface-2,#181818)]/40">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setActiveConv(null)}
                    className="lg:hidden text-xs font-semibold text-[var(--cp-primary,#10B981)] pr-1"
                  >
                    Back
                  </button>
                  <div className="w-8 h-8 rounded-full bg-[var(--cp-primary,#10B981)]/10 text-[var(--cp-primary,#10B981)] flex items-center justify-center font-bold text-xs">
                    {getConversationDisplayName(activeConv)[0]?.toUpperCase() ||
                      'C'}
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-[var(--cp-text-1,#FFF)]">
                      {getConversationDisplayName(activeConv)}
                    </h4>
                    <p className="text-[10px] text-[var(--cp-primary,#10B981)]">
                      {activeConv.type === 'DIRECT'
                        ? 'Direct Message'
                        : 'Workspace Channel'}
                    </p>
                  </div>
                </div>
              </div>

              {!activeConv.id.startsWith('conv-') && (
                <ConversationAiToolbar
                  key={activeConv.id}
                  conversationId={activeConv.id}
                  onApplyDraft={(draft) => setMessageText(draft)}
                />
              )}

              {/* Thread Message Scroll View */}
              <div className="flex-1 p-4 overflow-y-auto space-y-4">
                {loadingMessages ? (
                  <div className="space-y-3">
                    {[1, 2, 3].map((i) => (
                      <div
                        key={i}
                        className="h-14 w-2/3 rounded-2xl bg-[var(--cp-surface-2,#1A1A1A)] animate-pulse"
                      />
                    ))}
                  </div>
                ) : messages.length === 0 ? (
                  <CpEmptyState
                    icon={<MessageSquare size={26} />}
                    title="No messages yet"
                    description="Start the conversation below or attach images, audio notes, or documents."
                  />
                ) : (
                  messages.map((msg) => {
                    const isMe = currentUserId
                      ? msg.senderId === currentUserId
                      : msg.senderName === 'You'
                    const senderLabel = isMe
                      ? 'You'
                      : msg.senderName || msg.senderRole || 'Member'
                    const attachments: CpChatAttachment[] = Array.isArray(
                      msg.attachments,
                    )
                      ? msg.attachments
                      : []
                    const imageAttachments = attachments.filter((a) =>
                      a.type?.startsWith('image/'),
                    )
                    const otherAttachments = attachments.filter(
                      (a) => !a.type?.startsWith('image/'),
                    )

                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${
                          isMe ? 'items-end' : 'items-start'
                        }`}
                      >
                        <div className="text-[10px] text-[var(--cp-text-3,#666)] mb-1">
                          {senderLabel}
                        </div>
                        <div
                          className={`max-w-[82%] sm:max-w-[75%] p-3 rounded-2xl text-xs space-y-2 ${
                            isMe
                              ? 'bg-[var(--cp-primary,#10B981)] text-white rounded-br-none'
                              : 'bg-[var(--cp-surface-2,#1F1F1F)] text-[var(--cp-text-1,#FFF)] rounded-bl-none border border-[var(--cp-border,#333)]'
                          }`}
                        >
                          {msg.content && (
                            <p className="whitespace-pre-wrap break-words leading-relaxed">
                              {msg.content}
                            </p>
                          )}

                          {/* Image Attachments Grid */}
                          {imageAttachments.length > 0 && (
                            <div className="space-y-1.5">
                              <div
                                className={`grid gap-1.5 ${
                                  imageAttachments.length === 1
                                    ? 'grid-cols-1'
                                    : 'grid-cols-2'
                                }`}
                              >
                                {imageAttachments.map((att) => (
                                  <a
                                    key={att.storageKey || att.url}
                                    href={att.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="group relative block overflow-hidden rounded-xl border border-black/20 bg-black/20"
                                  >
                                    <img
                                      src={att.url}
                                      alt={att.name}
                                      className="max-h-52 w-full object-cover transition-transform group-hover:scale-[1.02]"
                                    />
                                  </a>
                                ))}
                              </div>
                              {imageAttachments.length >= 2 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleSaveAllImages(imageAttachments)
                                  }
                                  className={`inline-flex items-center gap-1 text-[10px] font-semibold underline ${
                                    isMe ? 'text-white/90' : 'text-[#10B981]'
                                  }`}
                                >
                                  <Download size={11} />
                                  Save all ({imageAttachments.length})
                                </button>
                              )}
                            </div>
                          )}

                          {/* Audio & Document Attachments */}
                          {otherAttachments.length > 0 && (
                            <div className="space-y-1.5">
                              {otherAttachments.map((att) => {
                                const isAudio = att.type?.startsWith('audio/')
                                if (isAudio) {
                                  return (
                                    <div
                                      key={att.storageKey || att.url}
                                      className="rounded-xl bg-black/25 p-2 space-y-1"
                                    >
                                      <div className="flex items-center justify-between gap-2 text-[10px]">
                                        <span className="truncate font-medium inline-flex items-center gap-1">
                                          <Mic size={11} />
                                          {att.name}
                                        </span>
                                        <span className="opacity-75 shrink-0">
                                          {formatFileSize(att.size)}
                                        </span>
                                      </div>
                                      <audio
                                        controls
                                        src={att.url}
                                        className="h-8 w-full max-w-[240px]"
                                      />
                                    </div>
                                  )
                                }
                                return (
                                  <a
                                    key={att.storageKey || att.url}
                                    href={att.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-center justify-between gap-2 rounded-xl bg-black/25 px-2.5 py-2 hover:bg-black/35 transition-colors"
                                  >
                                    <div className="flex items-center gap-2 min-w-0">
                                      <FileText
                                        size={15}
                                        className="shrink-0 opacity-85"
                                      />
                                      <div className="min-w-0">
                                        <p className="text-[11px] font-semibold truncate">
                                          {att.name}
                                        </p>
                                        <p className="text-[10px] opacity-75">
                                          {formatFileSize(att.size)}
                                        </p>
                                      </div>
                                    </div>
                                    <ExternalLink
                                      size={13}
                                      className="shrink-0 opacity-80"
                                    />
                                  </a>
                                )
                              })}
                            </div>
                          )}

                          {/* Legacy single fileUrl fallback */}
                          {!attachments.length && msg.fileUrl && (
                            <a
                              href={msg.fileUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 text-[11px] underline"
                            >
                              <FileText size={12} />
                              View attachment
                            </a>
                          )}

                          <div
                            className={`text-[9px] text-right flex items-center justify-end gap-1 ${
                              isMe
                                ? 'text-white/70'
                                : 'text-[var(--cp-text-3,#777)]'
                            }`}
                          >
                            <span>
                              {new Date(msg.createdAt).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                            {isMe && <CheckCheck size={12} />}
                          </div>
                        </div>
                      </div>
                    )
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Message Input & Attachment Tray */}
              <div
                onDragOver={(e) => {
                  e.preventDefault()
                  setDragActive(true)
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault()
                  setDragActive(false)
                  if (e.dataTransfer.files?.length) {
                    addFiles(e.dataTransfer.files)
                  }
                }}
                className={`border-t border-[var(--cp-border,#222)] bg-[var(--cp-surface-2,#181818)]/40 transition-colors ${
                  dragActive ? 'ring-1 ring-[#10B981] bg-[#10B981]/5' : ''
                }`}
              >
                {pendingFiles.length > 0 && (
                  <div className="px-3 pt-2.5 flex items-center gap-2 overflow-x-auto">
                    {pendingFiles.map((item) => {
                      const isAudio = item.file.type.startsWith('audio/')
                      return (
                        <div
                          key={item.id}
                          className="relative flex items-center gap-2 rounded-xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] p-1.5 pr-7 shrink-0 max-w-[200px]"
                        >
                          {item.previewUrl ? (
                            <img
                              src={item.previewUrl}
                              alt={item.file.name}
                              className="w-8 h-8 rounded-lg object-cover shrink-0"
                            />
                          ) : (
                            <div className="w-8 h-8 rounded-lg bg-neutral-800 flex items-center justify-center text-[#10B981] shrink-0">
                              {isAudio ? (
                                <Mic size={14} />
                              ) : (
                                <FileText size={14} />
                              )}
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="text-[11px] font-medium text-white truncate">
                              {item.file.name}
                            </p>
                            <p className="text-[9px] text-[var(--cp-text-3,#888)]">
                              {item.uploading
                                ? 'Uploading...'
                                : formatFileSize(item.file.size)}
                            </p>
                          </div>
                          <button
                            type="button"
                            disabled={sending}
                            onClick={() => removePendingFile(item.id)}
                            aria-label={`Remove ${item.file.name}`}
                            className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-[var(--cp-text-3,#888)] hover:text-red-400"
                          >
                            <X size={12} />
                          </button>
                        </div>
                      )
                    })}
                  </div>
                )}

                <form
                  onSubmit={handleSendMessage}
                  className="p-3 flex items-center gap-2"
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept={CHAT_ATTACHMENT_ACCEPT}
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files?.length) addFiles(e.target.files)
                      e.target.value = ''
                    }}
                  />

                  <button
                    type="button"
                    disabled={sending}
                    onClick={() => fileInputRef.current?.click()}
                    title="Attach image, audio, PDF, or text file (max 25 MB)"
                    className="p-2 rounded-lg text-[var(--cp-text-3,#888)] hover:text-[var(--cp-primary,#10B981)] hover:bg-[var(--cp-surface,#141414)] disabled:opacity-40 transition-colors"
                  >
                    <Paperclip size={18} />
                  </button>

                  <input
                    type="text"
                    placeholder="Type a message or drop files..."
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    disabled={sending}
                    className="flex-1 px-4 py-2 text-xs rounded-xl bg-[var(--cp-surface,#141414)] border border-[var(--cp-border,#333)] text-[var(--cp-text-1,#FFF)] outline-none focus:border-[var(--cp-primary,#10B981)] disabled:opacity-60"
                  />

                  <button
                    type="submit"
                    disabled={
                      sending ||
                      (!messageText.trim() && pendingFiles.length === 0)
                    }
                    className="p-2.5 rounded-xl bg-[var(--cp-primary,#10B981)] text-white hover:bg-[var(--cp-primary,#10B981)]/90 disabled:opacity-40 transition-colors"
                  >
                    {sending ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <Send size={16} />
                    )}
                  </button>
                </form>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-xs text-[var(--cp-text-3,#666)]">
              Select a conversation to start messaging.
            </div>
          )}
        </div>
      </div>

      <NewDirectChatModal
        open={newChatOpen}
        onOpenChange={setNewChatOpen}
        currentUserId={currentUserId}
        onCreated={(conv) => {
          setActiveConv(conv)
          loadConversations(conv.id)
        }}
      />
    </div>
  )
}
