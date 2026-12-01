'use client'

import React, { useState } from 'react'
import { DragOverlay, useDraggable } from '@dnd-kit/core'
import { motion, useReducedMotion } from 'framer-motion'
import { Anchor, Check, GripHorizontal, HelpCircle, X } from 'lucide-react'
import type { HistoricalCard, TimelineEntry } from '../../engine'
import { formatShortDate } from '../../state/soloPersistence'
import { formatCardStatusBadge } from './cardBadgeHelpers'
import { CategoryIcon } from './CategoryIcon'

interface PlacedTimelineCardProps {
  entry: TimelineEntry
  isNewlyPlaced?: boolean
  isSelected?: boolean
  isCompacted?: boolean
  ownerLabel?: string
  correctToastText?: string
  missedToastText?: string
  onSelect?: (card: HistoricalCard) => void
  cardRef?: (el: HTMLDivElement | null) => void
}

export const PlacedTimelineCard: React.FC<PlacedTimelineCardProps> = ({
  entry,
  isNewlyPlaced = false,
  isSelected = false,
  isCompacted = false,
  ownerLabel,
  correctToastText = '+1 Correct',
  missedToastText = 'Missed',
  onSelect,
  cardRef,
}) => {
  const reducedMotion = useReducedMotion()
  const { card, isSeed, wasCorrect } = entry
  const shortDate = formatShortDate(card.displayDate)
  const fresh = isNewlyPlaced && !isSeed
  const statusText = isSeed ? 'Seed' : wasCorrect ? 'Correct' : 'Wrong'
  const consequence = isSeed ? '' : wasCorrect ? correctToastText : missedToastText
  const categoryStatusBadge = formatCardStatusBadge(
    card.category,
    isSeed,
    wasCorrect
  )
  const toneClass = isSeed
    ? 'sq-placed-seed'
    : wasCorrect
      ? 'sq-placed-correct'
      : 'sq-placed-wrong'
  const pillClasses = isSeed
    ? 'bg-[var(--sq-accent-gold)] text-[var(--sq-accent-gold-ink)] border-[#B2891C]'
    : wasCorrect
      ? 'bg-[var(--sq-result-correct-fill)] text-[var(--sq-result-on-fill)] border-[var(--sq-result-correct-fill)]'
      : 'bg-[var(--sq-result-wrong-fill)] text-[var(--sq-result-on-fill)] border-[var(--sq-result-wrong-fill)]'
  const badgeToneClasses = isSeed
    ? 'bg-[var(--sq-accent-gold)]/15 text-[var(--sq-ink-primary)]'
    : wasCorrect
      ? 'bg-[color-mix(in_srgb,var(--sq-result-correct-wash)_22%,transparent)] text-[var(--sq-ink-primary)]'
      : 'bg-[color-mix(in_srgb,var(--sq-result-wrong-wash)_22%,transparent)] text-[var(--sq-ink-primary)]'
  const widthClass = isCompacted
    ? 'min-w-[168px] w-[168px] sm:w-[176px]'
    : 'min-w-[168px] w-[168px] sm:w-[196px]'
  const heightClass = isCompacted ? 'h-[114px] sm:h-[120px]' : 'h-[124px]'

  return (
    <motion.div
      ref={cardRef}
      layout={reducedMotion ? false : 'position'}
      data-result={isSeed ? 'seed' : wasCorrect ? 'correct' : 'wrong'}
      data-fresh={fresh ? 'true' : 'false'}
      transition={{
        layout: { type: 'spring', stiffness: 360, damping: 30 },
      }}
      className={`relative shrink-0 pt-3.5 select-none sq-no-callout ${widthClass} ${
        isSelected ? 'sq-placed-selected' : ''
      }`}
    >
      {fresh && !reducedMotion && (
        <motion.span
          initial={{ opacity: 0, y: 4, scale: 0.85 }}
          animate={{ opacity: [0, 1, 1, 0], y: [4, -10, -14, -20], scale: 1 }}
          transition={{ duration: 1.4, times: [0, 0.18, 0.72, 1] }}
          className={`pointer-events-none absolute -top-4 right-2 z-30 rounded-full px-2 py-0.5 text-[11px] font-bold text-[var(--sq-result-on-fill)] shadow-sm ${
            wasCorrect
              ? 'bg-[var(--sq-result-correct-fill)]'
              : 'bg-[var(--sq-result-wrong-fill)]'
          }`}
        >
          {consequence}
        </motion.span>
      )}

      <div className={`sq-placed-scene ${heightClass} ${toneClass} ${fresh ? 'sq-placed-fresh' : ''}`}>
        <motion.div
          className="sq-placed-tilt"
          style={{ transformStyle: 'preserve-3d' }}
          initial={
            reducedMotion || !fresh
              ? false
              : {
                  opacity: 0,
                  rotateX: -64,
                  rotateY: 8,
                  rotateZ: wasCorrect ? 0 : -2,
                  y: 10,
                }
          }
          animate={
            reducedMotion
              ? { opacity: 1 }
              : {
                  opacity: 1,
                  rotateX: 5,
                  rotateY: -3,
                  rotateZ: fresh && !wasCorrect ? [0, -1.6, 1.2, 0] : 0,
                  y: 0,
                }
          }
          transition={{
            duration: reducedMotion ? 0 : 0.56,
            ease: [0.22, 0.84, 0.28, 1] as const,
          }}
        >
          <div className="pointer-events-none absolute inset-x-0 -top-3.5 z-20 flex justify-center">
            <div
              className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border font-bold tracking-tight shadow-sm ${pillClasses} ${
                isCompacted ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-0.5 text-[11px]'
              }`}
            >
              {isSeed ? (
                <Anchor className="h-3 w-3 shrink-0" aria-hidden="true" />
              ) : wasCorrect ? (
                <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
              ) : (
                <X className="h-3 w-3 shrink-0" aria-hidden="true" />
              )}
              <span>{shortDate}</span>
              <span className="sr-only">({statusText})</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onSelect?.(card)}
            aria-label={`${card.title}, ${card.displayDate}, ${statusText}${
              consequence ? `, ${consequence}` : ''
            }. Click to inspect explanation.`}
            className={`sq-placed-face flex h-full w-full cursor-pointer flex-col justify-between text-left select-none sq-no-callout focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-accent-gold)] ${
              isCompacted ? 'p-2.5 pt-3' : 'p-3 pt-3.5'
            }`}
          >
            <h3
              className={`font-semibold leading-snug text-[var(--sq-ink-primary)] line-clamp-3 ${
                isCompacted ? 'text-xs' : 'text-[13px]'
              }`}
            >
              {card.title}
            </h3>

            <div
              className={`flex min-w-0 items-center justify-between gap-1 border-t border-[var(--sq-border-subtle)] ${
                isCompacted ? 'mt-1 pt-1.5' : 'mt-2 pt-2'
              }`}
            >
              <span
                className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md px-1.5 py-0.5 text-[10px] font-bold tracking-tight ${badgeToneClasses}`}
              >
                <CategoryIcon category={card.category} className="h-3 w-3 shrink-0" />
                <span>{categoryStatusBadge}</span>
              </span>
              {!isSeed && ownerLabel && (
                <span
                  title={ownerLabel}
                  className="max-w-[44px] truncate text-[9.5px] font-bold uppercase tracking-wider text-[var(--sq-ink-secondary)]"
                >
                  {ownerLabel}
                </span>
              )}
            </div>
            <span className="sq-placed-sheen" aria-hidden="true" />
          </button>
        </motion.div>
      </div>
    </motion.div>
  )
}

interface DraggableMysteryCardProps {
  card: HistoricalCard
  disabled?: boolean
  keyboardActive?: boolean
  onToggleKeyboardPicker?: () => void
}

export const MysteryDragPreview: React.FC<{ card: HistoricalCard }> = ({
  card,
}) => (
  <div className="sq-card-surface w-[var(--sq-drag-card)] cursor-grabbing rounded-xl border border-[var(--sq-accent-gold)] px-3 py-2.5 shadow-[var(--sq-shadow-mystery)] select-none sq-no-callout">
    <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--sq-accent-gold)]">
      {card.category}
    </p>
    <p className="mt-1 line-clamp-2 text-sm font-bold leading-snug text-[var(--sq-ink-primary)]">
      {card.title}
    </p>
  </div>
)

export const DraggableMysteryCard: React.FC<DraggableMysteryCardProps> = ({
  card,
  disabled = false,
  keyboardActive = false,
  onToggleKeyboardPicker,
}) => {
  const reducedMotion = useReducedMotion()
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
  const [blurbOpen, setBlurbOpen] = useState(false)
  const [tilt, setTilt] = useState<{ x: number; y: number } | null>(null)
  const [seenCardId, setSeenCardId] = useState(card.id)
  if (card.id !== seenCardId) {
    setSeenCardId(card.id)
    setBlurbOpen(false)
    setTilt(null)
  }

  const assignHandleRef = (node: HTMLDivElement | null) => {
    setNodeRef(node)
    setActivatorNodeRef(node)
  }

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || isDragging || event.pointerType !== 'mouse') return
    const rect = event.currentTarget.getBoundingClientRect()
    const px = (event.clientX - rect.left) / rect.width - 0.5
    const py = (event.clientY - rect.top) / rect.height - 0.5
    setTilt({
      x: Math.max(-8, Math.min(8, -py * 12)),
      y: Math.max(-10, Math.min(10, px * 14)),
    })
  }

  return (
    <motion.div
      key={card.id}
      initial={reducedMotion ? false : { opacity: 0, y: 16, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -10, scale: 0.97 }}
      transition={{
        duration: reducedMotion ? 0 : 0.2,
      }}
      className="relative mx-auto w-full max-w-[var(--sq-mystery-card)] pt-3.5 select-none sq-no-callout"
    >
      <div className="pointer-events-none absolute left-1/2 top-0 z-20 inline-flex -translate-x-1/2 items-center gap-1 rounded-full border border-[var(--sq-accent-gold)]/80 bg-[var(--sq-ink-primary)] px-2.5 py-0.5 text-[11px] font-bold tracking-wider text-[var(--sq-bg-canvas)] shadow-sm">
        <HelpCircle
          className="h-3.5 w-3.5 text-[var(--sq-accent-gold)]"
          aria-hidden="true"
        />
        <span>?</span>
      </div>

      <div
        className={`sq-mystery-scene ${reducedMotion ? 'sq-mystery-still' : ''} ${
          isDragging ? 'sq-mystery-dragging' : ''
        }`}
        onPointerMove={onPointerMove}
        onPointerLeave={() => setTilt(null)}
      >
        <div
          className="sq-mystery-tilt"
          style={
            tilt
              ? { transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)` }
              : undefined
          }
        >
          <article
            className={`sq-mystery-face sq-parchment-wear select-none sq-no-callout ${
              isDragging
                ? 'opacity-70 ring-2 ring-[var(--sq-accent-gold)]/50'
                : keyboardActive
                  ? 'ring-2 ring-[var(--sq-accent-gold)]/55'
                  : disabled
                    ? 'pointer-events-none opacity-60'
                    : ''
            }`}
          >
            <div
              ref={assignHandleRef}
              {...listeners}
              {...attributes}
              aria-label={`Drag ${card.title} onto a timeline slot. ${card.blurb}`}
              className="sq-drag-handle sq-mystery-grip flex items-center justify-center border-b border-[var(--sq-border-subtle)] bg-[var(--sq-bg-elevated)]/75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-accent-gold)]"
            >
              <GripHorizontal
                className="h-4 w-4 text-[var(--sq-accent-gold)]"
                aria-hidden="true"
              />
              <span className="sr-only">Drag onto a timeline slot</span>
            </div>

            <div className="sq-scroll-y px-3 pb-3 pt-2">
              <p className="inline-flex max-w-full items-center gap-1 rounded-full border border-[var(--sq-accent-gold)]/50 bg-[var(--sq-bg-elevated)] px-2 py-0.5 text-[10px] font-bold uppercase leading-tight tracking-wide text-[var(--sq-ink-primary)]">
                <CategoryIcon category={card.category} className="h-3.5 w-3.5 shrink-0" />
                <span className="line-clamp-2">{card.category}</span>
              </p>
              <h2 className="mt-1.5 line-clamp-3 text-[13px] font-bold leading-snug text-[var(--sq-ink-primary)]">
                {card.title}
              </h2>
              <button
                type="button"
                onClick={() => setBlurbOpen((open) => !open)}
                aria-expanded={blurbOpen}
                className="mt-1 w-full cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-accent-gold)]"
              >
                <p
                  className={`text-[12px] leading-snug text-[var(--sq-ink-secondary)] ${
                    blurbOpen ? '' : 'line-clamp-3'
                  }`}
                >
                  {card.blurb}
                </p>
                <span className="sr-only">
                  {blurbOpen ? 'Show less of the clue' : 'Show the full clue'}
                </span>
              </button>

              {onToggleKeyboardPicker && !disabled && (
                <button
                  type="button"
                  onPointerDown={(event) => event.stopPropagation()}
                  onClick={onToggleKeyboardPicker}
                  aria-pressed={keyboardActive}
                  aria-keyshortcuts="ArrowLeft ArrowRight Enter"
                  aria-label={
                    keyboardActive
                      ? 'Stop keyboard placement. Arrow keys choose a slot. Enter places the card.'
                      : 'Place with the keyboard. Arrow keys choose a slot. Enter places the card.'
                  }
                  className={
                    keyboardActive
                      ? 'mt-2 inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-lg border border-[var(--sq-accent-gold)] bg-[var(--sq-accent-gold)] px-2 text-[11px] font-semibold text-[var(--sq-accent-gold-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-accent-gold)]'
                      : 'sr-only focus:not-sr-only focus:mt-2 focus:inline-flex focus:min-h-11 focus:w-full focus:cursor-pointer focus:items-center focus:justify-center focus:rounded-lg focus:border focus:border-[var(--sq-accent-gold)] focus:bg-[var(--sq-bg-elevated)] focus:px-2 focus:text-[11px] focus:font-semibold focus:text-[var(--sq-ink-primary)]'
                  }
                >
                  {keyboardActive ? 'Picking slot' : 'Keyboard Place'}
                </button>
              )}
            </div>
            <span className="sq-mystery-sheen" aria-hidden="true" />
          </article>
        </div>
      </div>

      <DragOverlay dropAnimation={null} zIndex={60}>
        {isDragging ? <MysteryDragPreview card={card} /> : null}
      </DragOverlay>
    </motion.div>
  )
}
