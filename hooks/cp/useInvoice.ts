'use client'

import { useCallback, useEffect, useState } from 'react'
import { cpApi } from '@/lib/cp-api'
import { URLS } from '@/lib/const'
import { useCpWorkspaceStore } from '@/stores/cp-workspace.store'
import type { CpInvoice } from '@/lib/types/cp'

/** One invoice from the API; `invoice` stays null if it can't be read. */
export function useInvoice(invoiceId: string) {
  const workspaceId = useCpWorkspaceStore((s) => s.workspaceId)
  const [invoice, setInvoice] = useState<CpInvoice | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const reload = useCallback(async () => {
    if (!workspaceId || !invoiceId) return
    setError(null)
    try {
      const res = await cpApi.get<CpInvoice>(URLS.invoices.one.replace('{invoiceId}', invoiceId))
      setInvoice(res.data)
    } catch (err) {
      setInvoice(null)
      setError(err instanceof Error ? err.message : 'Could not load the invoice')
    } finally {
      setLoading(false)
    }
  }, [workspaceId, invoiceId])

  useEffect(() => {
    reload()
  }, [reload])

  return { invoice, loading, error, reload }
}
