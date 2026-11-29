'use client'

import React from 'react'
import { useDroppable } from '@dnd-kit/core'
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'

interface SlotProps {
  slotIndex: number
  variant: 'earlier' | 'between' | 'later'
  label: string
  disabled?: boolean
  isHighlighted?: boolean
  isCompacted?: boolean
  onSelect: (slotIndex: number) => void
  slotRef?: (el: HTMLButtonElement | null) => void
}

export const Slot: React.FC<SlotProps> = ({
  slotIndex,
  variant,
  label,
  disabled = false,
  isHighlighted = false,
  isCompacted = false,
  onSelect,
  slotRef,
}) => {
  const { setNodeRef, isOver } = useDroppable({
    id: `slot-${slotIndex}`,
    disabled,
    data: { slotIndex },
  })

  const activeHighlight = !disabled && (isOver || isHighlighted)

  const assignRefs = (el: HTMLButtonElement | null) => {
    setNodeRef(el)
    slotRef?.(el)
  }

  if (variant === 'between') {
    return (
      <button
        ref={assignRefs}
        type="button"
        data-slot-index={slotIndex}
        disabled={disabled}
        onClick={() => onSelect(slotIndex)}
        aria-label={label}
        title={label}
        className={`relative z-10 inline-flex shrink-0 items-center justify-center rounded-full border transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-accent-gold)] ${
          isCompacted
            ? 'min-h-[36px] min-w-[36px] w-9 h-9'
            : 'min-h-[44px] min-w-[44px]'
        } ${
          disabled
            ? 'cursor-default border-[var(--sq-border-subtle)] bg-[var(--sq-bg-canvas)] text-[var(--sq-ink-muted)] opacity-55'
            : activeHighlight
              ? 'w-12 sm:w-14 scale-110 cursor-pointer border-[var(--sq-accent-gold)] bg-[var(--sq-accent-gold)] text-[var(--sq-accent-gold-ink)] shadow-[0_0_20px_var(--sq-track-glow)]'
              : 'cursor-pointer border-[var(--sq-border-strong)] bg-[var(--sq-bg-surface)] text-[var(--sq-ink-secondary)] shadow-xs hover:w-11 hover:scale-105 hover:border-[var(--sq-accent-gold)] hover:bg-[var(--sq-accent-gold)] hover:text-[var(--sq-accent-gold-ink)]'
        }`}
      >
        <Plus className={isCompacted ? 'h-3.5 w-3.5' : 'h-4 w-4'} aria-hidden="true" />
      </button>
    )
  }

  return (
    <button
      ref={assignRefs}
      type="button"
      data-slot-index={slotIndex}
      disabled={disabled}
      onClick={() => onSelect(slotIndex)}
      aria-label={label}
      className={`relative z-10 inline-flex shrink-0 items-center gap-1 rounded-full border font-semibold transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-accent-gold)] ${
        isCompacted
          ? 'min-h-[38px] px-2.5 py-1 text-[11px]'
          : 'min-h-[44px] min-w-[44px] px-3.5 py-2 text-xs'
      } ${
        disabled
          ? 'cursor-default border-[var(--sq-border-subtle)] bg-[var(--sq-bg-canvas)] text-[var(--sq-ink-muted)] opacity-55'
          : activeHighlight
            ? 'scale-105 px-4 cursor-pointer border-[var(--sq-accent-gold)] bg-[var(--sq-accent-gold)] text-[var(--sq-accent-gold-ink)] shadow-[0_0_20px_var(--sq-track-glow)]'
            : 'cursor-pointer border-[var(--sq-border-strong)] bg-[var(--sq-bg-surface)] text-[var(--sq-ink-primary)] shadow-xs hover:scale-105 hover:border-[var(--sq-accent-gold)] hover:bg-[var(--sq-accent-gold)]/20'
      }`}
    >
      {variant === 'earlier' && (
        <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
      )}
      <span>{variant === 'earlier' ? 'Earlier' : 'Later'}</span>
      {variant === 'later' && (
        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
      )}
    </button>
  )
}
