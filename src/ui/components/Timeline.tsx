'use client'

import React, { useEffect, useRef } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { HistoricalCard, TimelineEntry } from '../../engine'
import { describeSlotPosition } from '../../state/soloPersistence'
import { PlacedTimelineCard } from './Card'
import { Slot } from './Slot'

interface TimelineProps {
  timeline: readonly TimelineEntry[]
  canPlace: boolean
  newlyPlacedCardId: string | null
  inspectedCardId: string | null
  keyboardSlotIndex: number | null
  getOwnerLabel?: (entry: TimelineEntry) => string | undefined
  onPlaceAtSlot: (slotIndex: number) => void
  onSelectCard: (card: HistoricalCard) => void
}

export const Timeline: React.FC<TimelineProps> = ({
  timeline,
  canPlace,
  newlyPlacedCardId,
  inspectedCardId,
  keyboardSlotIndex,
  getOwnerLabel,
  onPlaceAtSlot,
  onSelectCard,
}) => {
  const scrollRef = useRef<HTMLDivElement | null>(null)
  const cardRefs = useRef<Map<string, HTMLDivElement>>(new Map())
  const slotRefs = useRef<Map<number, HTMLButtonElement>>(new Map())

  useEffect(() => {
    if (!newlyPlacedCardId) return
    const timer = window.setTimeout(() => {
      const target = cardRefs.current.get(newlyPlacedCardId)
      target?.scrollIntoView({
        behavior: 'smooth',
        inline: 'center',
        block: 'nearest',
      })
    }, 80)
    return () => window.clearTimeout(timer)
  }, [newlyPlacedCardId, timeline.length])

  useEffect(() => {
    if (keyboardSlotIndex === null) return
    const slotEl = slotRefs.current.get(keyboardSlotIndex)
    slotEl?.scrollIntoView({
      behavior: 'smooth',
      inline: 'center',
      block: 'nearest',
    })
  }, [keyboardSlotIndex])

  const scrollBy = (delta: number) => {
    scrollRef.current?.scrollBy({ left: delta, behavior: 'smooth' })
  }

  return (
    <div className="relative w-full max-w-full">
      {/* Desktop horizontal track scroll helpers */}
      <div className="pointer-events-none mx-auto hidden max-w-6xl justify-end gap-1.5 px-6 sm:flex">
        <button
          type="button"
          onClick={() => scrollBy(-260)}
          aria-label="Scroll timeline left"
          className="pointer-events-auto inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] text-[var(--sq-ink-muted)] transition-colors hover:border-[var(--sq-accent-gold)] hover:text-[var(--sq-ink-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-accent-gold)]"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => scrollBy(260)}
          aria-label="Scroll timeline right"
          className="pointer-events-auto inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] text-[var(--sq-ink-muted)] transition-colors hover:border-[var(--sq-accent-gold)] hover:text-[var(--sq-ink-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-accent-gold)]"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Horizontal scroll container — never overflows outer page */}
      <div
        ref={scrollRef}
        className="timeline-scroll relative w-full overflow-x-auto overscroll-x-contain py-1.5 sm:py-2"
      >
        <div className="relative mx-auto flex w-max min-w-full items-center justify-center px-4 py-3 sm:px-10 sm:py-4">
          <div className="relative flex items-center gap-2 sm:gap-2.5">
            {/* Glowing horizontal track line */}
            <div
              aria-hidden="true"
              className="sq-timeline-line pointer-events-none absolute left-4 right-4 top-[calc(50%+6px)] h-[2px] -translate-y-1/2"
            />

            <Slot
              slotIndex={0}
              variant="earlier"
              label={describeSlotPosition(timeline, 0)}
              disabled={!canPlace}
              isHighlighted={keyboardSlotIndex === 0}
              onSelect={onPlaceAtSlot}
              slotRef={(el) => {
                if (el) slotRefs.current.set(0, el)
                else slotRefs.current.delete(0)
              }}
            />

            {timeline.map((entry, idx) => (
              <React.Fragment key={entry.card.id}>
                <PlacedTimelineCard
                  entry={entry}
                  isNewlyPlaced={entry.card.id === newlyPlacedCardId}
                  isSelected={inspectedCardId === entry.card.id}
                  ownerLabel={getOwnerLabel?.(entry)}
                  onSelect={onSelectCard}
                  cardRef={(el) => {
                    if (el) cardRefs.current.set(entry.card.id, el)
                    else cardRefs.current.delete(entry.card.id)
                  }}
                />

                {idx < timeline.length - 1 && (
                  <Slot
                    slotIndex={idx + 1}
                    variant="between"
                    label={describeSlotPosition(timeline, idx + 1)}
                    disabled={!canPlace}
                    isHighlighted={keyboardSlotIndex === idx + 1}
                    onSelect={onPlaceAtSlot}
                    slotRef={(el) => {
                      if (el) slotRefs.current.set(idx + 1, el)
                      else slotRefs.current.delete(idx + 1)
                    }}
                  />
                )}
              </React.Fragment>
            ))}

            <Slot
              slotIndex={timeline.length}
              variant="later"
              label={describeSlotPosition(timeline, timeline.length)}
              disabled={!canPlace}
              isHighlighted={keyboardSlotIndex === timeline.length}
              onSelect={onPlaceAtSlot}
              slotRef={(el) => {
                if (el) slotRefs.current.set(timeline.length, el)
                else slotRefs.current.delete(timeline.length)
              }}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
