'use client'

import { CpPageHeader } from '@/components/cp/shared/CpPageHeader'
import { InvoiceForm } from '@/components/cp/invoices/InvoiceForm'
import { useCpWorkspaceStore } from '@/stores/cp-workspace.store'

export default function CreateInvoicePage() {
  const workspaceSlug = useCpWorkspaceStore((s) => s.workspaceSlug)
  return (
    <div className="p-4 lg:p-8 max-w-3xl mx-auto space-y-6">
      <CpPageHeader title="New invoice" backHref={`/cp/${workspaceSlug}/invoices`} />
      <InvoiceForm />
    </div>
  )
}
