'use client'

import React from 'react'
import { useDraggable } from '@dnd-kit/core'
import type { HistoricalCard } from '../../engine'
import { CategoryIcon } from './CategoryIcon'

interface SharedMysteryCardProps {
  card: HistoricalCard
  disabled?: boolean
  keyboardActive?: boolean
  onToggleKeyboardPicker?: () => void
}

function toTransformCss(
  transform: { x: number; y: number } | null
): string | undefined {
  if (!transform) return undefined
  return `translate3d(${Math.round(transform.x)}px, ${Math.round(transform.y)}px, 0)`
}

/**
 * The one mystery card both duelists see. Drag it onto a slot, or click
 * `< Earlier`, `+`, or `Later >` on the shared timeline.
 */
export const SharedMysteryCard: React.FC<SharedMysteryCardProps> = ({
  card,
  disabled = false,
  keyboardActive = false,
  onToggleKeyboardPicker,
}) => {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({
      id: card.id,
      disabled,
    })

  const style: React.CSSProperties = {
    transform: toTransformCss(transform),
    touchAction: 'none',
    zIndex: isDragging ? 50 : undefined,
  }

  return (
    <article className="mx-auto w-full max-w-[440px] overflow-hidden rounded-2xl border border-[var(--sq-border-strong)] bg-[var(--sq-bg-surface)] shadow-[var(--sq-shadow-mystery)] select-none sq-no-callout">
      <div
        ref={setNodeRef}
        style={style}
        {...listeners}
        {...attributes}
        aria-label={`Mystery event: ${card.title}. ${card.blurb} Drag onto a timeline slot, or click Earlier, plus, or Later.`}
        className={`bg-[var(--sq-bg-surface)] px-4 pb-4 pt-4 select-none sq-no-callout focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-accent-gold)] sm:px-5 ${
          isDragging
            ? 'cursor-grabbing ring-2 ring-[var(--sq-accent-gold)]'
            : keyboardActive
              ? 'ring-2 ring-[var(--sq-accent-gold)]'
              : disabled
                ? 'pointer-events-none opacity-60'
                : 'cursor-grab'
        }`}
      >
        <div className="mb-2 flex items-center gap-2 text-[var(--sq-accent-gold)]">
          <CategoryIcon category={card.category} className="h-7 w-7 shrink-0" />
          <span className="text-xs font-bold uppercase tracking-wider">
            {card.category}
          </span>
        </div>
        <h2 className="font-archival-serif text-base font-bold leading-snug text-[var(--sq-ink-primary)] sm:text-[17px]">
          {card.title}
        </h2>
        <p className="mt-2 text-[13.5px] leading-relaxed text-[var(--sq-ink-secondary)]">
          {card.blurb}
        </p>
      </div>
      <footer className="flex items-center justify-between gap-2 border-t border-[var(--sq-border-strong)] bg-[var(--sq-bg-canvas)] px-4 py-2.5">
        <p className="text-xs font-semibold text-[var(--sq-ink-secondary)]">
          Place this event on the timeline
        </p>
        {onToggleKeyboardPicker && !disabled && (
          <button
            type="button"
            onPointerDown={(event) => event.stopPropagation()}
            onClick={onToggleKeyboardPicker}
            className={`min-h-[44px] shrink-0 cursor-pointer rounded-lg border px-3 py-1 text-[11px] font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-accent-gold)] ${
              keyboardActive
                ? 'border-[var(--sq-accent-gold)] bg-[var(--sq-accent-gold)] text-[var(--sq-accent-gold-ink)]'
                : 'border-[var(--sq-border-strong)] bg-[var(--sq-bg-surface)] text-[var(--sq-ink-primary)]'
            }`}
          >
            {keyboardActive ? 'Picking Slot…' : 'Keyboard Place'}
          </button>
        )}
      </footer>
    </article>
  )
}
