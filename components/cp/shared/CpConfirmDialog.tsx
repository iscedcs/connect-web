'use client'

import { Dialog } from '@/components/cp/shared/Dialog'

interface CpConfirmDialogProps {
  open: boolean
  title: string
  confirmLabel: string
  danger?: boolean
  busy?: boolean
  onConfirm: () => void
  onClose: () => void
  children: React.ReactNode
}

export function CpConfirmDialog({
  open,
  title,
  confirmLabel,
  danger,
  busy,
  onConfirm,
  onClose,
  children,
}: CpConfirmDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && !busy && onClose()} title={title}>
      <div className="space-y-4">
        <div className="text-xs text-neutral-300 leading-relaxed space-y-3">{children}</div>
        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="px-4 py-2 text-xs font-semibold rounded-xl bg-[#1F1F1F] text-neutral-400 hover:text-white"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className={`px-5 py-2 text-xs font-bold rounded-xl disabled:opacity-50 ${
              danger ? 'bg-red-500 text-white hover:bg-red-600' : 'bg-white text-black hover:bg-neutral-200'
            }`}
          >
            {busy ? 'Working...' : confirmLabel}
          </button>
        </div>
      </div>
    </Dialog>
  )
}
