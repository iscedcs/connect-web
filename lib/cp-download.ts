import { cpApi } from '@/lib/cp-api'

/** Fetches a file through cpApi (so the workspace header and refresh apply) and saves it. */
export async function downloadCpFile(url: string, filename: string): Promise<void> {
  const res = await cpApi.get<Blob>(url, { responseType: 'blob' })
  const href = URL.createObjectURL(res.data)
  const link = document.createElement('a')
  link.href = href
  link.download = filename
  link.click()
  URL.revokeObjectURL(href)
}
