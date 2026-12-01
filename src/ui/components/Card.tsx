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
  missedToastText = '-1 ♥ Wrong',
  onSelect,
  cardRef,
}) => {
  const reducedMotion = useReducedMotion()
  const { card, isSeed, wasCorrect } = entry
  const shortDate = formatShortDate(card.displayDate)

  const pillClasses = isSeed
    ? 'bg-[var(--sq-accent-gold)] text-[var(--sq-accent-gold-ink)] border-[#B2891C]'
    : wasCorrect
      ? 'bg-[var(--sq-accent-emerald)] text-white border-[#15803D]'
      : 'bg-[var(--sq-accent-crimson)] text-white border-[#991B1B]'

  const cardSurfaceClasses = isSeed
    ? 'border-[var(--sq-accent-gold)]/70 bg-[var(--sq-bg-surface)] shadow-[0_6px_22px_rgba(197,155,39,0.14)]'
    : wasCorrect
      ? isNewlyPlaced
        ? 'border-[var(--sq-accent-emerald)]/70 bg-[var(--sq-bg-surface)] ring-2 ring-[var(--sq-accent-emerald)]/25 shadow-[0_10px_28px_rgba(22,163,74,0.18)]'
        : 'border-[var(--sq-accent-emerald)]/40 bg-[var(--sq-bg-surface)] shadow-[var(--sq-shadow-card)]'
      : isNewlyPlaced
        ? 'border-[var(--sq-accent-crimson)]/70 bg-[var(--sq-bg-surface)] ring-2 ring-[var(--sq-accent-crimson)]/20 shadow-[0_10px_28px_rgba(185,28,28,0.16)]'
        : 'border-[var(--sq-accent-crimson)]/40 bg-[var(--sq-bg-surface)] shadow-[var(--sq-shadow-card)]'

  const statusText = isSeed ? 'Seed' : wasCorrect ? 'Correct' : 'Wrong'
  const categoryStatusBadge = formatCardStatusBadge(
    card.category,
    isSeed,
    wasCorrect
  )
  const badgeToneClasses = isSeed
    ? 'bg-[var(--sq-accent-gold)]/15 text-[var(--sq-ink-primary)]'
    : wasCorrect
      ? 'bg-[var(--sq-accent-emerald)]/12 text-[var(--sq-accent-emerald)]'
      : 'bg-[var(--sq-accent-crimson)]/12 text-[var(--sq-accent-crimson)]'

  return (
    <motion.div
      ref={cardRef}
      layout={reducedMotion ? false : 'position'}
      initial={
        reducedMotion
          ? false
          : isNewlyPlaced
            ? { opacity: 0, y: 24, scale: 0.92 }
            : { opacity: 0, scale: 0.95 }
      }
      animate={
        reducedMotion
          ? { opacity: 1 }
          : isNewlyPlaced && !wasCorrect
            ? {
                opacity: 1,
                y: 0,
                scale: 1,
                x: [0, -10, 10, -7, 7, -3, 0],
              }
            : { opacity: 1, y: 0, scale: 1, x: 0 }
      }
      transition={{
        layout:
          isNewlyPlaced && !wasCorrect
            ? { delay: 0.14, type: 'spring', stiffness: 320, damping: 28 }
            : { type: 'spring', stiffness: 360, damping: 30 },
        opacity: { duration: reducedMotion ? 0 : 0.2 },
        scale: { type: 'spring', stiffness: 380, damping: 26 },
        x: { duration: reducedMotion ? 0 : 0.45, ease: 'easeInOut' },
      }}
      className="relative shrink-0 pt-3.5 select-none sq-no-callout"
    >
      {isNewlyPlaced && !isSeed && !reducedMotion && (
        <motion.span
          initial={{ opacity: 0, y: 4, scale: 0.85 }}
          animate={{ opacity: [0, 1, 1, 0], y: [4, -10, -14, -20], scale: 1 }}
          transition={{ duration: 1.4, times: [0, 0.18, 0.72, 1] }}
          className={`pointer-events-none absolute -top-4 right-2 z-30 rounded-full px-2 py-0.5 text-[11px] font-bold text-white shadow-sm ${
            wasCorrect
              ? 'bg-[var(--sq-accent-emerald)]'
              : 'bg-[var(--sq-accent-crimson)]'
          }`}
        >
          {wasCorrect ? correctToastText : missedToastText}
        </motion.span>
      )}

      {/* Top-center Date Pill Badge with crisp 3D flip reveal */}
      <motion.div
        style={{ transformPerspective: 600, transformStyle: 'preserve-3d' }}
        initial={
          reducedMotion
            ? false
            : isNewlyPlaced
              ? { rotateX: -95, opacity: 0, scale: 0.9 }
              : false
        }
        animate={{ rotateX: 0, opacity: 1, scale: 1 }}
        transition={
          reducedMotion
            ? { duration: 0 }
            : { type: 'spring', stiffness: 420, damping: 24 }
        }
        className={`absolute left-1/2 top-0.5 z-20 -translate-x-1/2 inline-flex items-center gap-1 whitespace-nowrap rounded-full border tracking-tight shadow-sm ${pillClasses} ${
          isCompacted ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-0.5 text-[11px] font-bold'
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
      </motion.div>

      <button
        type="button"
        onClick={() => onSelect?.(card)}
        aria-label={`${card.title}, ${card.displayDate}, ${statusText}. Click to inspect explanation.`}
        className={`group relative flex cursor-pointer flex-col justify-between rounded-xl border text-left transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-accent-gold)] select-none sq-no-callout ${cardSurfaceClasses} ${
          isCompacted
            ? 'h-[114px] sm:h-[120px] min-w-[168px] w-[168px] sm:w-[176px] p-2.5 pt-3'
            : 'h-[124px] min-w-[168px] w-[168px] sm:w-[196px] p-3 pt-3.5'
        } ${
          isSelected
            ? 'ring-2 ring-[var(--sq-accent-gold)] border-[var(--sq-accent-gold)]'
            : ''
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
              className="max-w-[44px] truncate text-[9.5px] font-bold uppercase tracking-wider text-[var(--sq-ink-muted)]"
            >
              {ownerLabel}
            </span>
          )}
        </div>
      </button>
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
