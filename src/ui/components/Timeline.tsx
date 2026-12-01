'use client'

import React, { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, LayoutGrid, MoveHorizontal } from 'lucide-react'
import type { HistoricalCard, TimelineEntry } from '../../engine'
import { describeSlotPosition } from '../../state/soloPersistence'
import { PlacedTimelineCard } from './Card'
import { Slot, type SlotProps } from './Slot'

interface TimelineProps {
  timeline: readonly TimelineEntry[]
  canPlace: boolean
  newlyPlacedCardId: string | null
  inspectedCardId: string | null
  keyboardSlotIndex: number | null
  trackLabel?: string
  getSlotLock?: (
    slotIndex: number
  ) => Pick<SlotProps, 'isMyPending' | 'isLocked' | 'showPrivateCheck' | 'markerLabel'>
  getOwnerLabel?: (entry: TimelineEntry) => string | undefined
  correctToastText?: string
  missedToastText?: string
  onPlaceAtSlot: (slotIndex: number) => void
  onSelectCard: (card: HistoricalCard) => void
}

export const Timeline: React.FC<TimelineProps> = ({
  timeline,
  canPlace,
  newlyPlacedCardId,
  inspectedCardId,
  keyboardSlotIndex,
  trackLabel = 'Timeline Track',
  getSlotLock,
  getOwnerLabel,
  correctToastText,
  missedToastText,
  onPlaceAtSlot,
  onSelectCard,
}) => {
  const [isWrapView, setIsWrapView] = useState(false)
  const scrollRef = useRef<HTMLDivElement | null>(null)
  const cardRefs = useRef<Map<string, HTMLDivElement>>(new Map())
  const slotRefs = useRef<Map<number, HTMLButtonElement>>(new Map())

  const isCompacted = timeline.length >= 5
  const lockFor = (slotIndex: number) => getSlotLock?.(slotIndex)

  useEffect(() => {
    if (!newlyPlacedCardId || isWrapView) return
    const timer = window.setTimeout(() => {
      const target = cardRefs.current.get(newlyPlacedCardId)
      target?.scrollIntoView({
        behavior: 'smooth',
        inline: 'center',
        block: 'nearest',
      })
    }, 90)
    return () => window.clearTimeout(timer)
  }, [newlyPlacedCardId, timeline.length, isWrapView])

  useEffect(() => {
    if (newlyPlacedCardId || isWrapView) return
    const frame = window.requestAnimationFrame(() => {
      const el = scrollRef.current
      if (!el) return
      el.scrollLeft = Math.max(0, (el.scrollWidth - el.clientWidth) / 2)
    })
    return () => window.cancelAnimationFrame(frame)
  }, [isWrapView, newlyPlacedCardId, timeline.length])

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
    <div
      role="region"
      aria-label={trackLabel}
      className="relative mx-auto w-full min-w-0 max-w-6xl sq-page-x"
    >
      {/* Top toolbar: Status count & view mode toggle controls */}
      <div className="mb-1 flex items-center justify-between gap-2 px-1 text-xs">
        <div className="flex items-center gap-1.5 text-[var(--sq-ink-muted)]">
          <span className="font-semibold text-[var(--sq-ink-primary)]">
            {trackLabel}
          </span>
          <span>·</span>
          <span>
            {timeline.length} {timeline.length === 1 ? 'card' : 'cards'}
          </span>
          {isCompacted && (
            <span className="rounded-full bg-[var(--sq-bg-elevated)] px-2 py-0.5 text-[10px] font-semibold text-[var(--sq-accent-gold)]">
              Compact View
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {/* Wrap / Full View Toggle button */}
          <button
            type="button"
            onClick={() => setIsWrapView((prev) => !prev)}
            aria-label={
              isWrapView
                ? 'Switch to horizontal scroll track'
                : 'Switch to wrapped multi-line view'
            }
            title={isWrapView ? 'Horizontal Scroll Track' : 'Wrap / Full View'}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--sq-ink-secondary)] shadow-2xs transition-colors hover:border-[var(--sq-accent-gold)] hover:text-[var(--sq-ink-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-accent-gold)]"
          >
            {isWrapView ? (
              <>
                <MoveHorizontal
                  className="h-3.5 w-3.5 text-[var(--sq-accent-gold)]"
                  aria-hidden="true"
                />
                <span className="hidden sm:inline">Scroll View</span>
              </>
            ) : (
              <>
                <LayoutGrid
                  className="h-3.5 w-3.5 text-[var(--sq-accent-gold)]"
                  aria-hidden="true"
                />
                <span className="hidden sm:inline">Wrap View</span>
              </>
            )}
          </button>

          {/* Desktop horizontal track scroll arrows (hidden in wrap mode) */}
          {!isWrapView && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => scrollBy(-260)}
                aria-label="Scroll timeline left"
                className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] text-[var(--sq-ink-muted)] transition-colors hover:border-[var(--sq-accent-gold)] hover:text-[var(--sq-ink-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-accent-gold)]"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollBy(260)}
                aria-label="Scroll timeline right"
                className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] text-[var(--sq-ink-muted)] transition-colors hover:border-[var(--sq-accent-gold)] hover:text-[var(--sq-ink-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-accent-gold)]"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {isWrapView ? (
        /* Wrapped multi-line full view (no horizontal scrolling required) */
        <div className="relative mx-auto rounded-2xl border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)]/60 p-3 sm:p-5 shadow-xs">
          <div className="relative flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
            <Slot
              slotIndex={0}
              variant="earlier"
              label={describeSlotPosition(timeline, 0)}
              disabled={!canPlace}
              isHighlighted={keyboardSlotIndex === 0}
              isCompacted={isCompacted}
              isMyPending={lockFor(0)?.isMyPending}
              isLocked={lockFor(0)?.isLocked}
              showPrivateCheck={lockFor(0)?.showPrivateCheck}
              markerLabel={lockFor(0)?.markerLabel}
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
                  isCompacted={isCompacted}
                  ownerLabel={getOwnerLabel?.(entry)}
                  correctToastText={correctToastText}
                  missedToastText={missedToastText}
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
                    isCompacted={isCompacted}
                    isMyPending={lockFor(idx + 1)?.isMyPending}
                    isLocked={lockFor(idx + 1)?.isLocked}
                    showPrivateCheck={lockFor(idx + 1)?.showPrivateCheck}
                    markerLabel={lockFor(idx + 1)?.markerLabel}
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
              isCompacted={isCompacted}
              isMyPending={lockFor(timeline.length)?.isMyPending}
              isLocked={lockFor(timeline.length)?.isLocked}
              showPrivateCheck={lockFor(timeline.length)?.showPrivateCheck}
              markerLabel={lockFor(timeline.length)?.markerLabel}
              onSelect={onPlaceAtSlot}
              slotRef={(el) => {
                if (el) slotRefs.current.set(timeline.length, el)
                else slotRefs.current.delete(timeline.length)
              }}
            />
          </div>
        </div>
      ) : (
        /* Horizontal scroll track with glowing line and smooth auto-scroll */
        <div
          ref={scrollRef}
          className="timeline-scroll relative w-full min-w-0 max-w-full overflow-x-auto overscroll-x-contain rounded-2xl py-1.5 sm:py-2"
        >
          <div className="mx-auto flex w-max items-center px-3 py-3 sm:px-6 sm:py-4">
            <div className="relative flex items-center gap-2.5 sm:gap-3">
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
                isCompacted={isCompacted}
                isMyPending={lockFor(0)?.isMyPending}
                isLocked={lockFor(0)?.isLocked}
                showPrivateCheck={lockFor(0)?.showPrivateCheck}
                markerLabel={lockFor(0)?.markerLabel}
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
                    isCompacted={isCompacted}
                    ownerLabel={getOwnerLabel?.(entry)}
                    correctToastText={correctToastText}
                    missedToastText={missedToastText}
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
                      isCompacted={isCompacted}
                      isMyPending={lockFor(idx + 1)?.isMyPending}
                      isLocked={lockFor(idx + 1)?.isLocked}
                      showPrivateCheck={lockFor(idx + 1)?.showPrivateCheck}
                      markerLabel={lockFor(idx + 1)?.markerLabel}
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
                isCompacted={isCompacted}
                isMyPending={lockFor(timeline.length)?.isMyPending}
                isLocked={lockFor(timeline.length)?.isLocked}
                showPrivateCheck={lockFor(timeline.length)?.showPrivateCheck}
                markerLabel={lockFor(timeline.length)?.markerLabel}
                onSelect={onPlaceAtSlot}
                slotRef={(el) => {
                  if (el) slotRefs.current.set(timeline.length, el)
                  else slotRefs.current.delete(timeline.length)
                }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
