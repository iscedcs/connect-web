import { NextRequest } from 'next/server'
import { streamCpFile } from '@/lib/cp-file-proxy'

/** CSV export of the workspace's invoices. */
export async function GET(req: NextRequest) {
  return streamCpFile(req, 'invoices/export')
}
