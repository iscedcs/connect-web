'use client'

import { useParams, useRouter } from 'next/navigation'
import { FileX } from 'lucide-react'
import { formatMoney } from '@/lib/cp-money'
import { useInvoice } from '@/hooks/cp/useInvoice'
import { useCpWorkspaceStore } from '@/stores/cp-workspace.store'
import { CpPageHeader } from '@/components/cp/shared/CpPageHeader'
import { CpEmptyState } from '@/components/cp/shared/CpEmptyState'
import { CpStatusBadge } from '@/components/cp/shared/CpStatusBadge'
import { InvoiceActions } from '@/components/cp/invoices/InvoiceActions'

const date = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { dateStyle: 'medium', timeZone: 'UTC' })

export default function InvoiceDetailPage() {
  const invoiceId = useParams()?.invoiceId as string
  const router = useRouter()
  const workspaceSlug = useCpWorkspaceStore((s) => s.workspaceSlug)
  const { invoice, loading, error, reload } = useInvoice(invoiceId)
  const listHref = `/cp/${workspaceSlug}/invoices`

  if (loading) {
    return (
      <div className="p-4 lg:p-8 max-w-3xl mx-auto">
        <div className="h-72 rounded-xl bg-[#141414] border border-[#222222] animate-pulse" />
      </div>
    )
  }

  if (!invoice) {
    return (
      <div className="p-4 lg:p-8 max-w-2xl mx-auto">
        <CpEmptyState
          icon={<FileX size={28} />}
          title="Invoice unavailable"
          description={error ?? undefined}
          action={
            <button
              onClick={() => router.push(listHref)}
              className="px-5 py-2 rounded-full bg-white text-black text-xs font-bold hover:bg-neutral-200"
            >
              Back to invoices
            </button>
          }
        />
      </div>
    )
  }

  const money = (value: string | null) => formatMoney(value, invoice.currency)
  const company = invoice.workspace?.companyProfile
  const bank = company?.invoiceDefaults?.bankDetails
  const bankLines = [bank?.bankName, bank?.accountName, bank?.accountNumber].filter(Boolean)
  const subtotal = invoice.items.reduce((sum, item) => sum + Number(item.total), 0)

  return (
    <div className="p-4 lg:p-8 max-w-3xl mx-auto space-y-6">
      <CpPageHeader title={invoice.invoiceNumber} backHref={listHref} />
      <InvoiceActions invoice={invoice} onChanged={reload} />

      <div className="p-5 sm:p-7 rounded-2xl bg-[#141414] border border-[#222222] space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-2xl font-extrabold text-white">{money(invoice.totalAmount)}</p>
            <p className="text-[11px] text-neutral-500">
              Created {new Date(invoice.createdAt).toLocaleDateString()}
              {invoice.dueDate && ` · due ${date(invoice.dueDate)}`}
              {invoice.paidAt && ` · paid ${new Date(invoice.paidAt).toLocaleDateString()}`}
              {invoice.paidVia && ` by ${invoice.paidVia.toLowerCase()}`}
              {invoice.externalRef && ` (ref ${invoice.externalRef})`}
            </p>
          </div>
          <CpStatusBadge status={invoice.status} />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-xs">
          <Party
            title="From"
            lines={[
              company?.name ?? invoice.workspace?.name,
              company?.contactEmail,
              company?.contactPhone,
            ]}
          />
          <Party
            title="Billed to"
            lines={[invoice.client.name, invoice.client.email, invoice.client.phone]}
          />
        </div>

        <div className="border-t border-[#222222] pt-4 space-y-2">
          {invoice.items.map((item) => (
            <div key={item.id} className="flex justify-between gap-4 text-xs">
              <div className="min-w-0">
                <p className="text-white font-semibold truncate">{item.description}</p>
                <p className="text-neutral-500">
                  {Number(item.quantity)} × {money(item.unitPrice)}
                </p>
              </div>
              <p className="text-white shrink-0">{money(item.total)}</p>
            </div>
          ))}
        </div>

        <dl className="border-t border-[#222222] pt-4 text-xs text-neutral-300 space-y-1">
          <Total label="Subtotal" value={formatMoney(subtotal, invoice.currency)} />
          {Number(invoice.taxAmount) > 0 && <Total label="VAT" value={money(invoice.taxAmount)} />}
          {Number(invoice.discountAmount) > 0 && (
            <Total label="Discount" value={`− ${money(invoice.discountAmount)}`} />
          )}
          <Total label="Total" value={money(invoice.totalAmount)} strong />
        </dl>

        {bankLines.length > 0 && <Party title="Pay to" lines={bankLines} />}
        {invoice.notes && <Party title="Notes" lines={[invoice.notes]} />}
      </div>
    </div>
  )
}

function Party({ title, lines }: { title: string; lines: Array<string | null | undefined> }) {
  return (
    <div className="text-xs">
      <p className="text-[10px] uppercase font-bold text-neutral-500 tracking-wider">{title}</p>
      {lines.filter(Boolean).map((line, index) => (
        <p key={index} className={`break-words ${index === 0 ? 'text-white font-semibold' : 'text-neutral-400'}`}>
          {line}
        </p>
      ))}
    </div>
  )
}

function Total({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`flex justify-between ${strong ? 'text-sm font-bold text-white pt-1' : ''}`}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  )
}
