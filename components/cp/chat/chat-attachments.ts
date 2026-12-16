import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import type {
  CpChatAttachment,
  CpPresignAttachmentResponse,
} from '@/lib/types/cp'

export const CHAT_ATTACHMENT_ALLOWED_MIMES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'audio/mpeg',
  'audio/mp4',
  'audio/ogg',
  'audio/webm',
  'application/pdf',
  'text/plain',
] as const

export const CHAT_ATTACHMENT_ACCEPT = CHAT_ATTACHMENT_ALLOWED_MIMES.join(',')

export const CHAT_ATTACHMENT_MAX_BYTES = 25 * 1024 * 1024 // 25 MB
export const CHAT_ATTACHMENT_MAX_COUNT = 10

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function validateChatFile(file: File): string | null {
  if (!file) return 'No file selected'
  const allowed = CHAT_ATTACHMENT_ALLOWED_MIMES as readonly string[]
  if (!allowed.includes(file.type)) {
    return `${file.name}: unsupported type (${file.type || 'unknown'}). Allowed: JPG, PNG, WebP, GIF, audio, PDF, TXT.`
  }
  if (file.size < 1 || file.size > CHAT_ATTACHMENT_MAX_BYTES) {
    return `${file.name}: exceeds 25 MB size limit.`
  }
  return null
}

/**
 * Presigns a chat attachment upload against connect-nest and PUTs the file
 * directly to the returned object storage URL (skipping PUT only for dev mock URLs).
 */
export async function uploadChatAttachment(
  convId: string,
  file: File,
): Promise<CpChatAttachment> {
  const presignUrl = URLS.chat.presign_attachment.replace('{convId}', convId)
  const res = await cpApi.post<CpPresignAttachmentResponse>(presignUrl, {
    filename: file.name,
    mimeType: file.type,
    sizeBytes: file.size,
  })

  const { uploadUrl, storageKey, publicUrl } = res.data

  if (!uploadUrl.includes('mock_signature=true')) {
    const putRes = await fetch(uploadUrl, {
      method: 'PUT',
      headers: {
        'Content-Type': file.type,
      },
      body: file,
    })
    if (!putRes.ok) {
      throw new Error(`Upload failed for ${file.name} (${putRes.status})`)
    }
  }

  return {
    url: publicUrl,
    storageKey,
    name: file.name,
    type: file.type,
    size: file.size,
  }
}
