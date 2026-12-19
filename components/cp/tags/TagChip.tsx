'use client'

import { X } from 'lucide-react'
import type { CpTag } from '@/lib/types/cp'

interface TagChipProps {
  tag: Pick<CpTag, 'id' | 'name' | 'color'>
  onRemove?: () => void
  onClick?: () => void
  selected?: boolean
  size?: 'xs' | 'sm'
}

export function TagChip({
  tag,
  onRemove,
  onClick,
  selected,
  size = 'xs',
}: TagChipProps) {
  const color = /^#[0-9A-Fa-f]{6}$/.test(tag.color || '') ? tag.color : '#6366F1'
  const sizeCls =
    size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-2 py-0.5 text-[10px]'

  const style: React.CSSProperties = selected
    ? {
        backgroundColor: color,
        borderColor: color,
        color: '#FFFFFF',
      }
    : {
        backgroundColor: `${color}1F`,
        borderColor: `${color}55`,
        color,
      }

  const baseCls = `inline-flex items-center gap-1 rounded-full border font-semibold transition-colors ${sizeCls}`

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        style={style}
        className={`${baseCls} hover:opacity-90 cursor-pointer`}
      >
        <span
          className="w-1.5 h-1.5 rounded-full shrink-0"
          style={{ backgroundColor: selected ? '#FFFFFF' : color }}
        />
        <span>{tag.name}</span>
      </button>
    )
  }

  return (
    <span style={style} className={baseCls}>
      <span
        className="w-1.5 h-1.5 rounded-full shrink-0"
        style={{ backgroundColor: color }}
      />
      <span>{tag.name}</span>
      {onRemove && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            onRemove()
          }}
          className="ml-0.5 rounded-full hover:bg-black/20 p-0.5 transition-colors"
          aria-label={`Remove tag ${tag.name}`}
        >
          <X size={10} />
        </button>
      )}
    </span>
  )
}
