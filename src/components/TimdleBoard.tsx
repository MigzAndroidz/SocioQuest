'use client'

import React, { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, type PanInfo } from 'framer-motion'
import {
  AlertCircle,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Flame,
  Heart,
  HelpCircle,
  Plus,
  RotateCcw,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react'
import { CHAPTER_METADATA, type TimelineEvent } from '../data/events'
import {
  formatDuration,
  formatShortDate,
  MAX_LIVES,
  type ChapterNumber,
  type DailyStats,
  type GameMode,
  type PlacedCard,
} from '../utils/gameEngine'
import { BrandLogo } from './BrandLogo'
import { MysteryCard, PlacedTimelineCard } from './TimelineCard'

export interface FeedbackState {
  event: TimelineEvent
  isCorrect: boolean
  isRoundEnding: boolean
}

interface TimdleBoardProps {
  mode: GameMode
  chapter: ChapterNumber
  dateKey: string
  timeline: readonly PlacedCard[]
  activeCard: TimelineEvent | null
  placedMysteryCount: number
  totalMysteryCards: number
  lives: number
  elapsedSeconds: number
  dailyStats: DailyStats
  newlyPlacedId: string | null
  correctToast: TimelineEvent | null
  pendingNote: FeedbackState | null
  roundFinished: boolean
  onSelectMode: (mode: GameMode, chapter?: ChapterNumber) => void
  onReplayChapter: () => void
  onPlaceCard: (slotIndex: number) => void
  onDismissCorrectToast: () => void
  onDismissPendingNote: () => void
  onOpenHowToPlay: () => void
  onOpenResults: () => void
}

export const TimdleBoard: React.FC<TimdleBoardProps> = ({
  mode,
  chapter,
  dateKey,
  timeline,
  activeCard,
  placedMysteryCount,
  totalMysteryCards,
  lives,
  elapsedSeconds,
  dailyStats,
  newlyPlacedId,
  correctToast,
  pendingNote,
  roundFinished,
  onSelectMode,
  onReplayChapter,
  onPlaceCard,
  onDismissCorrectToast,
  onDismissPendingNote,
  onOpenHowToPlay,
  onOpenResults,
}) => {
  const [chapterMenuOpen, setChapterMenuOpen] = useState(false)
  const [dragHoverSlot, setDragHoverSlot] = useState<number | null>(null)
  const [inspectedEntry, setInspectedEntry] = useState<{
    event: TimelineEvent
    contextKey: string
  } | null>(null)

  const contextKey = `${mode}-${chapter}`
  const inspectedEvent =
    inspectedEntry && inspectedEntry.contextKey === contextKey
      ? inspectedEntry.event
      : null

  const trackScrollRef = useRef<HTMLDivElement | null>(null)
  const cardRefs = useRef<Map<string, HTMLDivElement>>(new Map())
  const chapterMenuRef = useRef<HTMLDivElement | null>(null)

  const canPlace = Boolean(activeCard && !pendingNote && !roundFinished)
  const activeChapterMeta = CHAPTER_METADATA.find((c) => c.chapter === chapter)

  // Close chapter dropdown when clicking outside
  useEffect(() => {
    if (!chapterMenuOpen) return
    const handleOutside = (e: MouseEvent) => {
      if (
        chapterMenuRef.current &&
        !chapterMenuRef.current.contains(e.target as Node)
      ) {
        setChapterMenuOpen(false)
      }
    }
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setChapterMenuOpen(false)
    }
    window.addEventListener('mousedown', handleOutside)
    window.addEventListener('keydown', handleEsc)
    return () => {
      window.removeEventListener('mousedown', handleOutside)
      window.removeEventListener('keydown', handleEsc)
    }
  }, [chapterMenuOpen])

  // Press Enter to continue past Historical Note
  useEffect(() => {
    if (!pendingNote) return
    const handleEnter = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault()
        onDismissPendingNote()
      }
    }
    window.addEventListener('keydown', handleEnter)
    return () => window.removeEventListener('keydown', handleEnter)
  }, [pendingNote, onDismissPendingNote])

  // Auto-center newly placed card on the horizontal timeline track
  useEffect(() => {
    if (!newlyPlacedId) return
    const timer = window.setTimeout(() => {
      const target = cardRefs.current.get(newlyPlacedId)
      if (target) {
        target.scrollIntoView({
          behavior: 'smooth',
          inline: 'center',
          block: 'nearest',
        })
      }
    }, 90)
    return () => window.clearTimeout(timer)
  }, [newlyPlacedId, timeline.length])

  const findSlotUnderPointer = useCallback(
    (point: { x: number; y: number }): number | null => {
      const trackEl = trackScrollRef.current
      if (!trackEl) return null

      const clientX = point.x - window.scrollX
      const clientY = point.y - window.scrollY
      const trackRect = trackEl.getBoundingClientRect()

      if (clientY < trackRect.top - 56 || clientY > trackRect.bottom + 56) {
        return null
      }

      const buttons = trackEl.querySelectorAll<HTMLElement>('[data-slot-index]')
      let bestIndex: number | null = null
      let bestDistance = 82

      buttons.forEach((btn) => {
        const rect = btn.getBoundingClientRect()
        const centerX = rect.left + rect.width / 2
        const distance = Math.abs(clientX - centerX)
        if (distance < bestDistance) {
          const parsed = Number(btn.dataset.slotIndex)
          if (!Number.isNaN(parsed)) {
            bestDistance = distance
            bestIndex = parsed
          }
        }
      })

      return bestIndex
    },
    []
  )

  const handleDragMove = useCallback(
    (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
      if (!canPlace) {
        setDragHoverSlot(null)
        return
      }
      const match = findSlotUnderPointer(info.point)
      setDragHoverSlot((prev) => (prev === match ? prev : match))
    },
    [canPlace, findSlotUnderPointer]
  )

  const handleDragFinish = useCallback(
    (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
      const targetSlot = canPlace ? findSlotUnderPointer(info.point) : null
      setDragHoverSlot(null)
      if (targetSlot !== null) {
        onPlaceCard(targetSlot)
      }
    },
    [canPlace, findSlotUnderPointer, onPlaceCard]
  )

  const scrollTrackBy = (delta: number) => {
    trackScrollRef.current?.scrollBy({ left: delta, behavior: 'smooth' })
  }

  return (
    <div className="relative z-10 flex min-h-dvh flex-col justify-between">
      {/* ================================================================= */}
      {/* TOP MINIMAL HUD                                                   */}
      {/* ================================================================= */}
      <header className="sticky top-0 z-30 border-b border-[#E6DFCE]/90 bg-[#FAF6EE]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-3 py-2.5 sm:px-6">
          {/* Left: Logo + Mode/Chapter Switcher */}
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-4">
            <BrandLogo onClick={() => onSelectMode('daily')} />

            <div
              className="inline-flex items-center rounded-full border border-[#DFD6C2] bg-[#F3ECE0] p-0.5 shadow-2xs"
              role="group"
              aria-label="Game Mode Selector"
            >
              <button
                type="button"
                onClick={() => {
                  setChapterMenuOpen(false)
                  onSelectMode('daily')
                }}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                  mode === 'daily'
                    ? 'bg-[#1E293B] text-[#FAF6EE] shadow-xs'
                    : 'text-[#475569] hover:text-[#1E293B]'
                }`}
              >
                <Calendar className="h-3.5 w-3.5 text-[#C59B27]" />
                <span>Daily Quest</span>
              </button>

              <div className="relative" ref={chapterMenuRef}>
                <button
                  type="button"
                  onClick={() => setChapterMenuOpen((prev) => !prev)}
                  aria-expanded={chapterMenuOpen}
                  aria-haspopup="menu"
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                    mode === 'chapter'
                      ? 'bg-[#B91C1C] text-white shadow-xs'
                      : 'text-[#475569] hover:text-[#1E293B]'
                  }`}
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>
                    {mode === 'chapter' ? `Chapter ${chapter}` : 'Chapters'}
                  </span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform ${
                      chapterMenuOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                <AnimatePresence>
                  {chapterMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 6, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 4, scale: 0.97 }}
                      transition={{ duration: 0.14 }}
                      role="menu"
                      className="absolute left-0 top-full z-40 mt-2 w-72 sm:w-80 rounded-2xl border border-[#DFD6C2] bg-[#FFFDF8] p-1.5 shadow-xl"
                    >
                      <p className="px-3 py-1.5 text-[10.5px] font-bold uppercase tracking-wider text-[#9A7412]">
                        Chapter Study Mode (12 Cards Each)
                      </p>
                      {CHAPTER_METADATA.map((item) => {
                        const isActive =
                          mode === 'chapter' && chapter === item.chapter
                        return (
                          <button
                            key={item.chapter}
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setChapterMenuOpen(false)
                              onSelectMode('chapter', item.chapter)
                            }}
                            className={`flex w-full cursor-pointer items-start justify-between gap-2 rounded-xl px-3 py-2 text-left transition-colors ${
                              isActive
                                ? 'bg-[#B91C1C]/10 text-[#1E293B]'
                                : 'hover:bg-[#F3ECE0] text-[#1E293B]'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span
                                  className={`text-xs font-bold ${
                                    isActive
                                      ? 'text-[#B91C1C]'
                                      : 'text-[#9A7412]'
                                  }`}
                                >
                                  Ch. {item.chapter}
                                </span>
                                <span className="text-[11px] font-medium text-[#64748B]">
                                  {item.eraSpan}
                                </span>
                              </div>
                              <p className="truncate text-xs font-semibold text-[#1E293B]">
                                {item.title}
                              </p>
                            </div>
                            {isActive && (
                              <span className="mt-0.5 shrink-0 rounded-full bg-[#B91C1C] px-2 py-0.5 text-[10px] font-bold text-white">
                                Active
                              </span>
                            )}
                          </button>
                        )
                      })}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>

          {/* Right: 3-Heart Meter, Progress Pill, Timer/Results & Help */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* 3-Heart Life Meter */}
            <div
              className="inline-flex items-center gap-1 rounded-full border border-[#E6DFCE] bg-[#FFFDF8] px-2.5 py-1 shadow-2xs"
              aria-label={`${lives} of ${MAX_LIVES} hearts remaining`}
            >
              {Array.from({ length: MAX_LIVES }).map((_, idx) => {
                const active = idx < lives
                return (
                  <motion.span
                    key={idx}
                    animate={active ? { scale: 1 } : { scale: 0.85, opacity: 0.4 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 22 }}
                  >
                    <Heart
                      className={`h-4 w-4 ${
                        active
                          ? 'fill-[#B91C1C] text-[#B91C1C]'
                          : 'fill-transparent text-[#CBD5E1]'
                      }`}
                    />
                  </motion.span>
                )
              })}
            </div>

            {/* Progress Pill */}
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#E6DFCE] bg-[#FFFDF8] px-3 py-1 text-xs font-semibold tabular-nums text-[#1E293B] shadow-2xs">
              <span>
                {placedMysteryCount} / {totalMysteryCards}
              </span>
              <span className="hidden md:inline text-[#CBD5E1]">·</span>
              <span className="hidden md:inline text-[#64748B]">
                {formatDuration(elapsedSeconds)}
              </span>
            </div>

            {/* Results shortcut if round finished */}
            {roundFinished && (
              <button
                type="button"
                onClick={onOpenResults}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#C59B27] px-3 py-1 text-xs font-bold text-[#1E293B] shadow-xs transition-colors hover:bg-[#D4AA34]"
              >
                <Trophy className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Results</span>
              </button>
            )}

            {/* How to Play (?) Button */}
            <button
              type="button"
              onClick={onOpenHowToPlay}
              aria-label="How to Play"
              title="How to Play"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#E6DFCE] bg-[#FFFDF8] text-[#475569] shadow-2xs transition-colors hover:border-[#C59B27] hover:text-[#1E293B]"
            >
              <HelpCircle className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* ================================================================= */}
      {/* CENTER STAGE: HORIZONTAL TIMELINE TRACK                           */}
      {/* ================================================================= */}
      <main className="flex flex-1 flex-col justify-center py-4 sm:py-6">
        {/* Subtle Mode / Chapter Subtitle Bar */}
        <div className="mx-auto mb-1 flex w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
            {mode === 'daily' ? (
              <>
                <span className="inline-flex items-center gap-1 font-semibold text-[#1E293B]">
                  <Sparkles className="h-3.5 w-3.5 text-[#C59B27]" />
                  Daily Puzzle
                </span>
                <span>·</span>
                <span>{dateKey}</span>
                {dailyStats.currentStreak > 0 && (
                  <>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-[#9A7412]">
                      <Flame className="h-3.5 w-3.5 text-[#C59B27]" />
                      {dailyStats.currentStreak}d streak
                    </span>
                  </>
                )}
              </>
            ) : (
              <>
                <span className="font-semibold text-[#B91C1C]">
                  Chapter {chapter} ({activeChapterMeta?.eraSpan})
                </span>
                <span className="hidden sm:inline">·</span>
                <span className="hidden sm:inline font-medium text-[#1E293B]">
                  {activeChapterMeta?.title}
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {mode === 'chapter' && (
              <button
                type="button"
                onClick={onReplayChapter}
                title="Restart Chapter"
                className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#E6DFCE] bg-[#FFFDF8] px-2.5 py-1 text-[11px] font-semibold text-[#475569] transition-colors hover:border-[#C59B27] hover:text-[#1E293B]"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Restart</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => scrollTrackBy(-260)}
              aria-label="Scroll timeline left"
              className="hidden sm:inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-[#E6DFCE] bg-[#FFFDF8] text-[#64748B] transition-colors hover:border-[#C59B27] hover:text-[#1E293B]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollTrackBy(260)}
              aria-label="Scroll timeline right"
              className="hidden sm:inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-[#E6DFCE] bg-[#FFFDF8] text-[#64748B] transition-colors hover:border-[#C59B27] hover:text-[#1E293B]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Horizontal Scrollable Timeline Track */}
        <div
          ref={trackScrollRef}
          className="timeline-scroll relative w-full overflow-x-auto py-3"
        >
          <div className="relative mx-auto flex w-max min-w-full items-center justify-center px-6 py-5 sm:px-10">
            <div className="relative flex items-center gap-2 sm:gap-2.5">
              {/* Glowing horizontal track line running behind cards and nodes */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-4 right-4 top-[calc(50%+6px)] h-[2px] -translate-y-1/2 bg-gradient-to-r from-[#C59B27]/25 via-[#C59B27]/80 to-[#C59B27]/25 shadow-[0_0_12px_rgba(197,155,39,0.45)]"
              />

              {/* Leftmost "< Earlier" Insertion Pill */}
              <button
                type="button"
                data-slot-index={0}
                disabled={!canPlace}
                onClick={() => onPlaceCard(0)}
                className={`relative z-10 inline-flex shrink-0 items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all ${
                  !canPlace
                    ? 'cursor-default border-[#E6DFCE] bg-[#FAF6EE] text-[#94A3B8] opacity-65'
                    : dragHoverSlot === 0
                      ? 'scale-110 cursor-pointer border-[#C59B27] bg-[#C59B27] text-[#1E293B] shadow-[0_0_18px_rgba(197,155,39,0.55)]'
                      : 'cursor-pointer border-[#D9CEB6] bg-[#FFFDF8] text-[#1E293B] shadow-xs hover:scale-105 hover:border-[#C59B27] hover:bg-[#C59B27]/15'
                }`}
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span>Earlier</span>
              </button>

              {/* Placed Cards + Interleaved "+" Nodes */}
              {timeline.map((entry, idx) => (
                <React.Fragment key={entry.event.id}>
                  <PlacedTimelineCard
                    entry={entry}
                    isNewlyPlaced={entry.event.id === newlyPlacedId}
                    isSelected={inspectedEvent?.id === entry.event.id}
                    onSelect={(ev) =>
                      setInspectedEntry((prev) =>
                        prev?.event.id === ev.id && prev.contextKey === contextKey
                          ? null
                          : { event: ev, contextKey }
                      )
                    }
                    cardRef={(el) => {
                      if (el) {
                        cardRefs.current.set(entry.event.id, el)
                      } else {
                        cardRefs.current.delete(entry.event.id)
                      }
                    }}
                  />

                  {idx < timeline.length - 1 && (
                    <button
                      type="button"
                      data-slot-index={idx + 1}
                      disabled={!canPlace}
                      onClick={() => onPlaceCard(idx + 1)}
                      aria-label={`Place between ${formatShortDate(
                        entry.event.displayDate
                      )} and ${formatShortDate(
                        timeline[idx + 1].event.displayDate
                      )}`}
                      className={`relative z-10 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-all ${
                        !canPlace
                          ? 'cursor-default border-[#E6DFCE] bg-[#FAF6EE] text-[#CBD5E1] opacity-60'
                          : dragHoverSlot === idx + 1
                            ? 'scale-125 cursor-pointer border-[#C59B27] bg-[#C59B27] text-[#1E293B] shadow-[0_0_18px_rgba(197,155,39,0.6)]'
                            : 'cursor-pointer border-[#D9CEB6] bg-[#FFFDF8] text-[#64748B] shadow-xs hover:scale-115 hover:border-[#C59B27] hover:bg-[#C59B27] hover:text-[#1E293B]'
                      }`}
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  )}
                </React.Fragment>
              ))}

              {/* Rightmost "Later >" Insertion Pill */}
              <button
                type="button"
                data-slot-index={timeline.length}
                disabled={!canPlace}
                onClick={() => onPlaceCard(timeline.length)}
                className={`relative z-10 inline-flex shrink-0 items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all ${
                  !canPlace
                    ? 'cursor-default border-[#E6DFCE] bg-[#FAF6EE] text-[#94A3B8] opacity-65'
                    : dragHoverSlot === timeline.length
                      ? 'scale-110 cursor-pointer border-[#C59B27] bg-[#C59B27] text-[#1E293B] shadow-[0_0_18px_rgba(197,155,39,0.55)]'
                      : 'cursor-pointer border-[#D9CEB6] bg-[#FFFDF8] text-[#1E293B] shadow-xs hover:scale-105 hover:border-[#C59B27] hover:bg-[#C59B27]/15'
                }`}
              >
                <span>Later</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Optional Clicked Card Inspector Strip */}
        <AnimatePresence>
          {inspectedEvent && !pendingNote && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              className="mx-auto mt-1 w-full max-w-xl px-4"
            >
              <div className="flex items-start justify-between gap-3 rounded-xl border border-[#DFD6C2] bg-[#FFFDF8]/95 px-4 py-2.5 text-xs shadow-sm">
                <div>
                  <p className="font-bold text-[#1E293B]">
                    {inspectedEvent.displayDate} · {inspectedEvent.title}
                  </p>
                  <p className="mt-0.5 leading-relaxed text-[#475569]">
                    {inspectedEvent.fact}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setInspectedEntry(null)}
                  aria-label="Close card fact"
                  className="cursor-pointer rounded-full p-1 text-[#94A3B8] hover:bg-[#F3ECE0] hover:text-[#1E293B]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* ================================================================= */}
      {/* BOTTOM CENTER: FEEDBACK & MYSTERY CARD STAGE                      */}
      {/* ================================================================= */}
      <section
        aria-label="Active Mystery Event Stage"
        className="relative z-20 mx-auto w-full max-w-2xl px-4 pb-6 pt-1 sm:pb-8"
      >
        {/* Correct Placement Emerald Toast */}
        <AnimatePresence>
          {correctToast && !pendingNote && (
            <motion.div
              key={`toast-${correctToast.id}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              transition={{ duration: 0.2 }}
              className="mx-auto mb-3 max-w-[480px] rounded-xl border border-[#16A34A]/35 bg-[#F0FDF4] px-4 py-2.5 shadow-sm"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#16A34A]" />
                  <div className="text-xs">
                    <p className="font-bold text-[#15803D]">
                      Correct (+1) · {correctToast.displayDate}
                    </p>
                    <p className="mt-0.5 leading-relaxed text-[#334155]">
                      {correctToast.fact}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onDismissCorrectToast}
                  aria-label="Dismiss feedback"
                  className="cursor-pointer rounded-full p-0.5 text-[#15803D]/70 hover:text-[#15803D]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence mode="wait">
          {pendingNote ? (
            /* Wrong Placement: Compact Dismissible Historical Note Card */
            <motion.div
              key={`note-${pendingNote.event.id}`}
              initial={{ opacity: 0, y: 14, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.97 }}
              transition={{ duration: 0.2 }}
              className="mx-auto w-full max-w-[460px] rounded-2xl border border-[#B91C1C]/35 bg-[#FFFDF8] p-5 shadow-[0_12px_30px_rgba(185,28,28,0.12)]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#B91C1C]/12 px-2.5 py-0.5 text-[11px] font-bold text-[#B91C1C]">
                  <AlertCircle className="h-3.5 w-3.5" />
                  Historical Note · −1 ♥
                </span>
                <span className="rounded-full bg-[#1E293B] px-2.5 py-0.5 text-[11px] font-bold text-[#FAF6EE]">
                  {pendingNote.event.displayDate}
                </span>
              </div>

              <h3 className="mt-2.5 text-base font-bold text-[#1E293B]">
                {pendingNote.event.title}
              </h3>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#475569]">
                {pendingNote.event.fact}
              </p>

              <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#EFE8D6] pt-3">
                <span className="text-[11px] font-medium text-[#64748B]">
                  Card placed in its true chronological slot above.
                </span>
                <button
                  type="button"
                  onClick={onDismissPendingNote}
                  className="shrink-0 cursor-pointer rounded-xl bg-[#1E293B] px-4 py-2 text-xs font-semibold text-[#FAF6EE] transition-colors hover:bg-[#334155]"
                >
                  {pendingNote.isRoundEnding ? 'View Results' : 'Continue'}
                </button>
              </div>
            </motion.div>
          ) : roundFinished ? (
            /* Round Complete Banner (when user inspects board after closing ResultModal) */
            <motion.div
              key="round-finished-banner"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="mx-auto flex max-w-[460px] flex-col items-center gap-3 rounded-2xl border border-[#DFD6C2] bg-[#FFFDF8] px-5 py-4 text-center shadow-sm"
            >
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#9A7412]">
                  {mode === 'daily'
                    ? `Daily Quest Complete · ${dateKey}`
                    : `Chapter ${chapter} Complete`}
                </p>
                <p className="mt-0.5 text-sm text-[#475569]">
                  Click any card on the timeline above to review its date and historical fact.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={onOpenResults}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1E293B] px-4 py-2 text-xs font-semibold text-[#FAF6EE] transition-colors hover:bg-[#334155]"
                >
                  <Trophy className="h-3.5 w-3.5 text-[#C59B27]" />
                  <span>Summary &amp; Research Code</span>
                </button>
                {mode === 'chapter' && (
                  <button
                    type="button"
                    onClick={onReplayChapter}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#DFD6C2] bg-[#FAF6EE] px-4 py-2 text-xs font-semibold text-[#1E293B] transition-colors hover:border-[#C59B27]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Replay Chapter</span>
                  </button>
                )}
              </div>
            </motion.div>
          ) : activeCard ? (
            <MysteryCard
              event={activeCard}
              disabled={!canPlace}
              onDragMove={handleDragMove}
              onDragFinish={handleDragFinish}
            />
          ) : null}
        </AnimatePresence>
      </section>
    </div>
  )
}
