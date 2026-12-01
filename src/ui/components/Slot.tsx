'use client'

import React from 'react'
import { useDroppable } from '@dnd-kit/core'
import { Plus } from 'lucide-react'

export interface SlotProps {
  slotIndex: number
  variant: 'earlier' | 'between' | 'later'
  label: string
  disabled?: boolean
  isHighlighted?: boolean
  isCompacted?: boolean
  /** Local player's private pick. Opponents never receive this flag. */
  isMyPending?: boolean
  /** Revealed lock, shown only after the round enters `reveal`. */
  isLocked?: boolean
  /** Gold ✓ drawn only on the local player's pending slot. */
  showPrivateCheck?: boolean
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
  isMyPending = false,
  isLocked = false,
  showPrivateCheck = false,
  onSelect,
  slotRef,
}) => {
  const { setNodeRef, isOver } = useDroppable({
    id: `slot-${slotIndex}`,
    disabled,
    data: { slotIndex },
  })

  const activeHighlight = !disabled && (isOver || isHighlighted)
  const pendingRing = isMyPending
    ? 'ring-2 ring-[var(--sq-accent-gold)] ring-offset-2 ring-offset-[var(--sq-bg-canvas)]'
    : isLocked
      ? 'ring-2 ring-[var(--sq-accent-emerald)] ring-offset-2 ring-offset-[var(--sq-bg-canvas)]'
      : ''
  const privateBadge =
    showPrivateCheck && isMyPending ? (
      <span
        className="absolute -right-1 -top-1 z-20 flex h-4 w-4 items-center justify-center rounded-full bg-[var(--sq-accent-gold)] text-[10px] font-bold leading-none text-[var(--sq-accent-gold-ink)]"
        aria-hidden="true"
      >
        ✓
      </span>
    ) : isLocked && !isMyPending ? (
      <span
        className="absolute -right-1 -top-1 z-20 h-2.5 w-2.5 rounded-full bg-[var(--sq-accent-emerald)]"
        aria-hidden="true"
      />
    ) : null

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
        className={`relative z-10 inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full border transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-accent-gold)] select-none sq-no-callout ${
          isCompacted ? 'h-11 w-11' : ''
        } ${
          disabled && !isMyPending && !isLocked
            ? 'cursor-default border-[var(--sq-border-subtle)] bg-[var(--sq-bg-canvas)] text-[var(--sq-ink-muted)] opacity-55'
            : disabled
              ? 'cursor-default border-[var(--sq-border-strong)] bg-[var(--sq-bg-surface)] text-[var(--sq-ink-secondary)]'
            : activeHighlight
              ? 'w-12 sm:w-14 scale-110 cursor-pointer border-[var(--sq-accent-gold)] bg-[var(--sq-accent-gold)] text-[var(--sq-accent-gold-ink)] shadow-[0_0_20px_var(--sq-track-glow)]'
              : 'cursor-pointer border-[var(--sq-border-strong)] bg-[var(--sq-bg-surface)] text-[var(--sq-ink-secondary)] shadow-xs hover:w-12 hover:scale-105 hover:border-[var(--sq-accent-gold)] hover:bg-[var(--sq-accent-gold)] hover:text-[var(--sq-accent-gold-ink)]'
        } ${pendingRing}`}
      >
        {privateBadge}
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
      className={`relative z-10 inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center gap-1 rounded-full border font-semibold transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-accent-gold)] select-none sq-no-callout ${
        isCompacted
          ? 'px-2.5 py-1.5 text-[11px]'
          : 'px-3.5 py-2 text-xs'
      } ${
        disabled && !isMyPending && !isLocked
          ? 'cursor-default border-[var(--sq-border-subtle)] bg-[var(--sq-bg-canvas)] text-[var(--sq-ink-muted)] opacity-55'
          : disabled
            ? 'cursor-default border-[var(--sq-border-strong)] bg-[var(--sq-bg-surface)] text-[var(--sq-ink-primary)]'
          : activeHighlight
            ? 'scale-105 px-4 cursor-pointer border-[var(--sq-accent-gold)] bg-[var(--sq-accent-gold)] text-[var(--sq-accent-gold-ink)] shadow-[0_0_20px_var(--sq-track-glow)]'
            : 'cursor-pointer border-[var(--sq-border-strong)] bg-[var(--sq-bg-surface)] text-[var(--sq-ink-primary)] shadow-xs hover:scale-105 hover:border-[var(--sq-accent-gold)] hover:bg-[var(--sq-accent-gold)]/20'
      } ${pendingRing}`}
    >
      {privateBadge}
      <span>{variant === 'earlier' ? '< Earlier' : 'Later >'}</span>
    </button>
  )
}
