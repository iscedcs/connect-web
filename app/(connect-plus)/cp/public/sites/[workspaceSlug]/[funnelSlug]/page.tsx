'use client'

import { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams, useSearchParams } from 'next/navigation'
import { Check, LayoutTemplate, Quote, XCircle } from 'lucide-react'
import { URLS } from '@/lib/const'
import type { CpFunnelBlock, CpPublicSitePayload } from '@/lib/types/cp'

function PublicFunnelRendererInner() {
  const params = useParams()
  const searchParams = useSearchParams()
  const workspaceSlug = (params?.workspaceSlug || '') as string
  const funnelSlug = (params?.funnelSlug || '') as string
  const pageSlug = searchParams.get('pageSlug') || ''

  const [loading, setLoading] = useState(true)
  const [site, setSite] = useState<CpPublicSitePayload | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!workspaceSlug || !funnelSlug) {
      setError('Invalid funnel address.')
      setLoading(false)
      return
    }

    const baseUrl = URLS.funnels.public_by_slug
      .replace('{workspaceSlug}', encodeURIComponent(workspaceSlug))
      .replace('{funnelSlug}', encodeURIComponent(funnelSlug))
    const url = pageSlug
      ? `${baseUrl}?pageSlug=${encodeURIComponent(pageSlug)}`
      : baseUrl

    setLoading(true)
    fetch(url, { method: 'GET', cache: 'no-store' })
      .then(async (res) => {
        const data = (await res.json().catch(() => ({}))) as CpPublicSitePayload & {
          message?: string
        }
        if (!res.ok) {
          throw new Error(data.message || 'Published funnel not found.')
        }
        setSite(data)
      })
      .catch((err: unknown) => {
        setError(
          err instanceof Error ? err.message : 'Unable to load funnel page.',
        )
      })
      .finally(() => setLoading(false))
  }, [workspaceSlug, funnelSlug, pageSlug])

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0D0D0D] text-white flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <LayoutTemplate
            size={32}
            className="mx-auto text-cp-primary animate-pulse"
          />
          <p className="text-xs text-neutral-400">Loading page...</p>
        </div>
      </div>
    )
  }

  if (error || !site) {
    return (
      <div className="min-h-screen bg-[#0D0D0D] text-white flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl bg-[#141414] border border-[#222] p-8 text-center space-y-3">
          <XCircle size={36} className="mx-auto text-red-400" />
          <h1 className="text-lg font-bold">Page Unavailable</h1>
          <p className="text-xs text-neutral-400">
            {error || 'This funnel is not published yet.'}
          </p>
        </div>
      </div>
    )
  }

  const primary = String(site.funnel.themeConfig?.primaryColor || '#10B981')
  const bgColor = String(site.funnel.themeConfig?.backgroundColor || '#0D0D0D')
  const blocks = Array.isArray(site.page?.blocks) ? site.page!.blocks! : []

  function renderBlock(blk: CpFunnelBlock, idx: number) {
    const p = blk.props || {}
    switch (blk.type) {
      case 'HERO':
        return (
          <section
            key={blk.id || idx}
            className="py-14 px-6 rounded-3xl bg-[#141414]/90 border border-[#222] text-center space-y-5"
          >
            {Boolean(p.eyebrow) && (
              <span
                className="inline-block px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-widest"
                style={{
                  backgroundColor: `${primary}22`,
                  color: primary,
                }}
              >
                {String(p.eyebrow)}
              </span>
            )}
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white max-w-3xl mx-auto">
              {String(p.headline || site?.funnel.name)}
            </h1>
            {Boolean(p.subheadline) && (
              <p className="text-sm sm:text-base text-neutral-300 max-w-2xl mx-auto leading-relaxed">
                {String(p.subheadline)}
              </p>
            )}
            {Boolean(p.buttonText) && (
              <div className="pt-2">
                <a
                  href={String(p.buttonUrl || '#')}
                  className="inline-flex items-center px-6 py-3 rounded-xl text-sm font-bold text-white shadow-lg"
                  style={{ backgroundColor: primary }}
                >
                  {String(p.buttonText)}
                </a>
              </div>
            )}
          </section>
        )
      case 'FEATURES': {
        const items = Array.isArray(p.items) ? (p.items as string[]) : []
        return (
          <section
            key={blk.id || idx}
            className="p-8 rounded-3xl bg-[#141414]/90 border border-[#222] space-y-6"
          >
            {Boolean(p.heading) && (
              <h2 className="text-xl sm:text-2xl font-bold text-white text-center">
                {String(p.heading)}
              </h2>
            )}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {items.map((item, i) => (
                <div
                  key={i}
                  className="p-4 rounded-2xl bg-[#1A1A1A] border border-[#2A2A2A] flex items-start gap-2.5"
                >
                  <Check
                    size={16}
                    className="shrink-0 mt-0.5"
                    style={{ color: primary }}
                  />
                  <span className="text-xs sm:text-sm text-neutral-200">
                    {String(item)}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )
      }
      case 'TEXT':
        return (
          <section
            key={blk.id || idx}
            className="p-8 rounded-3xl bg-[#141414]/90 border border-[#222] space-y-3"
          >
            {Boolean(p.heading) && (
              <h2 className="text-xl font-bold text-white">
                {String(p.heading)}
              </h2>
            )}
            <p className="text-sm text-neutral-300 leading-relaxed whitespace-pre-wrap">
              {String(p.body || '')}
            </p>
          </section>
        )
      case 'CTA':
      case 'BOOKING_CTA':
        return (
          <section
            key={blk.id || idx}
            className="p-8 rounded-3xl bg-[#141414]/90 border text-center space-y-4"
            style={{ borderColor: `${primary}55` }}
          >
            <h2 className="text-2xl font-bold text-white">
              {String(p.headline || 'Ready to Begin?')}
            </h2>
            {Boolean(p.subheadline) && (
              <p className="text-sm text-neutral-300 max-w-xl mx-auto">
                {String(p.subheadline)}
              </p>
            )}
            {Boolean(p.buttonText) && (
              <a
                href={String(p.buttonUrl || `/public/${workspaceSlug}/book`)}
                className="inline-flex items-center px-6 py-3 rounded-xl text-sm font-bold text-white"
                style={{ backgroundColor: primary }}
              >
                {String(p.buttonText)}
              </a>
            )}
          </section>
        )
      case 'TESTIMONIAL':
        return (
          <section
            key={blk.id || idx}
            className="p-8 rounded-3xl bg-[#141414]/90 border border-[#222] space-y-4 text-center"
          >
            <Quote size={24} className="mx-auto opacity-60" style={{ color: primary }} />
            <blockquote className="text-base sm:text-lg italic text-neutral-200 max-w-2xl mx-auto">
              &ldquo;{String(p.quote || '')}&rdquo;
            </blockquote>
            <div className="text-xs text-neutral-400">
              <span className="font-bold text-white">
                {String(p.author || 'Client')}
              </span>
              {p.role ? ` — ${String(p.role)}` : ''}
            </div>
          </section>
        )
      case 'IMAGE':
        return (
          <section
            key={blk.id || idx}
            className="rounded-3xl overflow-hidden bg-[#141414] border border-[#222]"
          >
            {Boolean(p.imageUrl) && (
              <img
                src={String(p.imageUrl)}
                alt={String(p.caption || site?.funnel.name)}
                className="w-full max-h-96 object-cover"
              />
            )}
            {Boolean(p.caption) && (
              <p className="p-3 text-xs text-center text-neutral-400">
                {String(p.caption)}
              </p>
            )}
          </section>
        )
      default:
        return (
          <section
            key={blk.id || idx}
            className="p-6 rounded-2xl bg-[#141414] border border-[#222] text-xs text-neutral-300"
          >
            <pre className="whitespace-pre-wrap font-mono">
              {JSON.stringify(blk.props, null, 2)}
            </pre>
          </section>
        )
    }
  }

  return (
    <div className="min-h-screen text-white" style={{ backgroundColor: bgColor }}>
      {/* Header Navigation */}
      <header className="border-b border-[#222] bg-[#141414]/80 backdrop-blur sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: primary }}
            />
            <span className="text-sm font-bold text-white">
              {site.branding?.brandName || site.workspace.name}
            </span>
          </div>

          {site.pages.length > 1 && (
            <nav className="flex items-center gap-2 overflow-x-auto">
              {site.pages.map((p) => {
                const active = site.page?.id === p.id
                return (
                  <Link
                    key={p.id}
                    href={`/cp/public/sites/${workspaceSlug}/${funnelSlug}?pageSlug=${encodeURIComponent(
                      p.slug,
                    )}`}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
                      active
                        ? 'text-white'
                        : 'text-neutral-400 hover:text-white'
                    }`}
                    style={
                      active ? { backgroundColor: `${primary}33`, color: primary } : undefined
                    }
                  >
                    {p.title}
                  </Link>
                )
              })}
            </nav>
          )}
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-8">
        {blocks.length === 0 ? (
          <div className="p-12 rounded-3xl bg-[#141414] border border-[#222] text-center space-y-2">
            <h1 className="text-2xl font-bold">
              {site.page?.title || site.funnel.name}
            </h1>
            <p className="text-xs text-neutral-400">
              {site.funnel.seoDescription || 'Published funnel page'}
            </p>
          </div>
        ) : (
          blocks.map((blk, i) => renderBlock(blk, i))
        )}
      </main>
    </div>
  )
}

export default function PublicFunnelSitePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0D0D0D] text-white flex items-center justify-center">
          <p className="text-xs text-neutral-400">Loading funnel...</p>
        </div>
      }
    >
      <PublicFunnelRendererInner />
    </Suspense>
  )
}
