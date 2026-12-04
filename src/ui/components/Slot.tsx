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
  /** Revealed picks. Each name carries that player's correct or wrong result. */
  markers?: { label: string; correct: boolean }[]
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
  markers,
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
  const revealedTone =
    markers && markers.length > 0
      ? markers.every((marker) => marker.correct)
        ? 'correct'
        : 'wrong'
      : null
  const pendingRing = isMyPending
    ? 'ring-2 ring-[var(--sq-accent-gold)] ring-offset-2 ring-offset-[var(--sq-bg-canvas)]'
    : revealedTone === 'correct'
      ? 'ring-2 ring-[var(--sq-result-correct-wash)] ring-offset-2 ring-offset-[var(--sq-bg-canvas)]'
      : revealedTone === 'wrong'
        ? 'ring-2 ring-[var(--sq-result-wrong-wash)] ring-offset-2 ring-offset-[var(--sq-bg-canvas)]'
        : ''
  const privateBadge =
    showPrivateCheck && isMyPending ? (
      <span
        className="absolute -right-1 -top-1 z-20 flex h-4 w-4 items-center justify-center rounded-full bg-[var(--sq-accent-gold)] text-[10px] font-bold leading-none text-[var(--sq-accent-gold-ink)]"
        aria-hidden="true"
      >
        ✓
      </span>
    ) : revealedTone ? (
      <span
        className={`absolute -right-1 -top-1 z-20 flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-bold leading-none text-[var(--sq-result-on-fill)] ${
          revealedTone === 'correct'
            ? 'bg-[var(--sq-result-correct-fill)]'
            : 'bg-[var(--sq-result-wrong-fill)]'
        }`}
        aria-hidden="true"
      >
        {revealedTone === 'correct' ? '✓' : '✗'}
      </span>
    ) : null
  const markerRow =
    markers && markers.length > 0 ? (
      <span className="absolute -bottom-5 left-1/2 z-20 flex max-w-[9rem] -translate-x-1/2 gap-0.5">
        {markers.map((marker) => (
          <span
            key={marker.label}
            className={`max-w-[4.5rem] truncate rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-[var(--sq-result-on-fill)] ${
              marker.correct
                ? 'bg-[var(--sq-result-correct-fill)]'
                : 'bg-[var(--sq-result-wrong-fill)]'
            }`}
          >
            {marker.correct ? '✓' : '✗'} {marker.label}
          </span>
        ))}
      </span>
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
        {markerRow}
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
      {markerRow}
    </button>
  )
}
