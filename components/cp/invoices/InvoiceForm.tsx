'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Plus, Trash2 } from 'lucide-react'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import { isCpManager } from '@/lib/cp-nav'
import {
  computeTotals,
  deriveTaxRate,
  formatMoney,
  parseDecimal,
  toDecimalString,
  type LineInput,
} from '@/lib/cp-money'
import { useCpWorkspaceStore } from '@/stores/cp-workspace.store'
import type {
  CpClientOption,
  CpInvoice,
  CpInvoiceDefaults,
  CpPaginated,
} from '@/lib/types/cp'

const BLANK_LINE: LineInput = { description: '', quantity: '1', unitPrice: '' }
const DEFAULT_VAT = '7.5'

const trimDecimal = (value: string) => {
  const units = parseDecimal(value)
  return units === null ? value : toDecimalString(units)
}

/** Create a draft, or edit one when `invoice` is given. */
export function InvoiceForm({ invoice }: { invoice?: CpInvoice }) {
  const router = useRouter()
  const { workspaceId, workspaceSlug, role } = useCpWorkspaceStore()
  const manager = isCpManager(role)

  const existingTax = parseDecimal(invoice?.taxAmount ?? '0') ?? BigInt(0)
  const existingSubtotal = (invoice?.items ?? []).reduce(
    (sum, item) => sum + (parseDecimal(item.total) ?? BigInt(0)),
    BigInt(0),
  )

  const [clients, setClients] = useState<CpClientOption[] | null>(null)
  const [clientId, setClientId] = useState(invoice?.clientId ?? '')
  const [dueDate, setDueDate] = useState(invoice?.dueDate?.slice(0, 10) ?? '')
  const [currency, setCurrency] = useState(invoice?.currency ?? 'NGN')
  const [items, setItems] = useState<LineInput[]>(
    invoice
      ? invoice.items.map((item) => ({
          description: item.description,
          quantity: trimDecimal(item.quantity),
          unitPrice: trimDecimal(item.unitPrice),
        }))
      : [{ ...BLANK_LINE }],
  )
  const [vatOn, setVatOn] = useState(existingTax > BigInt(0))
  const [vatRate, setVatRate] = useState(
    existingTax > BigInt(0) ? deriveTaxRate(existingTax, existingSubtotal) : DEFAULT_VAT,
  )
  const [discount, setDiscount] = useState(
    invoice?.discountAmount && Number(invoice.discountAmount) > 0
      ? trimDecimal(invoice.discountAmount)
      : '',
  )
  const [notes, setNotes] = useState(invoice?.notes ?? '')
  const [saving, setSaving] = useState(false)

  const totals = computeTotals(items, vatOn ? vatRate : null, discount)

  // Clients to bill (new invoices only; a draft keeps its client).
  useEffect(() => {
    if (invoice || !workspaceId || !role) return
    cpApi
      .get<CpPaginated<CpClientOption>>(manager ? URLS.clients.all : URLS.clients.assigned, {
        params: { limit: 100 },
      })
      .then((res) => setClients(res.data.data))
      .catch((err) => toast.error(err instanceof Error ? err.message : 'Could not load clients'))
  }, [invoice, workspaceId, role, manager])

  // Defaults from Settings -> Company.
  useEffect(() => {
    if (invoice || !workspaceId) return
    cpApi
      .get<{ invoiceDefaults?: CpInvoiceDefaults | null }>(URLS.company_profile.get)
      .then((res) => {
        const defaults = res.data.invoiceDefaults
        if (!defaults) return
        if (defaults.currency) setCurrency(defaults.currency)
        if (defaults.notes) setNotes((current) => current || defaults.notes!)
        if (defaults.dueDays) {
          const due = new Date(Date.now() + defaults.dueDays * 86_400_000)
          setDueDate((current) => current || due.toISOString().slice(0, 10))
        }
      })
      .catch(() => {
        // No company profile yet: keep the plain defaults.
      })
  }, [invoice, workspaceId])

  const setLine = (index: number, field: keyof LineInput, value: string) =>
    setItems((current) =>
      current.map((line, i) => (i === index ? { ...line, [field]: value } : line)),
    )

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (!clientId) return toast.error('Choose a client')
    if (totals.error) return toast.error(totals.error)

    const body = {
      currency: currency.trim().toUpperCase() || 'NGN',
      ...(dueDate && { dueDate }),
      // Always sent, so the server never keeps a stale tax or discount.
      taxAmount: toDecimalString(totals.tax),
      discountAmount: toDecimalString(totals.discount),
      items: items.map((line) => ({
        description: line.description.trim(),
        quantity: trimDecimal(line.quantity),
        unitPrice: trimDecimal(line.unitPrice),
      })),
    }

    setSaving(true)
    try {
      const res = invoice
        ? await cpApi.patch<CpInvoice>(URLS.invoices.update.replace('{invoiceId}', invoice.id), {
            ...body,
            notes: notes.trim(),
          })
        : await cpApi.post<CpInvoice>(URLS.invoices.create, {
            ...body,
            clientId,
            ...(notes.trim() && { notes: notes.trim() }),
          })
      toast.success(invoice ? 'Draft updated' : 'Draft saved')
      router.push(`/cp/${workspaceSlug}/invoices/${res.data.id}`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not save the invoice')
      setSaving(false)
    }
  }

  const input =
    'w-full px-3 py-2 text-xs rounded-lg bg-[#1A1A1A] border border-[#333333] text-white outline-none focus:border-neutral-500'
  const label = 'block text-xs font-semibold text-neutral-300 space-y-1'
  const card = 'p-5 rounded-2xl bg-[#141414] border border-[#222222] space-y-4'
  const money = (units: bigint) => formatMoney(toDecimalString(units), currency || 'NGN')

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className={card}>
        {invoice ? (
          <p className="text-xs text-neutral-400">
            Billed to <strong className="text-white">{invoice.client.name}</strong>
          </p>
        ) : (
          <label className={label}>
            <span>Client</span>
            <select
              required
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
              className={input}
            >
              <option value="">{clients ? 'Choose a client' : 'Loading clients…'}</option>
              {clients?.map((client) => (
                <option key={client.id} value={client.id}>
                  {client.name}
                  {client.email ? ` (${client.email})` : ''}
                </option>
              ))}
            </select>
            {clients?.length === 0 && (
              <span className="block font-normal text-neutral-500">
                {manager
                  ? 'You have no clients yet. A lead becomes a client when you convert it on the Leads screen.'
                  : 'No clients are assigned to you yet.'}
              </span>
            )}
          </label>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className={label}>
            <span>Due date</span>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className={`${input} [color-scheme:dark]`}
            />
          </label>
          <label className={label}>
            <span>Currency</span>
            <input
              value={currency}
              maxLength={3}
              onChange={(e) => setCurrency(e.target.value.toUpperCase())}
              className={input}
            />
          </label>
        </div>
      </div>

      <div className={card}>
        <h2 className="text-sm font-bold text-white">Items</h2>
        {items.map((line, index) => (
          <div key={index} className="grid grid-cols-12 gap-2 items-start">
            <input
              aria-label={`Description for line ${index + 1}`}
              placeholder="Description"
              value={line.description}
              onChange={(e) => setLine(index, 'description', e.target.value)}
              className={`${input} col-span-12 sm:col-span-5`}
            />
            <input
              aria-label={`Quantity for line ${index + 1}`}
              inputMode="decimal"
              placeholder="Qty"
              value={line.quantity}
              onChange={(e) => setLine(index, 'quantity', e.target.value)}
              className={`${input} col-span-3 sm:col-span-2`}
            />
            <input
              aria-label={`Unit price for line ${index + 1}`}
              inputMode="decimal"
              placeholder="Unit price"
              value={line.unitPrice}
              onChange={(e) => setLine(index, 'unitPrice', e.target.value)}
              className={`${input} col-span-4 sm:col-span-2`}
            />
            <span className="col-span-4 sm:col-span-2 py-2 text-right text-xs text-neutral-300 truncate">
              {totals.lines[index] === null ? '—' : money(totals.lines[index]!)}
            </span>
            <button
              type="button"
              aria-label={`Remove line ${index + 1}`}
              disabled={items.length === 1}
              onClick={() => setItems(items.filter((_, i) => i !== index))}
              className="col-span-1 py-2 flex justify-center text-neutral-500 hover:text-red-400 disabled:opacity-30"
            >
              <Trash2 size={15} />
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={() => setItems([...items, { ...BLANK_LINE }])}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-white hover:underline"
        >
          <Plus size={14} />
          Add item
        </button>
      </div>

      <div className={card}>
        <div className="flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-2 text-xs text-white cursor-pointer">
            <input
              type="checkbox"
              checked={vatOn}
              onChange={(e) => setVatOn(e.target.checked)}
              className="accent-white"
            />
            Add VAT
          </label>
          {vatOn && (
            <label className="flex items-center gap-2 text-xs text-neutral-300">
              <input
                aria-label="VAT percentage"
                inputMode="decimal"
                value={vatRate}
                onChange={(e) => setVatRate(e.target.value)}
                className={`${input} w-20`}
              />
              %
            </label>
          )}
          <label className="flex items-center gap-2 text-xs text-neutral-300">
            Discount
            <input
              inputMode="decimal"
              placeholder="0"
              value={discount}
              onChange={(e) => setDiscount(e.target.value)}
              className={`${input} w-28`}
            />
          </label>
        </div>
        <label className={label}>
          <span>Notes (optional)</span>
          <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className={input} />
        </label>
        <dl className="text-xs text-neutral-300 space-y-1 border-t border-[#222222] pt-3">
          <Row label="Subtotal" value={money(totals.subtotal)} />
          {vatOn && <Row label="VAT" value={money(totals.tax)} />}
          {totals.discount > BigInt(0) && <Row label="Discount" value={`− ${money(totals.discount)}`} />}
          <Row label="Total" value={money(totals.total)} strong />
        </dl>
      </div>

      <div className="flex justify-end gap-3">
        <button
          type="button"
          onClick={() => router.back()}
          disabled={saving}
          className="px-4 py-2 text-xs font-semibold rounded-xl bg-[#1F1F1F] text-neutral-400 hover:text-white"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2 text-xs font-bold rounded-xl bg-white text-black hover:bg-neutral-200 disabled:opacity-50"
        >
          {saving ? 'Saving...' : invoice ? 'Save changes' : 'Save draft'}
        </button>
      </div>
    </form>
  )
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`flex justify-between ${strong ? 'text-sm font-bold text-white pt-1' : ''}`}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  )
}
