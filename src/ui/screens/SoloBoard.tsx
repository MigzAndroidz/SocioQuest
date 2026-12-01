'use client'

import React, { useCallback, useEffect, useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  pointerWithin,
  TouchSensor,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type KeyboardCoordinateGetter,
} from '@dnd-kit/core'
import {
  BookOpen,
  Calendar,
  ChevronDown,
  Flame,
  Home,
  RotateCcw,
  Sparkles,
  Swords,
  Trophy,
  Users,
} from 'lucide-react'
import { CHAPTERS, type CardDifficulty, type ChapterId } from '../../data/cards.schema'
import { SOLO_MAX_LIVES } from '../../engine'
import { useGameStore } from '../../state/gameStore'
import { useLeaderboardStore } from '../../state/leaderboardStore'
import { describeSlotPosition } from '../../state/soloPersistence'
import { useThemeStore } from '../../state/themeStore'
import { ArchivalBackdrop } from '../components/ArchivalBackdrop'
import { BrandLogo } from '../components/BrandLogo'
import { EraRuler } from '../components/EraRuler'
import { HeaderUtilityMenu } from '../components/HeaderUtilityMenu'
import { Hearts } from '../components/Hearts'
import { MysteryStage } from '../components/MysteryStage'
import { ProfileMenu } from '../components/ProfileMenu'
import { InspectedCardBanner } from '../components/RevealPanel'
import { ScoreBar } from '../components/ScoreBar'
import { Timeline } from '../components/Timeline'

const HowToPlayModal = dynamic(
  () => import('../components/HowToPlayModal').then((mod) => mod.HowToPlayModal),
  { ssr: false }
)

const LeaderboardModal = dynamic(
  () =>
    import('../components/LeaderboardModal').then((mod) => mod.LeaderboardModal),
  { ssr: false }
)

const Result = dynamic(
  () => import('../components/Result').then((mod) => mod.Result),
  { ssr: false }
)

const timelineCollisionDetection: CollisionDetection = (args) => {
  const pointerCollisions = pointerWithin(args)
  if (pointerCollisions.length > 0) {
    return pointerCollisions
  }

  const activeCenterY =
    args.collisionRect.top + args.collisionRect.height / 2
  const nearbyDroppables = args.droppableContainers.filter((container) => {
    const rect = args.droppableRects.get(container.id)
    if (!rect) return false
    const slotCenterY = rect.top + rect.height / 2
    return Math.abs(activeCenterY - slotCenterY) <= 84
  })

  if (nearbyDroppables.length === 0) return []
  return closestCenter({ ...args, droppableContainers: nearbyDroppables })
}

const timelineKeyboardCoordinates: KeyboardCoordinateGetter = (
  event,
  { currentCoordinates, context }
) => {
  const { active, collisionRect, droppableRects } = context
  if (!active || !collisionRect) return undefined

  const slots = Array.from(droppableRects.entries())
    .filter(([id]) => String(id).startsWith('slot-'))
    .sort(([, a], [, b]) => a.left - b.left)

  if (slots.length === 0) return undefined

  const currentCenterX = currentCoordinates.x + collisionRect.width / 2
  const currentCenterY = currentCoordinates.y + collisionRect.height / 2

  let nearestIdx = 0
  let bestDist = Infinity
  slots.forEach(([, rect], idx) => {
    const cx = rect.left + rect.width / 2
    const cy = rect.top + rect.height / 2
    const d = Math.hypot(cx - currentCenterX, cy - currentCenterY)
    if (d < bestDist) {
      bestDist = d
      nearestIdx = idx
    }
  })

  const onTrackAlready =
    Math.abs(
      currentCenterY -
        (slots[nearestIdx][1].top + slots[nearestIdx][1].height / 2)
    ) < 70

  let targetIdx = nearestIdx
  if (!onTrackAlready) {
    if (
      event.key === 'ArrowUp' ||
      event.key === 'ArrowLeft' ||
      event.key === 'ArrowRight'
    ) {
      targetIdx = Math.floor(slots.length / 2)
    } else {
      return undefined
    }
  } else if (event.key === 'ArrowLeft') {
    targetIdx = Math.max(0, nearestIdx - 1)
  } else if (event.key === 'ArrowRight') {
    targetIdx = Math.min(slots.length - 1, nearestIdx + 1)
  } else {
    return undefined
  }

  event.preventDefault()
  const targetRect = slots[targetIdx][1]
  const targetCenterX = targetRect.left + targetRect.width / 2
  const targetCenterY = targetRect.top + targetRect.height / 2

  return {
    x: targetCenterX - collisionRect.width / 2,
    y: targetCenterY - collisionRect.height / 2,
  }
}

const DIFFICULTY_OPTIONS: Array<{
  value: CardDifficulty | null
  label: string
}> = [
  { value: null, label: 'All' },
  { value: 1, label: '1 · Core' },
  { value: 2, label: '2 · Std' },
  { value: 3, label: '3 · Deep' },
]

interface ChapterDropdownMenuProps {
  uiMode: 'daily' | 'chapter'
  chapter: ChapterId
  onSelectChapter: (chapter: ChapterId) => void
}

export const ChapterDropdownMenu: React.FC<ChapterDropdownMenuProps> = ({
  uiMode,
  chapter,
  onSelectChapter,
}) => (
  <div
    role="menu"
    className="absolute left-1/2 -translate-x-1/2 top-full z-40 mt-2 w-[calc(100vw-2rem)] max-w-sm rounded-2xl border border-[var(--sq-border-strong)] bg-[var(--sq-bg-surface)] p-1.5 shadow-xl sm:left-0 sm:translate-x-0"
  >
    <p className="px-3 py-1.5 text-[10.5px] font-bold uppercase tracking-wider text-[var(--sq-accent-gold)]">
      Chapter Study Mode (Ch. 1–4)
    </p>
    {CHAPTERS.map((item) => {
      const isActive = uiMode === 'chapter' && chapter === item.chapter
      return (
        <button
          key={item.chapter}
          type="button"
          role="menuitem"
          onClick={() => onSelectChapter(item.chapter)}
          className={`flex min-h-[44px] w-full cursor-pointer items-start justify-between gap-2 rounded-xl px-3 py-2 text-left transition-colors ${
            isActive
              ? 'bg-[var(--sq-accent-crimson)]/12 text-[var(--sq-ink-primary)]'
              : 'hover:bg-[var(--sq-bg-elevated)] text-[var(--sq-ink-primary)]'
          }`}
        >
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span
                className={`text-xs font-bold ${
                  isActive
                    ? 'text-[var(--sq-accent-crimson)]'
                    : 'text-[var(--sq-accent-gold)]'
                }`}
              >
                Ch. {item.chapter}
              </span>
              <span className="text-[11px] font-medium text-[var(--sq-ink-muted)]">
                {item.eraSpan}
              </span>
            </div>
            <p className="text-xs font-semibold leading-snug text-[var(--sq-ink-primary)]">
              {item.title}
            </p>
          </div>
          {isActive && (
            <span className="mt-0.5 shrink-0 rounded-full bg-[var(--sq-accent-crimson)] px-2 py-0.5 text-[10px] font-bold text-white">
              Active
            </span>
          )}
        </button>
      )
    })}
  </div>
)

export const SoloBoard: React.FC = () => {
  const {
    initialized,
    dateKey,
    uiMode,
    chapter,
    difficultyFilter,
    game,
    elapsedSeconds,
    newlyPlacedCardId,
    correctToastCard,
    pendingNote,
    inspectedCard,
    roundFinished,
    showHowToPlay,
    showResults,
    dailyStats,
    announcement,
    initClient,
    selectDailyMode,
    selectChapterMode,
    setDifficultyFilter,
    replayChapter,
    placeCardAtSlot,
    dismissPendingNote,
    dismissCorrectToast,
    inspectCard,
    tickTimer,
    setShowHowToPlay,
    setShowResults,
    setAnnouncement,
  } = useGameStore()

  const { theme, hydrateTheme, toggleTheme } = useThemeStore()
  const openLeaderboard = useLeaderboardStore((s) => s.openModal)
  const hydrateLeaderboard = useLeaderboardStore((s) => s.hydrateLocal)

  const [chapterMenuOpen, setChapterMenuOpen] = useState(false)
  const [keyboardSlotIndex, setKeyboardSlotIndex] = useState<number | null>(null)
  const chapterMenuRef = useRef<HTMLDivElement | null>(null)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 120, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: timelineKeyboardCoordinates })
  )

  useEffect(() => {
    hydrateTheme()
    hydrateLeaderboard()
    initClient()
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search)
      const modeParam = params.get('mode')
      const chParam = Number(params.get('chapter'))
      if (chParam >= 1 && chParam <= 4) {
        selectChapterMode(chParam as ChapterId)
      } else if (modeParam === 'daily') {
        selectDailyMode()
      }
    }
  }, [hydrateLeaderboard, hydrateTheme, initClient, selectChapterMode, selectDailyMode])

  useEffect(() => {
    if (!initialized) return
    const id = window.setInterval(() => {
      tickTimer()
    }, 1000)
    return () => window.clearInterval(id)
  }, [initialized, tickTimer])

  useEffect(() => {
    if (!chapterMenuOpen) return
    const handleOutside = (e: PointerEvent) => {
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
    window.addEventListener('pointerdown', handleOutside)
    window.addEventListener('keydown', handleEsc)
    return () => {
      window.removeEventListener('pointerdown', handleOutside)
      window.removeEventListener('keydown', handleEsc)
    }
  }, [chapterMenuOpen])

  const canPlace = Boolean(game.activeCard && !pendingNote && !roundFinished)

  const handlePlaceAtSlot = useCallback(
    (slotIndex: number) => {
      setKeyboardSlotIndex(null)
      placeCardAtSlot(slotIndex)
    },
    [placeCardAtSlot]
  )

  // Keyboard slot-picker navigation (ArrowLeft / ArrowRight / Enter / Escape)
  useEffect(() => {
    if (keyboardSlotIndex === null || !canPlace) return

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault()
        const next = Math.max(0, keyboardSlotIndex - 1)
        setKeyboardSlotIndex(next)
        setAnnouncement(describeSlotPosition(game.timeline, next))
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        const next = Math.min(game.timeline.length, keyboardSlotIndex + 1)
        setKeyboardSlotIndex(next)
        setAnnouncement(describeSlotPosition(game.timeline, next))
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        handlePlaceAtSlot(keyboardSlotIndex)
      } else if (e.key === 'Escape') {
        e.preventDefault()
        setKeyboardSlotIndex(null)
        setAnnouncement('Cancelled keyboard slot selection.')
      }
    }

    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [
    canPlace,
    game.timeline,
    handlePlaceAtSlot,
    keyboardSlotIndex,
    setAnnouncement,
  ])

  const handleToggleKeyboardPicker = () => {
    if (!canPlace) return
    if (keyboardSlotIndex !== null) {
      setKeyboardSlotIndex(null)
      setAnnouncement('Cancelled keyboard slot selection.')
      return
    }
    const mid = Math.floor(game.timeline.length / 2)
    setKeyboardSlotIndex(mid)
    setAnnouncement(
      `Keyboard slot mode active: ${describeSlotPosition(
        game.timeline,
        mid
      )}. Use Left and Right arrows, then press Enter.`
    )
  }

  const handleDragEnd = (event: DragEndEvent) => {
    if (!canPlace || !event.over) return
    const slotData = event.over.data.current as { slotIndex?: number } | undefined
    if (typeof slotData?.slotIndex === 'number') {
      handlePlaceAtSlot(slotData.slotIndex)
    }
  }

  const activeChapterMeta = CHAPTERS.find((c) => c.chapter === chapter)
  const placedMysteryCount = game.guessHistory.length
  const correctCount = game.guessHistory.filter(Boolean).length

  return (
    <div className="relative box-border min-h-dvh w-full max-w-full overflow-x-clip pt-[env(safe-area-inset-top)]">
      <ArchivalBackdrop />

      {/* Screen-reader live region announcing placement & keyboard slot changes */}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {announcement}
      </div>

      {!initialized ? (
        <div className="relative z-10 min-h-dvh" />
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={timelineCollisionDetection}
          onDragEnd={handleDragEnd}
        >
          <div className="sq-board-column relative z-10 flex min-h-dvh flex-col justify-between">
            {/* =============================================================== */}
            {/* TOP MINIMAL HUD (MAX 2 ROWS)                                    */}
            {/* =============================================================== */}
            <header className="relative sm:sticky sm:top-0 z-30 border-b border-[var(--sq-border-subtle)] bg-[var(--sq-bg-canvas)]/92 backdrop-blur-md">
              <div className="mx-auto flex max-w-6xl flex-col gap-2 sq-page-x py-2">
                {/* Row 1: Brand + Home / Menu + Sign In + Utility Menu */}
                <div
                  data-testid="gameplay-header-row-1"
                  className="flex min-w-0 items-center justify-between gap-1.5 sm:gap-2"
                >
                  <BrandLogo onClick={() => selectDailyMode()} />

                  <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                    <Link
                      href="/"
                      aria-label="Home / Menu"
                      className="min-h-[44px] inline-flex items-center gap-1 rounded-full border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] px-2 sm:px-3 py-1 text-[11px] sm:text-xs font-semibold whitespace-nowrap text-[var(--sq-ink-primary)] shadow-2xs transition-colors hover:border-[var(--sq-accent-gold)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-accent-gold)]"
                    >
                      <Home className="h-3.5 w-3.5 shrink-0 text-[var(--sq-accent-crimson)]" aria-hidden="true" />
                      <span className="sm:hidden">Home</span>
                      <span className="hidden sm:inline">Home / Menu</span>
                    </Link>

                    <ProfileMenu onSelectChapter={(ch) => selectChapterMode(ch)} />

                    <HeaderUtilityMenu
                      theme={theme}
                      onToggleTheme={toggleTheme}
                      onOpenLeaderboard={() =>
                        openLeaderboard({
                          mode: uiMode === 'daily' ? 'daily' : 'chapter',
                          chapter: uiMode === 'chapter' ? chapter : 'all',
                        })
                      }
                      onOpenHowToPlay={() => setShowHowToPlay(true)}
                    />
                  </div>
                </div>

                {/* Row 2: Mode/Chapter Switcher + Hearts + ScoreBar */}
                <div
                  data-testid="gameplay-header-row-2"
                  className="relative flex min-w-0 max-w-full flex-wrap items-center justify-between gap-2"
                >
                  <div
                    className="inline-flex max-w-full items-center rounded-full border border-[var(--sq-border-strong)] bg-[var(--sq-bg-elevated)] p-0.5 shadow-2xs"
                    role="group"
                    aria-label="Game Mode Selector"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setChapterMenuOpen(false)
                        setKeyboardSlotIndex(null)
                        selectDailyMode()
                      }}
                      className={`min-h-[44px] inline-flex cursor-pointer items-center gap-1 rounded-full px-2 sm:px-3 py-1 text-[11px] sm:text-xs font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-accent-gold)] ${
                        uiMode === 'daily'
                          ? 'bg-[var(--sq-ink-primary)] text-[var(--sq-bg-canvas)] shadow-xs'
                          : 'text-[var(--sq-ink-secondary)] hover:text-[var(--sq-ink-primary)]'
                      }`}
                    >
                      <Calendar
                        className="hidden sm:inline h-3.5 w-3.5 shrink-0 text-[var(--sq-accent-gold)]"
                        aria-hidden="true"
                      />
                      <span className="sm:hidden">Daily</span>
                      <span className="hidden sm:inline">Daily Quest</span>
                    </button>

                    <div className="sm:relative" ref={chapterMenuRef}>
                      <button
                        type="button"
                        onClick={() => setChapterMenuOpen((prev) => !prev)}
                        aria-expanded={chapterMenuOpen}
                        aria-haspopup="menu"
                        className={`min-h-[44px] inline-flex cursor-pointer items-center gap-0.5 rounded-full px-2 sm:gap-1 sm:px-3 py-1 text-[11px] sm:text-xs font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-accent-gold)] ${
                          uiMode === 'chapter'
                            ? 'bg-[var(--sq-accent-crimson)] text-white shadow-xs'
                            : 'text-[var(--sq-ink-secondary)] hover:text-[var(--sq-ink-primary)]'
                        }`}
                      >
                        <BookOpen className="hidden sm:inline h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          {uiMode === 'chapter'
                            ? `Ch. ${chapter}`
                            : 'Chapters'}
                        </span>
                        <ChevronDown
                          className={`h-3 w-3 shrink-0 transition-transform ${
                            chapterMenuOpen ? 'rotate-180' : ''
                          }`}
                          aria-hidden="true"
                        />
                      </button>

                      {chapterMenuOpen && (
                        <ChapterDropdownMenu
                          uiMode={uiMode}
                          chapter={chapter}
                          onSelectChapter={(ch) => {
                            setChapterMenuOpen(false)
                            setKeyboardSlotIndex(null)
                            selectChapterMode(ch)
                          }}
                        />
                      )}
                    </div>

                    <Link
                      href="/vs-ai"
                      className="min-h-[44px] inline-flex items-center gap-1 rounded-full px-2 sm:px-3 py-1 text-[11px] sm:text-xs font-semibold whitespace-nowrap text-[var(--sq-ink-secondary)] transition-colors hover:text-[var(--sq-ink-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-accent-gold)]"
                    >
                      <Swords
                        className="hidden sm:inline h-3.5 w-3.5 shrink-0 text-[var(--sq-accent-crimson)]"
                        aria-hidden="true"
                      />
                      <span>Vs AI</span>
                    </Link>

                    <Link
                      href="/multiplayer"
                      className="min-h-[44px] inline-flex items-center gap-1 rounded-full px-2 sm:px-3 py-1 text-[11px] sm:text-xs font-semibold whitespace-nowrap text-[var(--sq-ink-secondary)] transition-colors hover:text-[var(--sq-ink-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-accent-gold)]"
                    >
                      <Users
                        className="hidden sm:inline h-3.5 w-3.5 shrink-0 text-[var(--sq-accent-gold)]"
                        aria-hidden="true"
                      />
                      <span>Race</span>
                    </Link>
                  </div>

                  <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                    <Hearts
                      lives={game.lives ?? SOLO_MAX_LIVES}
                      maxLives={game.maxLives ?? SOLO_MAX_LIVES}
                    />

                    <ScoreBar
                      placedCount={placedMysteryCount}
                      totalCount={game.totalMysteryCards}
                      correctCount={correctCount}
                      elapsedSeconds={elapsedSeconds}
                      streak={game.players[0]?.streak ?? 0}
                    />

                    {roundFinished && (
                      <button
                        type="button"
                        onClick={() => setShowResults(true)}
                        aria-label="Open round results"
                        className="hidden sm:inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1 rounded-full bg-[var(--sq-accent-gold)] px-3 py-1 text-xs font-bold text-[var(--sq-accent-gold-ink)] shadow-xs transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-accent-gold)]"
                      >
                        <Trophy className="h-4 w-4" aria-hidden="true" />
                        <span>Results</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </header>

            {/* =============================================================== */}
            {/* CENTER STAGE: HORIZONTAL TIMELINE TRACK & ERA RULER             */}
            {/* =============================================================== */}
            <main className="flex min-w-0 flex-1 flex-col justify-center py-2 sm:py-4">
              {/* Mode / Chapter Subtitle + Difficulty Filter */}
              <div className="mx-auto mb-2 flex w-full min-w-0 max-w-6xl flex-wrap items-center justify-between gap-2 sq-page-x">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--sq-ink-muted)]">
                  {uiMode === 'daily' ? (
                    <>
                      <span className="inline-flex items-center gap-1 font-semibold text-[var(--sq-ink-primary)]">
                        <Sparkles
                          className="h-3.5 w-3.5 text-[var(--sq-accent-gold)]"
                          aria-hidden="true"
                        />
                        Daily Puzzle
                      </span>
                      <span>·</span>
                      <span>{dateKey}</span>
                      {dailyStats.currentStreak > 0 && (
                        <>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1 font-semibold text-[var(--sq-accent-gold)]">
                            <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                            {dailyStats.currentStreak}d streak
                          </span>
                        </>
                      )}
                    </>
                  ) : (
                    <>
                      <span className="font-semibold text-[var(--sq-accent-crimson)]">
                        Chapter {chapter} ({activeChapterMeta?.eraSpan})
                      </span>
                      <span className="hidden sm:inline">·</span>
                      <span className="hidden sm:inline font-medium text-[var(--sq-ink-primary)]">
                        {activeChapterMeta?.title}
                      </span>
                    </>
                  )}
                  {roundFinished && (
                    <button
                      type="button"
                      onClick={() => setShowResults(true)}
                      className="sm:hidden min-h-[44px] inline-flex cursor-pointer items-center gap-1 rounded-full bg-[var(--sq-accent-gold)] px-3 py-1 text-[11px] font-bold text-[var(--sq-accent-gold-ink)] shadow-xs"
                    >
                      <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Results</span>
                    </button>
                  )}
                </div>

                {uiMode === 'chapter' && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <div
                      className="inline-flex max-w-full flex-wrap items-center rounded-2xl sm:rounded-full border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-elevated)] p-0.5"
                      role="group"
                      aria-label="Chapter difficulty filter"
                    >
                      {DIFFICULTY_OPTIONS.map((opt) => {
                        const active = difficultyFilter === opt.value
                        return (
                          <button
                            key={opt.label}
                            type="button"
                            onClick={() => {
                              setKeyboardSlotIndex(null)
                              setDifficultyFilter(opt.value)
                            }}
                            className={`min-h-[44px] cursor-pointer rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition-colors ${
                              active
                                ? 'bg-[var(--sq-ink-primary)] text-[var(--sq-bg-canvas)]'
                                : 'text-[var(--sq-ink-secondary)] hover:text-[var(--sq-ink-primary)]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        )
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setKeyboardSlotIndex(null)
                        replayChapter()
                      }}
                      title="Restart Chapter"
                      className="min-h-[44px] inline-flex cursor-pointer items-center gap-1 rounded-full border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] px-3 py-1 text-[11px] font-semibold text-[var(--sq-ink-secondary)] transition-colors hover:border-[var(--sq-accent-gold)] hover:text-[var(--sq-ink-primary)]"
                    >
                      <RotateCcw className="h-3 w-3" aria-hidden="true" />
                      <span>Restart</span>
                    </button>
                  </div>
                )}
              </div>

              <Timeline
                timeline={game.timeline}
                canPlace={canPlace}
                newlyPlacedCardId={newlyPlacedCardId}
                inspectedCardId={inspectedCard?.id ?? null}
                keyboardSlotIndex={keyboardSlotIndex}
                correctToastText="+1 Correct"
                missedToastText="-1 ♥"
                onPlaceAtSlot={handlePlaceAtSlot}
                onSelectCard={(card) => inspectCard(card)}
              />

              <EraRuler
                timeline={game.timeline}
                chapter={game.chapter}
                uiMode={uiMode}
              />

              <InspectedCardBanner
                card={pendingNote ? null : inspectedCard}
                onClose={() => inspectCard(null)}
              />
            </main>

            {/* =============================================================== */}
            {/* BOTTOM CENTER: MYSTERY CARD STAGE & REVEAL FEEDBACK             */}
            {/* =============================================================== */}
            <MysteryStage
              uiMode={uiMode}
              chapter={chapter}
              dateKey={dateKey}
              activeCard={game.activeCard}
              correctToastCard={correctToastCard}
              pendingNote={pendingNote}
              roundFinished={roundFinished}
              keyboardActive={keyboardSlotIndex !== null}
              onToggleKeyboardPicker={handleToggleKeyboardPicker}
              onDismissCorrectToast={dismissCorrectToast}
              onDismissPendingNote={dismissPendingNote}
              onOpenResults={() => setShowResults(true)}
              onReplayChapter={replayChapter}
            />
          </div>
        </DndContext>
      )}

      <HowToPlayModal
        open={showHowToPlay}
        onClose={() => setShowHowToPlay(false)}
      />

      <LeaderboardModal />

      <Result
        open={showResults}
        uiMode={uiMode}
        chapter={chapter}
        dateKey={dateKey}
        timeline={game.timeline}
        guessHistory={game.guessHistory}
        livesRemaining={game.lives ?? SOLO_MAX_LIVES}
        elapsedSeconds={elapsedSeconds}
        totalMysteryCards={game.totalMysteryCards}
        dailyStats={dailyStats}
        onClose={() => setShowResults(false)}
        onReplayChapter={replayChapter}
      />
    </div>
  )
}
