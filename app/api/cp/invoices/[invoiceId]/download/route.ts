import { NextRequest, NextResponse } from 'next/server'
import { streamCpFile } from '@/lib/cp-file-proxy'

/** One invoice's PDF. */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ invoiceId: string }> },
) {
  const { invoiceId } = await params
  // Ids only: nothing that could change the upstream path.
  if (!/^[A-Za-z0-9-]+$/.test(invoiceId)) {
    return NextResponse.json({ message: 'Invoice not found' }, { status: 404 })
  }
  return streamCpFile(req, `invoices/${invoiceId}/download`)
}
