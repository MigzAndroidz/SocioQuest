'use client'

import React from 'react'
import { useDraggable } from '@dnd-kit/core'
import { motion, useReducedMotion } from 'framer-motion'
import { Anchor, Check, GripHorizontal, HelpCircle, X } from 'lucide-react'
import type { CardCategory, HistoricalCard, TimelineEntry } from '../../engine'
import { formatShortDate } from '../../state/soloPersistence'
import { CategoryIcon } from './CategoryIcon'

const SHORT_CATEGORY_LABELS: Record<CardCategory, string> = {
  'Colonial Policy': 'Policy',
  'Uprising & Conflict': 'Uprising',
  'Propaganda & Literature': 'Literature',
  'Katipunan & Republic': 'Katipunan',
}

export function getShortCategoryLabel(category: CardCategory): string {
  return SHORT_CATEGORY_LABELS[category] ?? category
}

export function formatCardStatusBadge(
  category: CardCategory,
  isSeed: boolean,
  wasCorrect: boolean
): string {
  const shortCategory = getShortCategoryLabel(category)
  const status = isSeed ? 'SEED' : wasCorrect ? 'OK' : 'MISS'
  return `${shortCategory} · ${status}`
}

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
          className={`flex items-center justify-between gap-1.5 border-t border-[var(--sq-border-subtle)] ${
            isCompacted ? 'mt-1 pt-1.5' : 'mt-2 pt-2'
          }`}
        >
          <span
            className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md px-1.5 py-0.5 text-[10px] font-bold tracking-tight ${badgeToneClasses}`}
          >
            <CategoryIcon category={card.category} className="h-3 w-3 shrink-0" />
            <span>{categoryStatusBadge}</span>
          </span>
          {!isSeed && ownerLabel && (
            <span className="shrink-0 text-[9.5px] font-bold uppercase tracking-wider text-[var(--sq-ink-muted)]">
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

function toTransformCss(
  transform: { x: number; y: number } | null
): string | undefined {
  if (!transform) return undefined
  return `translate3d(${Math.round(transform.x)}px, ${Math.round(transform.y)}px, 0)`
}

export const DraggableMysteryCard: React.FC<DraggableMysteryCardProps> = ({
  card,
  disabled = false,
  keyboardActive = false,
  onToggleKeyboardPicker,
}) => {
  const reducedMotion = useReducedMotion()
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
    <motion.div
      key={card.id}
      initial={reducedMotion ? false : { opacity: 0, y: 16, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -10, scale: 0.97 }}
      transition={{
        duration: reducedMotion ? 0 : 0.2,
      }}
      className="relative mx-auto w-full max-w-[440px] pt-3.5 select-none sq-no-callout"
    >
      {/* Top-center ? Mystery Pill Badge */}
      <div className="pointer-events-none absolute left-1/2 top-0 z-20 -translate-x-1/2 inline-flex items-center gap-1.5 rounded-full border border-[var(--sq-accent-gold)]/80 bg-[var(--sq-ink-primary)] px-3.5 py-0.5 text-xs font-bold tracking-wider text-[var(--sq-bg-canvas)] shadow-sm">
        <HelpCircle
          className="h-3.5 w-3.5 text-[var(--sq-accent-gold)]"
          aria-hidden="true"
        />
        <span>?</span>
      </div>

      <div
        ref={setNodeRef}
        style={style}
        {...listeners}
        {...attributes}
        aria-label={`Mystery event: ${card.title}. ${card.blurb} Drag onto a timeline slot, or press Space to choose a slot with arrow keys.`}
        className={`sq-parchment-wear relative rounded-2xl border px-4 sm:px-5 pb-4 pt-5 transition-shadow focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-accent-gold)] select-none sq-no-callout ${
          isDragging
            ? 'scale-[1.03] cursor-grabbing border-[var(--sq-accent-gold)] ring-2 ring-[var(--sq-accent-gold)]/45 shadow-2xl'
            : keyboardActive
              ? 'border-[var(--sq-accent-gold)] ring-2 ring-[var(--sq-accent-gold)]/40'
              : disabled
                ? 'pointer-events-none border-[var(--sq-border-subtle)] opacity-60'
                : 'cursor-grab border-[var(--sq-border-strong)] hover:border-[var(--sq-accent-gold)]/80'
        }`}
      >
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 rounded-full border border-[var(--sq-accent-gold)]/50 bg-[var(--sq-bg-elevated)] px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-[var(--sq-ink-primary)]">
            <CategoryIcon category={card.category} className="h-7 w-7 shrink-0" />
            {card.category}
          </span>
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--sq-ink-muted)]">
            <GripHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Drag or click slot</span>
          </span>
        </div>

        <h2 className="text-base sm:text-[17px] font-bold leading-snug text-[var(--sq-ink-primary)]">
          {card.title}
        </h2>

        <p className="mt-2 text-[13.5px] leading-relaxed text-[var(--sq-ink-secondary)]">
          {card.blurb}
        </p>

        {onToggleKeyboardPicker && !disabled && (
          <div className="mt-3 flex items-center justify-between gap-2 border-t border-[var(--sq-border-subtle)] pt-2.5">
            <span className="text-[11px] text-[var(--sq-ink-muted)]">
              {keyboardActive
                ? 'Use ← / → arrows to choose slot, Enter to place'
                : 'Tap < Earlier, +, or Later > above'}
            </span>
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={onToggleKeyboardPicker}
              className={`min-h-[44px] shrink-0 cursor-pointer rounded-lg border px-3 py-1 text-[11px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-accent-gold)] ${
                keyboardActive
                  ? 'border-[var(--sq-accent-gold)] bg-[var(--sq-accent-gold)] text-[var(--sq-accent-gold-ink)]'
                  : 'border-[var(--sq-border-subtle)] bg-[var(--sq-bg-elevated)] text-[var(--sq-ink-primary)] hover:border-[var(--sq-accent-gold)]'
              }`}
            >
              {keyboardActive ? 'Picking Slot…' : 'Keyboard Place'}
            </button>
          </div>
        )}
      </div>
    </motion.div>
  )
}
