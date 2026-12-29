'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { CheckCircle2, FileSignature, PenTool, Type, XCircle } from 'lucide-react'
import { toast } from 'sonner'
import { URLS } from '@/lib/const'
import { getCsrfToken } from '@/lib/csrf-client'
import { CpStatusBadge } from '@/components/cp/shared/CpStatusBadge'
import { Dialog } from '@/components/cp/shared/Dialog'
import type { CpPublicProposal } from '@/lib/types/cp'

export function PublicProposalSigner({ shareToken }: { shareToken: string }) {
  const [proposal, setProposal] = useState<CpPublicProposal | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [signerName, setSignerName] = useState('')
  const [signerEmail, setSignerEmail] = useState('')
  const [signatureType, setSignatureType] = useState<'TYPED' | 'DRAWN'>('TYPED')
  const [typedSignature, setTypedSignature] = useState('')
  const [hasDrawn, setHasDrawn] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const [showDecline, setShowDecline] = useState(false)
  const [declineReason, setDeclineReason] = useState('')

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const drawingRef = useRef(false)

  const loadProposal = useCallback(async () => {
    if (!shareToken) return
    setLoading(true)
    setError('')
    try {
      const url = URLS.proposals.public_get.replace('{shareToken}', shareToken)
      const res = await fetch(url, { cache: 'no-store' })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(json?.message || 'Proposal not found')
      }
      setProposal(json)
      setSignerName((prev) => prev || json.recipientName || '')
    } catch (err: any) {
      setError(err.message || 'Unable to load proposal')
    } finally {
      setLoading(false)
    }
  }, [shareToken])

  useEffect(() => {
    loadProposal()
  }, [loadProposal])

  function getPoint(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current
    if (!canvas) return { x: 0, y: 0 }
    const rect = canvas.getBoundingClientRect()
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    }
  }

  function handlePointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    drawingRef.current = true
    const pt = getPoint(e)
    ctx.strokeStyle = '#FFFFFF'
    ctx.lineWidth = 2.5
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.beginPath()
    ctx.moveTo(pt.x, pt.y)
    setHasDrawn(true)
  }

  function handlePointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawingRef.current) return
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const pt = getPoint(e)
    ctx.lineTo(pt.x, pt.y)
    ctx.stroke()
  }

  function handlePointerUp() {
    drawingRef.current = false
  }

  function clearCanvas() {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    setHasDrawn(false)
  }

  async function handleSign(e: React.FormEvent) {
    e.preventDefault()
    if (!proposal || !signerName.trim() || !signerEmail.trim()) return

    let signatureData = ''
    if (signatureType === 'TYPED') {
      signatureData = typedSignature.trim() || signerName.trim()
    } else {
      if (!hasDrawn || !canvasRef.current) {
        toast.error('Please draw your signature first')
        return
      }
      signatureData = canvasRef.current.toDataURL('image/png')
    }

    setSubmitting(true)
    try {
      const url = URLS.proposals.public_sign.replace('{shareToken}', shareToken)
      const csrfToken = getCsrfToken()
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(csrfToken ? { 'X-CSRF-Token': csrfToken } : {}),
        },
        body: JSON.stringify({
          signerName: signerName.trim(),
          signerEmail: signerEmail.trim(),
          signatureType,
          signatureData,
        }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(json?.message || 'Failed to sign proposal')
      }
      toast.success('Proposal signed and accepted!')
      loadProposal()
    } catch (err: any) {
      toast.error(err.message || 'Could not sign proposal')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDecline(e: React.FormEvent) {
    e.preventDefault()
    setSubmitting(true)
    try {
      const url = URLS.proposals.public_decline.replace(
        '{shareToken}',
        shareToken,
      )
      const csrfToken = getCsrfToken()
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(csrfToken ? { 'X-CSRF-Token': csrfToken } : {}),
        },
        body: JSON.stringify({
          reason: declineReason.trim() || undefined,
        }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(json?.message || 'Failed to decline proposal')
      }
      toast.success('Proposal declined')
      setShowDecline(false)
      loadProposal()
    } catch (err: any) {
      toast.error(err.message || 'Could not decline proposal')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0D0D0D] text-white flex items-center justify-center p-4 text-xs text-[#888]">
        Loading proposal...
      </div>
    )
  }

  if (error || !proposal) {
    return (
      <div className="min-h-screen bg-[#0D0D0D] text-white flex items-center justify-center p-4">
        <div className="max-w-md w-full p-8 rounded-2xl bg-[#141414] border border-[#222] text-center space-y-2">
          <h1 className="text-lg font-bold text-white">Proposal Unavailable</h1>
          <p className="text-xs text-[#888]">{error || 'Proposal not found.'}</p>
        </div>
      </div>
    )
  }

  const canSign = proposal.status === 'SENT' || proposal.status === 'VIEWED'

  return (
    <div className="min-h-screen bg-[#0D0D0D] text-white py-8 px-4">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Workspace Header */}
        <div className="p-6 rounded-2xl bg-[#141414] border border-[#222] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {proposal.workspace.logo ? (
              <img
                src={proposal.workspace.logo}
                alt={proposal.workspace.name}
                className="w-11 h-11 rounded-xl object-cover border border-[#333]"
              />
            ) : (
              <div className="w-11 h-11 rounded-xl bg-cp-primary/15 text-cp-primary flex items-center justify-center font-bold">
                <FileSignature size={20} />
              </div>
            )}
            <div>
              <p className="text-sm font-bold text-white">
                {proposal.workspace.name}
              </p>
              {proposal.workspace.contactEmail && (
                <p className="text-[11px] text-[#888]">
                  {proposal.workspace.contactEmail}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-mono text-[#888]">
              {proposal.proposalNumber}
            </span>
            <CpStatusBadge status={proposal.status} />
          </div>
        </div>

        {/* Status banners */}
        {proposal.status === 'SIGNED' && (
          <div className="p-4 rounded-2xl bg-cp-primary/10 border border-cp-primary/30 flex items-center gap-3 text-xs text-cp-primary">
            <CheckCircle2 size={20} className="shrink-0" />
            <div>
              <p className="font-bold">Proposal Signed &amp; Accepted</p>
              <p className="text-[#AAA] mt-0.5">
                Signed by {proposal.signerName}
                {proposal.signedAt &&
                  ` on ${new Date(proposal.signedAt).toLocaleString()}`}
              </p>
            </div>
          </div>
        )}

        {['DECLINED', 'EXPIRED', 'CANCELLED'].includes(proposal.status) && (
          <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/30 flex items-center gap-3 text-xs text-red-300">
            <XCircle size={20} className="shrink-0" />
            <span>
              This proposal is <strong>{proposal.status}</strong> and can no
              longer be signed.
            </span>
          </div>
        )}

        {/* Proposal Content */}
        <div className="p-6 sm:p-8 rounded-2xl bg-[#141414] border border-[#222] space-y-6">
          <div className="border-b border-[#222] pb-5">
            <h1 className="text-2xl font-extrabold text-white">
              {proposal.title}
            </h1>
            <p className="text-xs text-[#888] mt-1">
              Prepared for <strong className="text-white">{proposal.recipientName}</strong>
              {proposal.validUntil &&
                ` · Valid until ${new Date(proposal.validUntil).toLocaleDateString()}`}
            </p>
          </div>

          {Array.isArray(proposal.sections) &&
            proposal.sections.map((sec, idx) => (
              <div key={idx} className="space-y-1.5">
                <h2 className="text-sm font-bold text-white">{sec.heading}</h2>
                <p className="text-xs leading-relaxed text-[#BBB] whitespace-pre-wrap">
                  {sec.body}
                </p>
              </div>
            ))}

          {/* Pricing Table */}
          <div className="rounded-xl border border-[#222] overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#1A1A1A] text-[10px] uppercase text-[#888]">
                <tr>
                  <th className="px-4 py-3">Description</th>
                  <th className="px-4 py-3 text-right">Qty</th>
                  <th className="px-4 py-3 text-right">Unit Price</th>
                  <th className="px-4 py-3 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#222] text-[#CCC]">
                {proposal.items.map((it, idx) => (
                  <tr key={it.id || idx}>
                    <td className="px-4 py-3 text-white">{it.description}</td>
                    <td className="px-4 py-3 text-right">{it.quantity}</td>
                    <td className="px-4 py-3 text-right">
                      {Number(it.unitPrice).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-white">
                      {Number(
                        it.total ?? Number(it.quantity) * Number(it.unitPrice),
                      ).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="p-4 bg-[#1A1A1A] text-right text-xs space-y-1">
              <div className="text-[#888]">
                Subtotal: {proposal.currency}{' '}
                {Number(proposal.subtotal).toLocaleString()}
              </div>
              {Number(proposal.taxAmount) > 0 && (
                <div className="text-[#888]">
                  Tax: {proposal.currency}{' '}
                  {Number(proposal.taxAmount).toLocaleString()}
                </div>
              )}
              {Number(proposal.discountAmount) > 0 && (
                <div className="text-[#888]">
                  Discount: -{proposal.currency}{' '}
                  {Number(proposal.discountAmount).toLocaleString()}
                </div>
              )}
              <div className="text-base font-extrabold text-cp-primary pt-1">
                Total: {proposal.currency}{' '}
                {Number(proposal.totalAmount).toLocaleString()}
              </div>
            </div>
          </div>

          {proposal.notes && (
            <div className="p-4 rounded-xl bg-[#1A1A1A] text-xs text-[#AAA] whitespace-pre-wrap">
              <p className="font-bold text-white mb-1">Terms &amp; Notes</p>
              {proposal.notes}
            </div>
          )}
        </div>

        {/* Sign Form */}
        {canSign && (
          <form
            onSubmit={handleSign}
            className="p-6 sm:p-8 rounded-2xl bg-[#141414] border border-[#222] space-y-5"
          >
            <div>
              <h2 className="text-lg font-bold text-white">
                Electronic Signature
              </h2>
              <p className="text-xs text-[#888] mt-0.5">
                Sign below to accept this proposal and generate your invoice.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#AAA] mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={signerName}
                  onChange={(e) => setSignerName(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-[#1A1A1A] border border-[#333] text-white outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#AAA] mb-1">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={signerEmail}
                  onChange={(e) => setSignerEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="w-full px-3 py-2 text-xs rounded-xl bg-[#1A1A1A] border border-[#333] text-white outline-none"
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSignatureType('TYPED')}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border ${
                  signatureType === 'TYPED'
                    ? 'bg-cp-primary/15 border-cp-primary text-cp-primary'
                    : 'bg-[#1A1A1A] border-[#333] text-[#AAA]'
                }`}
              >
                <Type size={14} />
                <span>Type Signature</span>
              </button>
              <button
                type="button"
                onClick={() => setSignatureType('DRAWN')}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border ${
                  signatureType === 'DRAWN'
                    ? 'bg-cp-primary/15 border-cp-primary text-cp-primary'
                    : 'bg-[#1A1A1A] border-[#333] text-[#AAA]'
                }`}
              >
                <PenTool size={14} />
                <span>Draw Signature</span>
              </button>
            </div>

            {signatureType === 'TYPED' ? (
              <div className="space-y-2">
                <input
                  type="text"
                  value={typedSignature}
                  onChange={(e) => setTypedSignature(e.target.value)}
                  placeholder={signerName || 'Type your full name as signature'}
                  className="w-full px-3 py-2.5 text-sm rounded-xl bg-[#1A1A1A] border border-[#333] text-white outline-none"
                />
                <div className="p-4 rounded-xl bg-[#0D0D0D] border border-dashed border-[#333] text-center">
                  <span className="text-2xl italic font-serif text-white">
                    {typedSignature || signerName || 'Your Signature'}
                  </span>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <canvas
                  ref={canvasRef}
                  width={600}
                  height={160}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerLeave={handlePointerUp}
                  className="w-full h-40 rounded-xl bg-[#0D0D0D] border border-[#333] touch-none cursor-crosshair"
                />
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={clearCanvas}
                    className="text-xs text-[#888] hover:text-white underline"
                  >
                    Clear signature pad
                  </button>
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowDecline(true)}
                className="w-full sm:w-auto px-4 py-2.5 text-xs font-semibold rounded-xl bg-red-500/10 text-red-400 hover:bg-red-500/20"
              >
                Decline Proposal
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="w-full sm:w-auto px-6 py-2.5 text-xs font-bold rounded-xl bg-cp-primary text-cp-on-primary hover:bg-cp-primary/90 disabled:opacity-50"
              >
                {submitting ? 'Signing...' : 'Accept & Sign Proposal'}
              </button>
            </div>
          </form>
        )}
      </div>

      <Dialog
        open={showDecline}
        onOpenChange={setShowDecline}
        title="Decline Proposal"
      >
        <form onSubmit={handleDecline} className="space-y-4">
          <p className="text-xs text-[#AAA]">
            Optionally let {proposal.workspace.name} know why you are declining:
          </p>
          <textarea
            rows={3}
            value={declineReason}
            onChange={(e) => setDeclineReason(e.target.value)}
            placeholder="e.g. Budget deferred to next quarter"
            className="w-full p-3 text-xs rounded-lg bg-[#1A1A1A] border border-[#333] text-white outline-none"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowDecline(false)}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#1A1A1A] text-[#AAA]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-red-500 text-white"
            >
              {submitting ? 'Declining...' : 'Confirm Decline'}
            </button>
          </div>
        </form>
      </Dialog>
    </div>
  )
}
