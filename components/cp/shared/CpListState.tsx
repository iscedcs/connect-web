'use client'

interface CpListStateProps {
  loading: boolean
  error: string | null
  isEmpty: boolean
  onRetry: () => void
  /** Shown when the request worked and there is nothing. */
  empty: React.ReactNode
  hasNext?: boolean
  loadingMore?: boolean
  onLoadMore?: () => void
  children: React.ReactNode
}

/** Skeleton, error with retry, empty, or the list with "Load more". */
export function CpListState({
  loading,
  error,
  isEmpty,
  onRetry,
  empty,
  hasNext,
  loadingMore,
  onLoadMore,
  children,
}: CpListStateProps) {
  if (loading) {
    return (
      <div className="space-y-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-20 rounded-xl bg-[#141414] border border-[#222222] animate-pulse" />
        ))}
      </div>
    )
  }
  // A failed first load shows no rows at all; a failed "load more" keeps what we have.
  const errorBox = error && (
    <div className="p-5 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-400 space-y-3">
      <p>{error}</p>
      <button
        onClick={onRetry}
        className="px-4 py-1.5 rounded-lg bg-white text-black text-xs font-bold hover:bg-neutral-200"
      >
        Retry
      </button>
    </div>
  )
  if (isEmpty) return <>{errorBox || empty}</>

  return (
    <div className="space-y-3">
      {errorBox}
      {children}
      {hasNext && onLoadMore && (
        <button
          onClick={onLoadMore}
          disabled={loadingMore}
          className="w-full py-2.5 rounded-xl border border-neutral-700 text-white text-xs font-semibold hover:bg-neutral-800 disabled:opacity-50"
        >
          {loadingMore ? 'Loading...' : 'Load more'}
        </button>
      )}
    </div>
  )
}
