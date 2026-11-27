'use client'

import { useParams, useRouter } from 'next/navigation'
import { FileX } from 'lucide-react'
import { useInvoice } from '@/hooks/cp/useInvoice'
import { useCpWorkspaceStore } from '@/stores/cp-workspace.store'
import { CpPageHeader } from '@/components/cp/shared/CpPageHeader'
import { CpEmptyState } from '@/components/cp/shared/CpEmptyState'
import { InvoiceForm } from '@/components/cp/invoices/InvoiceForm'

export default function EditInvoicePage() {
  const invoiceId = useParams()?.invoiceId as string
  const router = useRouter()
  const workspaceSlug = useCpWorkspaceStore((s) => s.workspaceSlug)
  const { invoice, loading, error } = useInvoice(invoiceId)
  const back = `/cp/${workspaceSlug}/invoices/${invoiceId}`

  if (loading) {
    return (
      <div className="p-4 lg:p-8 max-w-3xl mx-auto">
        <div className="h-64 rounded-xl bg-[#141414] border border-[#222222] animate-pulse" />
      </div>
    )
  }

  if (!invoice || invoice.status !== 'DRAFT') {
    return (
      <div className="p-4 lg:p-8 max-w-2xl mx-auto">
        <CpEmptyState
          icon={<FileX size={28} />}
          title={invoice ? 'Only drafts can be edited' : 'Invoice unavailable'}
          description={error ?? undefined}
          action={
            <button
              onClick={() => router.push(invoice ? back : `/cp/${workspaceSlug}/invoices`)}
              className="px-5 py-2 rounded-full bg-white text-black text-xs font-bold hover:bg-neutral-200"
            >
              Go back
            </button>
          }
        />
      </div>
    )
  }

  return (
    <div className="p-4 lg:p-8 max-w-3xl mx-auto space-y-6">
      <CpPageHeader title={`Edit ${invoice.invoiceNumber}`} backHref={back} />
      <InvoiceForm invoice={invoice} />
    </div>
  )
}
