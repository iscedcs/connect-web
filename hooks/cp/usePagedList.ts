'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { cpApi } from '@/lib/cp-api'
import { useCpWorkspaceStore } from '@/stores/cp-workspace.store'
import type { CpPaginated } from '@/lib/types/cp'

type Params = Record<string, string | number | boolean | undefined>

/**
 * A `{ data, meta }` list with "load more". Pass `url = null` to hold off (e.g.
 * until the role is known). Changing the url or params starts again at page 1,
 * and a slower, older response never overwrites a newer one.
 */
export function usePagedList<T, R extends CpPaginated<T> = CpPaginated<T>>(
  url: string | null,
  params: Params = {},
) {
  const workspaceId = useCpWorkspaceStore((s) => s.workspaceId)
  const [items, setItems] = useState<T[]>([])
  const [response, setResponse] = useState<R | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const requestId = useRef(0)
  const key = JSON.stringify(params)

  const fetchPage = useCallback(
    async (page: number) => {
      if (!url || !workspaceId) return
      const id = ++requestId.current
      if (page === 1) setLoading(true)
      else setLoadingMore(true)
      setError(null)
      try {
        const res = await cpApi.get<R>(url, { params: { ...JSON.parse(key), page } })
        if (id !== requestId.current) return
        setResponse(res.data)
        setItems((prev) => (page === 1 ? res.data.data : [...prev, ...res.data.data]))
      } catch (err) {
        if (id !== requestId.current) return
        setError(err instanceof Error ? err.message : 'Something went wrong')
      } finally {
        if (id === requestId.current) {
          setLoading(false)
          setLoadingMore(false)
        }
      }
    },
    [url, workspaceId, key],
  )

  useEffect(() => {
    fetchPage(1)
  }, [fetchPage])

  return {
    items,
    setItems,
    response,
    total: response?.meta.total ?? 0,
    hasNext: response?.meta.hasNext ?? false,
    loading,
    loadingMore,
    error,
    reload: () => fetchPage(1),
    loadMore: () => response && fetchPage(response.meta.page + 1),
  }
}
