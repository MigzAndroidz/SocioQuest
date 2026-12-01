'use client'

import React from 'react'
import { DragOverlay, useDraggable } from '@dnd-kit/core'
import { GripHorizontal } from 'lucide-react'
import type { HistoricalCard } from '../../engine'
import { CategoryIcon } from './CategoryIcon'
import { MysteryDragPreview } from './Card'

interface SharedMysteryCardProps {
  card: HistoricalCard
  disabled?: boolean
  keyboardActive?: boolean
  onToggleKeyboardPicker?: () => void
}

/**
 * The one mystery card both duelists see. Drag it from the grip onto a slot,
 * or tap `< Earlier`, `+`, or `Later >` on the shared timeline.
 */
export const SharedMysteryCard: React.FC<SharedMysteryCardProps> = ({
  card,
  disabled = false,
  keyboardActive = false,
  onToggleKeyboardPicker,
}) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    isDragging,
  } = useDraggable({
    id: card.id,
    disabled,
  })

  const assignHandleRef = (node: HTMLDivElement | null) => {
    setNodeRef(node)
    setActivatorNodeRef(node)
  }

  return (
    <article className="mx-auto w-full max-w-[var(--sq-card-max)] overflow-hidden rounded-2xl border border-[var(--sq-border-strong)] bg-[var(--sq-bg-surface)] shadow-[var(--sq-shadow-mystery)] select-none sq-no-callout">
      <div
        ref={assignHandleRef}
        {...listeners}
        {...attributes}
        aria-label={`Drag ${card.title} onto a timeline slot. ${card.blurb}`}
        className={`sq-drag-handle flex items-center justify-center gap-2 border-b border-[var(--sq-border-strong)] bg-[var(--sq-bg-elevated)] px-3 text-[11px] font-semibold text-[var(--sq-ink-secondary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-accent-gold)] ${
          disabled ? 'pointer-events-none opacity-60' : ''
        } ${isDragging ? 'text-[var(--sq-accent-gold)]' : ''} ${
          keyboardActive ? 'ring-2 ring-inset ring-[var(--sq-accent-gold)]' : ''
        }`}
      >
        <GripHorizontal className="h-4 w-4 text-[var(--sq-accent-gold)]" aria-hidden="true" />
        <span>Drag to a slot</span>
      </div>
      <div
        className={`sq-scroll-y bg-[var(--sq-bg-surface)] px-4 pb-4 pt-3 sm:px-5 ${
          isDragging ? 'opacity-70' : ''
        } ${disabled ? 'pointer-events-none opacity-60' : ''}`}
      >
        <div className="mb-2 flex items-center gap-2 text-[var(--sq-accent-gold)]">
          <CategoryIcon category={card.category} className="h-5 w-5 shrink-0" />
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
      <footer className="flex flex-col items-stretch justify-between gap-2 border-t border-[var(--sq-border-strong)] bg-[var(--sq-bg-canvas)] px-4 py-2.5 sm:flex-row sm:items-center">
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
      <DragOverlay dropAnimation={null} zIndex={60}>
        {isDragging ? <MysteryDragPreview card={card} /> : null}
      </DragOverlay>
    </article>
  )
}
