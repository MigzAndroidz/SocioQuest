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
  /** Short name shown on a revealed pick. */
  markerLabel?: string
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
  isMyPending = false,
  isLocked = false,
  markerLabel,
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
        className={`relative z-10 inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full border transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-accent-gold)] select-none sq-no-callout ${
          disabled && !isMyPending && !isLocked
            ? 'cursor-default border-[var(--sq-border-subtle)] bg-[var(--sq-bg-canvas)] text-[var(--sq-ink-muted)] opacity-55'
            : disabled
              ? 'cursor-default border-[var(--sq-border-strong)] bg-[var(--sq-bg-surface)] text-[var(--sq-ink-secondary)]'
            : activeHighlight
              ? 'cursor-pointer border-[var(--sq-accent-gold)] bg-[var(--sq-accent-gold)] text-[var(--sq-accent-gold-ink)] shadow-[0_0_0_4px_var(--sq-track-glow)]'
              : 'cursor-pointer border-[var(--sq-border-strong)] bg-[var(--sq-bg-surface)] text-[var(--sq-ink-secondary)] shadow-xs hover:border-[var(--sq-accent-gold)] hover:bg-[var(--sq-accent-gold)] hover:text-[var(--sq-accent-gold-ink)]'
        } ${pendingRing}`}
      >
        {privateBadge}
        <Plus className="h-5 w-5" aria-hidden="true" />
        {markerLabel && (
          <span className="absolute -bottom-4 left-1/2 max-w-[4.5rem] -translate-x-1/2 truncate text-[9px] font-bold uppercase tracking-wide text-[var(--sq-ink-secondary)]">
            {markerLabel}
          </span>
        )}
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
      className={`relative z-10 inline-flex h-12 min-w-12 shrink-0 items-center justify-center gap-1 rounded-full border px-3.5 text-xs font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-accent-gold)] select-none sq-no-callout ${
        disabled && !isMyPending && !isLocked
          ? 'cursor-default border-[var(--sq-border-subtle)] bg-[var(--sq-bg-canvas)] text-[var(--sq-ink-muted)] opacity-55'
          : disabled
            ? 'cursor-default border-[var(--sq-border-strong)] bg-[var(--sq-bg-surface)] text-[var(--sq-ink-primary)]'
          : activeHighlight
            ? 'cursor-pointer border-[var(--sq-accent-gold)] bg-[var(--sq-accent-gold)] text-[var(--sq-accent-gold-ink)] shadow-[0_0_0_4px_var(--sq-track-glow)]'
            : 'cursor-pointer border-[var(--sq-border-strong)] bg-[var(--sq-bg-surface)] text-[var(--sq-ink-primary)] shadow-xs hover:border-[var(--sq-accent-gold)] hover:bg-[var(--sq-accent-gold)]/20'
      } ${pendingRing}`}
    >
      {privateBadge}
      <span>{variant === 'earlier' ? '< Earlier' : 'Later >'}</span>
      {markerLabel && (
        <span className="absolute -bottom-4 left-1/2 max-w-[5rem] -translate-x-1/2 truncate text-[9px] font-bold uppercase tracking-wide text-[var(--sq-ink-secondary)]">
          {markerLabel}
        </span>
      )}
    </button>
  )
}
