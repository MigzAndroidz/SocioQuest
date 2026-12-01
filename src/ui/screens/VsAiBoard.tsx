'use client'

import React, { useCallback, useEffect, useState } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  AlertCircle,
  Award,
  BookOpen,
  Bot,
  Calendar,
  CheckCircle2,
  Flame,
  Home,
  RotateCcw,
  SlidersHorizontal,
  Swords,
  Timer,
  Trophy,
  User,
  Users,
  X,
} from 'lucide-react'
import { CHAPTERS, type ChapterId } from '../../data/cards.schema'
import {
  computePlayerAccuracy,
  rankRacePlayers,
  type AiSkill,
  type TimelineEntry,
} from '../../engine'
import { useLeaderboardStore } from '../../state/leaderboardStore'
import { describeSlotPosition, formatShortDate } from '../../state/soloPersistence'
import { useThemeStore } from '../../state/themeStore'
import { useVersusAiStore } from '../../state/versusAiStore'
import { ArchivalBackdrop } from '../components/ArchivalBackdrop'
import { BrandLogo } from '../components/BrandLogo'
import { DraggableMysteryCard } from '../components/Card'
import {
  timelineCollisionDetection,
  timelineKeyboardCoordinates,
} from '../components/dndTimelineHelpers'
import { EraRuler } from '../components/EraRuler'
import { Hand } from '../components/Hand'
import { HeaderUtilityMenu } from '../components/HeaderUtilityMenu'
import { Modal } from '../components/Modal'
import { ProfileMenu } from '../components/ProfileMenu'
import { InspectedCardBanner } from '../components/RevealPanel'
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

const SKILL_OPTIONS: Array<{ value: AiSkill; label: string; tag: string }> = [
  { value: 'easy', label: 'Easy', tag: 'Katipunero Bot' },
  { value: 'medium', label: 'Medium', tag: 'Ilustrado Scholar' },
  { value: 'hard', label: 'Hard', tag: 'Archivist Supremo' },
]

function formatMs(ms: number): string {
  const secs = (ms / 1000).toFixed(1)
  return `${secs}s`
}

export const VsAiBoard: React.FC = () => {
  const reducedMotion = useReducedMotion()
  const {
    initialized,
    aiSkill,
    chapterFilter,
    game,
    selectedCardId,
    aiThinking,
    newlyPlacedCardId,
    lastFeedback,
    inspectedCard,
    showResults,
    showHowToPlay,
    announcement,
    initMatch,
    setAiSkill,
    setChapterFilter,
    selectCard,
    placeSelectedCardAtSlot,
    inspectCard,
    setShowResults,
    setShowHowToPlay,
    setAnnouncement,
  } = useVersusAiStore()

  const { theme, hydrateTheme, toggleTheme } = useThemeStore()
  const openLeaderboard = useLeaderboardStore((s) => s.openModal)
  const hydrateLeaderboard = useLeaderboardStore((s) => s.hydrateLocal)
  const [keyboardSlotIndex, setKeyboardSlotIndex] = useState<number | null>(null)
  const [configExpanded, setConfigExpanded] = useState(false)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 120, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: timelineKeyboardCoordinates })
  )

  useEffect(() => {
    hydrateTheme()
    hydrateLeaderboard()
    if (!initialized) {
      initMatch()
    }
  }, [hydrateLeaderboard, hydrateTheme, initMatch, initialized])

  const human = game.players[0]
  const ai = game.players[1]
  const isHumanTurn =
    game.status === 'playing' && game.currentTurnIndex === 0 && !aiThinking
  const activeCard =
    human?.hand.find((c) => c.id === selectedCardId) ?? human?.hand[0] ?? null
  const canPlace = Boolean(isHumanTurn && activeCard)

  const handlePlaceAtSlot = useCallback(
    (slotIndex: number) => {
      setKeyboardSlotIndex(null)
      placeSelectedCardAtSlot(slotIndex)
    },
    [placeSelectedCardAtSlot]
  )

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

  const getOwnerLabel = useCallback(
    (entry: TimelineEntry) => {
      if (entry.isSeed) return undefined
      return entry.placedByPlayerId === 'player-1' ? 'You' : 'AI'
    },
    []
  )

  const standings = rankRacePlayers(game.players)
  const humanWon = game.winnerId === human?.id
  const hasMatchStarted =
    game.turnNumber > 1 ||
    game.timeline.length > 1 ||
    game.status === 'finished'
  const showSelectors = !hasMatchStarted || configExpanded
  const activeSkillMeta =
    SKILL_OPTIONS.find((opt) => opt.value === aiSkill) ?? SKILL_OPTIONS[1]
  const activeChapterMeta = chapterFilter
    ? CHAPTERS.find((c) => c.chapter === chapterFilter)
    : null

  const handleStartNewRace = useCallback(() => {
    setConfigExpanded(false)
    initMatch()
  }, [initMatch])

  return (
    <div className="relative box-border min-h-dvh w-full max-w-full overflow-x-clip pt-[env(safe-area-inset-top)]">
      <ArchivalBackdrop />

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
            {/* ============================================================= */}
            {/* TOP MINIMAL HUD (MAX 2 ROWS)                                  */}
            {/* ============================================================= */}
            <header className="relative sm:sticky sm:top-0 z-30 border-b border-[var(--sq-border-subtle)] bg-[var(--sq-bg-canvas)]/92 backdrop-blur-md">
              <div className="mx-auto flex max-w-6xl flex-col gap-2 sq-page-x py-2 lg:flex-row lg:items-center lg:justify-between">
                {/* Row 1: Brand + Home / Menu + Sign In + Utility Menu */}
                <div
                  data-testid="gameplay-header-row-1"
                  className="flex items-center justify-between gap-1.5 sm:gap-2 lg:flex-1"
                >
                  <BrandLogo subtitle="2-Player AI Race" />

                  <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                    <Link
                      href="/"
                      aria-label="Home / Menu"
                      className="min-h-[44px] inline-flex items-center gap-1 rounded-full border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] px-2 sm:px-3 py-1 text-[11px] sm:text-xs font-semibold whitespace-nowrap text-[var(--sq-ink-primary)] shadow-2xs transition-colors hover:border-[var(--sq-accent-gold)]"
                    >
                      <Home className="h-3.5 w-3.5 shrink-0 text-[var(--sq-accent-crimson)]" aria-hidden="true" />
                      <span className="sm:hidden">Home</span>
                      <span className="hidden sm:inline">Home / Menu</span>
                    </Link>

                    <ProfileMenu />

                    <HeaderUtilityMenu
                      theme={theme}
                      onToggleTheme={toggleTheme}
                      onOpenLeaderboard={() =>
                        openLeaderboard({ mode: 'versus-ai' })
                      }
                      onOpenHowToPlay={() => setShowHowToPlay(true)}
                    />
                  </div>
                </div>

                {/* Row 2: Play Modes + New Race + Optional Results */}
                <div
                  data-testid="gameplay-header-row-2"
                  className="flex min-w-0 max-w-full flex-wrap items-center justify-between gap-2"
                >
                  <nav
                    aria-label="Play Modes"
                    className="inline-flex max-w-full items-center rounded-full border border-[var(--sq-border-strong)] bg-[var(--sq-bg-elevated)] p-0.5 shadow-2xs"
                  >
                    <Link
                      href="/play"
                      className="min-h-[44px] inline-flex items-center gap-1 rounded-full px-2 sm:px-3 py-1 text-[11px] sm:text-xs font-semibold whitespace-nowrap text-[var(--sq-ink-secondary)] transition-colors hover:text-[var(--sq-ink-primary)]"
                    >
                      <Calendar
                        className="h-3.5 w-3.5 shrink-0 text-[var(--sq-accent-gold)]"
                        aria-hidden="true"
                      />
                      <span className="sm:hidden">Solo</span>
                      <span className="hidden sm:inline">Daily / Chapters</span>
                    </Link>
                    <span className="min-h-[44px] inline-flex items-center gap-1 rounded-full bg-[var(--sq-ink-primary)] px-2 sm:px-3 py-1 text-[11px] sm:text-xs font-semibold whitespace-nowrap text-[var(--sq-bg-canvas)] shadow-xs">
                      <Swords
                        className="h-3.5 w-3.5 shrink-0 text-[var(--sq-accent-gold)]"
                        aria-hidden="true"
                      />
                      <span>Vs AI</span>
                    </span>
                    <Link
                      href="/multiplayer"
                      className="min-h-[44px] inline-flex items-center gap-1 rounded-full px-2 sm:px-3 py-1 text-[11px] sm:text-xs font-semibold whitespace-nowrap text-[var(--sq-ink-secondary)] transition-colors hover:text-[var(--sq-ink-primary)]"
                    >
                      <Users
                        className="h-3.5 w-3.5 shrink-0 text-[var(--sq-accent-gold)]"
                        aria-hidden="true"
                      />
                      <span>Race</span>
                    </Link>
                  </nav>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {game.status === 'finished' && (
                      <button
                        type="button"
                        onClick={() => setShowResults(true)}
                        aria-label="Open match results"
                        className="min-h-[44px] min-w-[44px] inline-flex cursor-pointer items-center justify-center gap-1 rounded-full bg-[var(--sq-accent-gold)] px-2.5 sm:px-3 py-1 text-xs font-bold text-[var(--sq-accent-gold-ink)] shadow-xs hover:opacity-90"
                      >
                        <Trophy className="h-4 w-4" aria-hidden="true" />
                        <span className="hidden sm:inline">Results</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={handleStartNewRace}
                      className="min-h-[44px] inline-flex cursor-pointer items-center gap-1 rounded-full border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] px-2.5 sm:px-3 py-1 text-[11px] sm:text-xs font-semibold whitespace-nowrap text-[var(--sq-ink-primary)] shadow-2xs transition-colors hover:border-[var(--sq-accent-gold)]"
                    >
                      <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>New Race</span>
                    </button>
                  </div>
                </div>
              </div>
            </header>

            {/* ============================================================= */}
            {/* RACE CONFIG BAR & 2-PLAYER HAND RACE SCOREBOARD               */}
            {/* ============================================================= */}
            <div className="mx-auto mt-3 w-full min-w-0 max-w-6xl space-y-3 sq-page-x">
              {showSelectors ? (
                <>
                  {/* AI Difficulty + Chapter Filter Strip */}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div
                      className="inline-flex flex-wrap items-center rounded-full border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-elevated)] p-0.5"
                      role="group"
                      aria-label="AI Difficulty"
                    >
                      {SKILL_OPTIONS.map((opt) => {
                        const active = aiSkill === opt.value
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => {
                              setConfigExpanded(false)
                              setAiSkill(opt.value)
                            }}
                            className={`min-h-[44px] cursor-pointer rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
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

                    <div className="flex flex-wrap items-center gap-1.5">
                      <div
                        className="inline-flex flex-wrap items-center rounded-full border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-elevated)] p-0.5"
                        role="group"
                        aria-label="Chapter Deck Scope"
                      >
                        {CHAPTERS.map((ch) => {
                          const active = chapterFilter === ch.chapter
                          return (
                            <button
                              key={ch.chapter}
                              type="button"
                              onClick={() => {
                                setConfigExpanded(false)
                                setChapterFilter(ch.chapter as ChapterId)
                              }}
                              title={`Chapter ${ch.chapter}: ${ch.title} (${ch.eraSpan})`}
                              className={`min-h-[44px] cursor-pointer rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                                active
                                  ? 'bg-[var(--sq-accent-crimson)] text-white shadow-xs'
                                  : 'text-[var(--sq-ink-secondary)] hover:text-[var(--sq-ink-primary)]'
                              }`}
                            >
                              Ch. {ch.chapter}
                            </button>
                          )
                        })}
                        <button
                          type="button"
                          onClick={() => {
                            setConfigExpanded(false)
                            setChapterFilter(null)
                          }}
                          title="Quick Blitz: 12 curated cards across all 4 chapters"
                              className={`min-h-[44px] cursor-pointer rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                            chapterFilter === null
                              ? 'bg-[var(--sq-accent-crimson)] text-white shadow-xs'
                              : 'text-[var(--sq-ink-secondary)] hover:text-[var(--sq-ink-primary)]'
                          }`}
                        >
                          Quick Blitz
                        </button>
                      </div>

                      {hasMatchStarted && (
                        <button
                          type="button"
                          onClick={() => setConfigExpanded(false)}
                          className="min-h-[44px] cursor-pointer rounded-full border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] px-3 py-1 text-[11px] font-semibold text-[var(--sq-ink-secondary)] hover:border-[var(--sq-accent-gold)]"
                        >
                          Done
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Active Chapter / Mode Description Banner */}
                  <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-[var(--sq-ink-muted)]">
                    <p className="min-w-0 leading-snug">
                      {activeChapterMeta ? (
                        <>
                          <span className="font-bold text-[var(--sq-accent-crimson)]">
                            Chapter {chapterFilter}: {activeChapterMeta.title}
                          </span>{' '}
                          ({activeChapterMeta.eraSpan}) · 4-card Race
                        </>
                      ) : (
                        <>
                          <span className="font-bold text-[var(--sq-accent-gold)]">
                            Quick Blitz (12 Cards)
                          </span>{' '}
                          · 1869–1901 · 4-card Race
                        </>
                      )}
                    </p>
                    <span className="shrink-0 font-medium text-[11px] text-[var(--sq-ink-muted)]">
                      {game.drawPile.length} penalty left
                    </span>
                  </div>
                </>
              ) : (
                /* Compact 1-row summary bar once match starts */
                <div
                  data-testid="vsai-config-summary"
                  className="flex items-center justify-between gap-2 rounded-xl border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)]/90 px-3 py-1 text-xs shadow-2xs"
                >
                  <div className="flex min-w-0 items-center gap-1.5 truncate text-[11px] sm:text-xs">
                    <span className="font-bold text-[var(--sq-ink-primary)]">
                      {activeSkillMeta.label}
                    </span>
                    <span className="text-[var(--sq-border-strong)]">·</span>
                    <span className="truncate font-semibold text-[var(--sq-accent-crimson)]">
                      {activeChapterMeta
                        ? `Ch. ${chapterFilter} (${activeChapterMeta.eraSpan})`
                        : 'Quick Blitz'}
                    </span>
                    <span className="text-[var(--sq-border-strong)]">·</span>
                    <span className="shrink-0 text-[var(--sq-ink-muted)] tabular-nums">
                      {game.drawPile.length} penalty
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setConfigExpanded(true)}
                    className="min-h-[44px] inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-elevated)] px-3 py-1 text-[11px] font-semibold text-[var(--sq-ink-primary)] transition-colors hover:border-[var(--sq-accent-gold)]"
                  >
                    <SlidersHorizontal className="h-3 w-3 text-[var(--sq-accent-gold)]" aria-hidden="true" />
                    <span>Change</span>
                  </button>
                </div>
              )}

              {/* 2-Player Side-by-Side Scoreboard */}
              <div className="mx-auto grid w-full max-w-3xl grid-cols-2 gap-2">
                {/* Human Player Card */}
                <div
                  className={`flex min-w-0 items-center justify-between gap-2 rounded-xl border p-2.5 sm:px-3.5 sm:py-2.5 transition-all ${
                    (human?.streak ?? 0) >= 2
                      ? 'border-[var(--sq-accent-emerald)]/70 bg-[var(--sq-bg-surface)] ring-2 ring-[var(--sq-accent-emerald)]/30 shadow-[0_0_16px_rgba(22,163,74,0.24)]'
                      : isHumanTurn
                        ? 'border-[var(--sq-accent-gold)] bg-[var(--sq-bg-surface)] ring-2 ring-[var(--sq-accent-gold)]/25 shadow-xs'
                        : 'border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)]/80'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-full bg-[var(--sq-ink-primary)] text-[var(--sq-bg-canvas)]">
                      <User className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1">
                        <span className="truncate text-xs font-bold text-[var(--sq-ink-primary)]">
                          {human?.name ?? 'You'}
                        </span>
                        {(human?.streak ?? 0) >= 2 && (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-[var(--sq-accent-emerald)]/15 px-1.5 py-0.5 text-[9.5px] font-bold text-[var(--sq-accent-emerald)]">
                            <Flame className="h-2.5 w-2.5" aria-hidden="true" />
                            {human?.streak}x
                          </span>
                        )}
                        {isHumanTurn && (
                          <span className="rounded-full bg-[var(--sq-accent-gold)] px-1.5 py-0.5 text-[9.5px] font-bold text-[var(--sq-accent-gold-ink)]">
                            Turn
                          </span>
                        )}
                      </div>
                      <p className="text-[10.5px] sm:text-[11px] leading-snug text-[var(--sq-ink-muted)] tabular-nums">
                        {human?.score ?? 0} ok · {human?.mistakes ?? 0} miss ·{' '}
                        <Timer className="hidden sm:inline h-3 w-3" aria-hidden="true" />
                        <span className="hidden sm:inline"> {formatMs(human?.totalTimeMs ?? 0)}</span>
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="text-sm sm:text-base font-extrabold tabular-nums text-[var(--sq-ink-primary)]">
                      {human?.hand.length ?? 0}
                    </span>
                    <p className="text-[9.5px] sm:text-[10px] font-semibold uppercase tracking-wider text-[var(--sq-ink-muted)]">
                      left
                    </p>
                  </div>
                </div>

                {/* AI Opponent Card */}
                <div
                  className={`flex min-w-0 items-center justify-between gap-2 rounded-xl border p-2.5 sm:px-3.5 sm:py-2.5 transition-all ${
                    aiThinking
                      ? 'border-[var(--sq-accent-crimson)] bg-[var(--sq-bg-surface)] ring-2 ring-[var(--sq-accent-crimson)]/25 shadow-xs'
                      : 'border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)]/80'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-full bg-[var(--sq-accent-crimson)] text-white">
                      <Bot className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1">
                        <span className="truncate text-xs font-bold text-[var(--sq-ink-primary)]">
                          {ai?.name ?? 'AI Opponent'}
                        </span>
                        {aiThinking && (
                          <span className="rounded-full bg-[var(--sq-accent-crimson)] px-1.5 py-0.5 text-[9.5px] font-bold text-white animate-pulse">
                            Thinking…
                          </span>
                        )}
                      </div>
                      <p className="text-[10.5px] sm:text-[11px] leading-snug text-[var(--sq-ink-muted)] tabular-nums">
                        {ai?.score ?? 0} ok · {ai?.mistakes ?? 0} miss ·{' '}
                        <Timer className="hidden sm:inline h-3 w-3" aria-hidden="true" />
                        <span className="hidden sm:inline"> {formatMs(ai?.totalTimeMs ?? 0)}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <div className="hidden sm:flex items-center gap-0.5" aria-hidden="true">
                      {Array.from({ length: Math.min(7, ai?.hand.length ?? 0) }).map(
                        (_, i) => (
                          <span
                            key={i}
                            className="h-5 w-3 rounded-[3px] border border-[var(--sq-border-strong)] bg-[var(--sq-bg-elevated)]"
                          />
                        )
                      )}
                    </div>
                    <div className="text-right">
                      <span className="text-sm sm:text-base font-extrabold tabular-nums text-[var(--sq-ink-primary)]">
                        {ai?.hand.length ?? 0}
                      </span>
                      <p className="text-[9.5px] sm:text-[10px] font-semibold uppercase tracking-wider text-[var(--sq-ink-muted)]">
                        left
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* ============================================================= */}
            {/* CENTER: SHARED TIMELINE TRACK & ERA RULER                     */}
            {/* ============================================================= */}
            <main className="flex min-w-0 flex-1 flex-col justify-center py-2 sm:py-4">
              <Timeline
                timeline={game.timeline}
                canPlace={canPlace}
                newlyPlacedCardId={newlyPlacedCardId}
                inspectedCardId={inspectedCard?.id ?? null}
                keyboardSlotIndex={keyboardSlotIndex}
                getOwnerLabel={getOwnerLabel}
                correctToastText="Correct"
                missedToastText="+1 card"
                onPlaceAtSlot={handlePlaceAtSlot}
                onSelectCard={(card) => inspectCard(card)}
              />

              <EraRuler
                timeline={game.timeline}
                chapter={chapterFilter}
                uiMode={chapterFilter ? 'chapter' : 'daily'}
              />

              <InspectedCardBanner
                card={inspectedCard}
                onClose={() => inspectCard(null)}
              />
            </main>

            {/* ============================================================= */}
            {/* BOTTOM: FEEDBACK STRIP, 4-CARD HAND & DRAGGABLE MYSTERY CARD  */}
            {/* ============================================================= */}
            <section
              aria-label="Your Hand and Active Card"
              className="relative z-20 mx-auto w-full min-w-0 max-w-3xl sq-page-x pt-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:pt-2 sm:pb-6"
            >
              <AnimatePresence mode="wait">
                {lastFeedback && (
                  <motion.div
                    key={`fb-${lastFeedback.moveNumber}`}
                    data-result={lastFeedback.isCorrect ? 'correct' : 'wrong'}
                    initial={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: reducedMotion ? 0 : 0.2 }}
                    className="sq-feedback-scene mx-auto mb-2 max-w-2xl"
                  >
                    <div
                      className={`sq-feedback-tilt ${
                        lastFeedback.isCorrect
                          ? 'sq-feedback-correct'
                          : 'sq-feedback-wrong'
                      }`}
                    >
                      <div className="sq-feedback-face px-3 py-1.5 text-[11.5px] leading-snug">
                        <div className="flex items-start gap-2">
                          {lastFeedback.isCorrect ? (
                            <CheckCircle2
                              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--sq-result-correct-ink)]"
                              aria-hidden="true"
                            />
                          ) : (
                            <AlertCircle
                              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--sq-result-wrong-ink)]"
                              aria-hidden="true"
                            />
                          )}
                          <div className="min-w-0">
                            <p
                              className={`font-bold ${
                                lastFeedback.isCorrect
                                  ? 'text-[var(--sq-result-correct-ink)]'
                                  : 'text-[var(--sq-result-wrong-ink)]'
                              }`}
                            >
                              {lastFeedback.playerId === 'player-1'
                                ? 'You'
                                : lastFeedback.playerName}{' '}
                              {lastFeedback.isCorrect
                                ? 'placed correctly'
                                : 'missed (+1 penalty card)'}{' '}
                              · {lastFeedback.card.displayDate}
                            </p>
                            <p className="mt-0.5 line-clamp-2 text-[var(--sq-ink-secondary)]">
                              {lastFeedback.card.explanation}
                            </p>
                          </div>
                        </div>
                        <span className="sq-placed-sheen" aria-hidden="true" />
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {game.status === 'finished' ? (
                <div className="mx-auto flex max-w-[460px] flex-col items-center gap-3 rounded-2xl border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] px-5 py-4 text-center shadow-sm">
                  <p className="text-xs font-bold uppercase tracking-wider text-[var(--sq-accent-gold)]">
                    {humanWon
                      ? 'Victory — You Emptied Your Hand First!'
                      : `${ai?.name} Emptied Their Hand First`}
                  </p>
                  <div className="flex flex-wrap justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowResults(true)}
                      className="min-h-[44px] inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--sq-ink-primary)] px-4 py-2 text-xs font-semibold text-[var(--sq-bg-canvas)]"
                    >
                      <Trophy className="h-4 w-4 text-[var(--sq-accent-gold)]" />
                      <span>Match Summary</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleStartNewRace}
                      className="min-h-[44px] inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--sq-border-strong)] bg-[var(--sq-bg-canvas)] px-4 py-2 text-xs font-semibold text-[var(--sq-ink-primary)]"
                    >
                      <RotateCcw className="h-4 w-4" />
                      <span>Play Again</span>
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <Hand
                    cards={human?.hand ?? []}
                    selectedCardId={activeCard?.id ?? null}
                    disabled={!canPlace}
                    onSelectCard={(id) => selectCard(id)}
                  />
                  {activeCard && (
                    <DraggableMysteryCard
                      card={activeCard}
                      disabled={!canPlace}
                      keyboardActive={keyboardSlotIndex !== null}
                      onToggleKeyboardPicker={handleToggleKeyboardPicker}
                    />
                  )}
                </>
              )}
            </section>
          </div>
        </DndContext>
      )}

      <HowToPlayModal
        open={showHowToPlay}
        onClose={() => setShowHowToPlay(false)}
      />

      <LeaderboardModal />

      {/* Vs AI Race Result Modal */}
      <Modal
        open={showResults}
        labelledBy="vsai-result-title"
        maxWidthClass="max-w-2xl"
        onClose={() => setShowResults(false)}
      >
        <div className="flex max-h-[90dvh] flex-col">
          <div className="flex items-start justify-between gap-3 border-b border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] px-5 py-4">
            <div className="flex items-center gap-3">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                  humanWon
                    ? 'bg-[var(--sq-accent-emerald)]/15 text-[var(--sq-accent-emerald)]'
                    : 'bg-[var(--sq-accent-crimson)]/15 text-[var(--sq-accent-crimson)]'
                }`}
              >
                <Trophy className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sq-accent-gold)]">
                  2-Player Hand Race · {ai?.name}
                </p>
                <h2
                  id="vsai-result-title"
                  className="font-archival-serif text-lg sm:text-xl font-bold text-[var(--sq-ink-primary)]"
                >
                  {humanWon
                    ? 'Victory — You Emptied Your Hand First!'
                    : `${ai?.name} Won the Race`}
                </h2>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowResults(false)}
              aria-label="Close match results"
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center cursor-pointer rounded-full text-[var(--sq-ink-muted)] hover:bg-[var(--sq-bg-elevated)]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
            {/* Race Standings Table */}
            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--sq-ink-muted)]">
                Race Standings (Tie-Breaker: Cumulative Response Time)
              </h3>
              {standings.map((p, idx) => (
                <div
                  key={p.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] px-4 py-3 text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--sq-ink-primary)] font-bold text-[var(--sq-bg-canvas)]">
                      #{idx + 1}
                    </span>
                    <div>
                      <p className="font-bold text-[var(--sq-ink-primary)]">
                        {p.name}
                      </p>
                      <p className="text-[11px] text-[var(--sq-ink-muted)]">
                        {p.hand.length} cards left · Best streak {p.bestStreak}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 tabular-nums">
                    <div className="text-right">
                      <p className="font-bold text-[var(--sq-accent-emerald)]">
                        {p.score} ok / {computePlayerAccuracy(p)}%
                      </p>
                      <p className="text-[11px] text-[var(--sq-ink-muted)]">
                        {p.mistakes} mistakes
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-[var(--sq-ink-primary)]">
                        {formatMs(p.totalTimeMs)}
                      </p>
                      <p className="text-[11px] text-[var(--sq-ink-muted)]">
                        totalTimeMs
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Chronological Timeline Review */}
            <div>
              <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-[var(--sq-ink-muted)]">
                Timeline Review ({game.timeline.length} Events)
              </h3>
              <div className="max-h-52 space-y-2 overflow-y-auto pr-1">
                {game.timeline.map((entry) => (
                  <div
                    key={entry.card.id}
                    className="rounded-xl border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] p-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[var(--sq-ink-primary)]">
                        {formatShortDate(entry.card.displayDate)} ·{' '}
                        {entry.isSeed
                          ? 'Seed'
                          : entry.placedByPlayerId === 'player-1'
                            ? 'You'
                            : 'AI'}{' '}
                        ({entry.wasCorrect ? 'Correct' : 'Missed'})
                      </span>
                      <span className="text-[var(--sq-ink-muted)]">
                        <BookOpen className="inline h-3 w-3 mr-1" />
                        Ch.{entry.card.chapter}
                      </span>
                    </div>
                    <p className="mt-1 font-semibold text-[var(--sq-ink-primary)]">
                      {entry.card.title}
                    </p>
                    <p className="mt-0.5 text-[var(--sq-ink-secondary)]">
                      {entry.card.explanation}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] px-5 py-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowResults(false)}
                className="min-h-[44px] cursor-pointer rounded-xl px-3.5 py-2 text-xs font-semibold text-[var(--sq-ink-secondary)] hover:bg-[var(--sq-bg-elevated)]"
              >
                Inspect Timeline
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowResults(false)
                  openLeaderboard({ mode: 'versus-ai' })
                }}
                className="min-h-[44px] inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--sq-border-strong)] bg-[var(--sq-bg-canvas)] px-3 py-2 text-xs font-semibold text-[var(--sq-ink-primary)] hover:border-[var(--sq-accent-gold)]"
              >
                <Award className="h-4 w-4 text-[var(--sq-accent-gold)]" />
                <span>Leaderboard</span>
              </button>
            </div>
            <button
              type="button"
              onClick={handleStartNewRace}
              className="min-h-[44px] inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--sq-accent-crimson)] px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Play Again</span>
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
