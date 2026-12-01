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
import {
  AlertCircle,
  ArrowRight,
  Award,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Crown,
  Flame,
  Home,
  LogOut,
  Play,
  Swords,
  Timer,
  Trophy,
  Users,
  Wifi,
  WifiOff,
  X,
  Zap,
} from 'lucide-react'
import { CHAPTERS, type ChapterId } from '../../data/cards.schema'
import {
  computePlayerAccuracy,
  getDuelVerdictType,
  rankDuelPlayers,
  type TimelineEntry,
} from '../../engine'
import { useAuthStore } from '../../state/authStore'
import { useLeaderboardStore } from '../../state/leaderboardStore'
import { useMultiplayerStore } from '../../state/multiplayerStore'
import { formatShortDate } from '../../state/soloPersistence'
import { useThemeStore } from '../../state/themeStore'
import { ArchivalBackdrop } from '../components/ArchivalBackdrop'
import { BrandLogo } from '../components/BrandLogo'
import { SharedMysteryCard } from '../components/SharedMysteryCard'
import { VerdictBanner } from '../components/VerdictBanner'
import {
  timelineCollisionDetection,
  timelineKeyboardCoordinates,
} from '../components/dndTimelineHelpers'
import { EraRuler } from '../components/EraRuler'
import { HeaderUtilityMenu } from '../components/HeaderUtilityMenu'
import { Modal } from '../components/Modal'
import { ProfileMenu } from '../components/ProfileMenu'
import { InspectedCardBanner } from '../components/RevealPanel'
import { describeSlotPosition } from '../../state/soloPersistence'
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

function formatMs(ms: number): string {
  return `${(ms / 1000).toFixed(1)}s`
}

/** After the card is inserted, shift picks that sat at or after the true slot. */
function revealedMarkerSlot(chosen: number, trueSlot: number): number {
  return chosen > trueSlot ? chosen + 1 : chosen
}

export const MultiplayerBoard: React.FC = () => {
  const {
    phase,
    transportKind,
    connectionStatus,
    roomCode,
    localPlayerId,
    localNickname,
    isHost,
    chapterFilter,
    matchVariant,
    participants,
    game,
    localLockedSlotIndex,
    undoUntilMs,
    newlyPlacedCardId,
    inspectedCard,
    lastMoveRejection,
    errorMessage,
    turnSecondsLeft,
    revealSecondsLeft,
    showResults,
    showHowToPlay,
    announcement,
    setChapterFilter,
    setMatchVariant,
    createRoom,
    joinRoom,
    leaveRoom,
    startMatch,
    placeCardAtSlot,
    lockPick,
    undoPick,
    advanceToNextRound,
    tickClock,
    inspectCard,
    setShowResults,
    setShowHowToPlay,
    setAnnouncement,
    clearError,
  } = useMultiplayerStore()

  const { theme, hydrateTheme, toggleTheme } = useThemeStore()
  const openLeaderboard = useLeaderboardStore((s) => s.openModal)
  const hydrateLeaderboard = useLeaderboardStore((s) => s.hydrateLocal)
  const authUser = useAuthStore((s) => s.user)

  const [hostNicknameDraft, setHostNicknameDraft] = useState<string | null>(null)
  const [hostSectionDraft, setHostSectionDraft] = useState<string | null>(null)
  const [joinCodeInput, setJoinCodeInput] = useState('')
  const [joinNicknameDraft, setJoinNicknameDraft] = useState<string | null>(null)
  const [joinSectionDraft, setJoinSectionDraft] = useState<string | null>(null)
  const [copiedCode, setCopiedCode] = useState(false)
  const [keyboardSlotIndex, setKeyboardSlotIndex] = useState<number | null>(null)

  const hostNickname = hostNicknameDraft ?? authUser?.displayName ?? ''
  const hostSection = hostSectionDraft ?? authUser?.sectionCode ?? ''
  const joinNickname = joinNicknameDraft ?? authUser?.displayName ?? ''
  const joinSection = joinSectionDraft ?? authUser?.sectionCode ?? ''

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 120, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: timelineKeyboardCoordinates })
  )

  useEffect(() => {
    hydrateTheme()
    hydrateLeaderboard()
  }, [hydrateLeaderboard, hydrateTheme])

  useEffect(() => {
    if (phase !== 'playing') return
    const id = window.setInterval(() => {
      void tickClock(Date.now())
    }, 1000)
    return () => window.clearInterval(id)
  }, [phase, tickClock])

  const me = game?.players.find(
    (p) =>
      p.id === localPlayerId ||
      p.name.trim().toLowerCase() === localNickname.trim().toLowerCase()
  )
  const isPaunahan = game?.multiplayerVariant === 'paunahan'
  const roundPhase = game?.roundPhase ?? 'picking'
  const mySubmission = me && game?.submissions ? game.submissions[me.id] : undefined
  const hasLockedIn = Boolean(mySubmission?.hasLockedIn)
  const activeCard = game?.activeCard ?? null
  const myTurn = Boolean(
    isPaunahan && me && game && game.players[game.currentTurnIndex]?.id === me.id
  )
  const canPlace = isPaunahan
    ? Boolean(game && game.status === 'playing' && myTurn && me && me.hand.length > 0)
    : Boolean(
        game &&
          game.status === 'playing' &&
          roundPhase === 'picking' &&
          activeCard &&
          me &&
          !me.forfeited &&
          !hasLockedIn
      )

  const handlePlaceAtSlot = useCallback(
    (slotIndex: number) => {
      setKeyboardSlotIndex(null)
      void placeCardAtSlot(slotIndex)
    },
    [placeCardAtSlot]
  )

  useEffect(() => {
    if (keyboardSlotIndex === null || !canPlace || !game) return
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
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [canPlace, game, handlePlaceAtSlot, keyboardSlotIndex, setAnnouncement])

  const handleToggleKeyboardPicker = () => {
    if (!canPlace || !game) return
    if (keyboardSlotIndex !== null) {
      setKeyboardSlotIndex(null)
      return
    }
    const mid = Math.floor(game.timeline.length / 2)
    setKeyboardSlotIndex(mid)
    setAnnouncement(
      `Keyboard slot mode: ${describeSlotPosition(game.timeline, mid)}`
    )
  }

  const handleVerdictComplete = useCallback(() => {
    if (!isHost) return
    void advanceToNextRound()
  }, [advanceToNextRound, isHost])

  const getSlotLock = useCallback(
    (slotIndex: number) => {
      if (roundPhase === 'reveal' && game?.lastRoundSummary) {
        const trueSlot = game.lastRoundSummary.trueSlotIndex
        const names = Object.entries(game.lastRoundSummary.submissions)
          .filter(
            ([, sub]) =>
              sub.slotIndex !== null &&
              revealedMarkerSlot(sub.slotIndex, trueSlot) === slotIndex
          )
          .map(([playerId]) => {
            const player = game.players.find((entry) => entry.id === playerId)
            return player?.name.split(' ')[0] ?? 'Player'
          })
        return {
          isLocked: names.length > 0,
          isMyPending: false,
          showPrivateCheck: false,
          markerLabel: names.join(' · ') || undefined,
        }
      }
      const mine =
        (roundPhase === 'picking' || roundPhase === 'unsealing') &&
        localLockedSlotIndex === slotIndex
      return { isMyPending: mine, showPrivateCheck: mine, isLocked: false }
    },
    [game, localLockedSlotIndex, roundPhase]
  )

  const handleDragEnd = (event: DragEndEvent) => {
    if (!canPlace || !event.over) return
    const data = event.over.data.current as { slotIndex?: number } | undefined
    if (typeof data?.slotIndex === 'number') {
      handlePlaceAtSlot(data.slotIndex)
    }
  }

  const getOwnerLabel = useCallback(
    (entry: TimelineEntry) => {
      if (entry.isSeed || !game) return undefined
      if (entry.placedByPlayerId === 'shared') return 'Shared'
      const owner = game.players.find((p) => p.id === entry.placedByPlayerId)
      return owner ? owner.name.slice(0, 10) : undefined
    },
    [game]
  )

  const handleCopyRoomCode = async () => {
    if (!roomCode) return
    try {
      await navigator.clipboard.writeText(roomCode)
      setCopiedCode(true)
      window.setTimeout(() => setCopiedCode(false), 1800)
    } catch {
      setCopiedCode(false)
    }
  }

  const standings = game ? rankDuelPlayers(game.players) : []
  const connectedCount = participants.filter((p) => p.connected).length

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

      <div className="sq-board-column relative z-10 flex min-h-dvh flex-col justify-between">
        {/* ================================================================= */}
        {/* TOP HUD (MAX 2 ROWS)                                              */}
        {/* ================================================================= */}
        <header className="relative sm:sticky sm:top-0 z-30 border-b border-[var(--sq-border-subtle)] bg-[var(--sq-bg-canvas)]/92 backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl flex-col gap-2 sq-page-x py-2 lg:flex-row lg:items-center lg:justify-between">
            {/* Row 1: Brand + Home / Menu + Sign In + Utility Menu */}
            <div
              data-testid="gameplay-header-row-1"
              className="flex items-center justify-between gap-1.5 sm:gap-2 lg:flex-1"
            >
              <BrandLogo subtitle="2–4P Shared-Card Duel" />

              <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                <Link
                  href="/"
                  aria-label="Home / Menu"
                  className="min-h-[44px] inline-flex items-center gap-1 rounded-full border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] px-2 sm:px-3 py-1 text-[11px] sm:text-xs font-semibold whitespace-nowrap text-[var(--sq-ink-primary)] shadow-2xs hover:border-[var(--sq-accent-gold)]"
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
                    openLeaderboard({ mode: 'multiplayer' })
                  }
                  onOpenHowToPlay={() => setShowHowToPlay(true)}
                />
              </div>
            </div>

            {/* Row 2: Play Modes + Leave */}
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
                  className="min-h-[44px] inline-flex items-center gap-1 rounded-full px-2 sm:px-3 py-1 text-[11px] sm:text-xs font-semibold whitespace-nowrap text-[var(--sq-ink-secondary)] hover:text-[var(--sq-ink-primary)]"
                >
                  <Calendar
                    className="h-3.5 w-3.5 shrink-0 text-[var(--sq-accent-gold)]"
                    aria-hidden="true"
                  />
                  <span>Solo</span>
                </Link>
                <Link
                  href="/vs-ai"
                  className="min-h-[44px] inline-flex items-center gap-1 rounded-full px-2 sm:px-3 py-1 text-[11px] sm:text-xs font-semibold whitespace-nowrap text-[var(--sq-ink-secondary)] hover:text-[var(--sq-ink-primary)]"
                >
                  <Swords
                    className="h-3.5 w-3.5 shrink-0 text-[var(--sq-accent-crimson)]"
                    aria-hidden="true"
                  />
                  <span>Vs AI</span>
                </Link>
                <span className="min-h-[44px] inline-flex items-center gap-1 rounded-full bg-[var(--sq-ink-primary)] px-2 sm:px-3 py-1 text-[11px] sm:text-xs font-semibold whitespace-nowrap text-[var(--sq-bg-canvas)] shadow-xs">
                  <Users
                    className="h-3.5 w-3.5 shrink-0 text-[var(--sq-accent-gold)]"
                    aria-hidden="true"
                  />
                  <span className="sm:hidden">Duel</span>
                  <span className="hidden sm:inline">Multiplayer</span>
                </span>
              </nav>

              {roomCode && (
                <button
                  type="button"
                  onClick={() => void leaveRoom()}
                  className="min-h-[44px] inline-flex cursor-pointer items-center gap-1 rounded-full border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] px-2.5 sm:px-3 py-1 text-[11px] sm:text-xs font-semibold whitespace-nowrap text-[var(--sq-accent-crimson)] hover:border-[var(--sq-accent-crimson)]"
                >
                  <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Leave</span>
                </button>
              )}
            </div>
          </div>
        </header>

        {/* ================================================================= */}
        {/* LOBBY OR ACTIVE MATCH                                             */}
        {/* ================================================================= */}
        {phase === 'lobby' || !game ? (
          <main className="mx-auto flex w-full min-w-0 max-w-4xl flex-1 flex-col justify-center sq-page-x pt-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:py-8">
            {errorMessage && (
              <div className="mb-4 flex items-center justify-between gap-2 rounded-xl border border-[var(--sq-accent-crimson)]/40 bg-[var(--sq-bg-surface)] px-4 py-3 text-xs font-medium text-[var(--sq-accent-crimson)]">
                <span>{errorMessage}</span>
                <button
                  type="button"
                  onClick={clearError}
                  aria-label="Dismiss error"
                  className="min-h-[44px] min-w-[44px] inline-flex cursor-pointer items-center justify-center rounded-full p-1 hover:bg-[var(--sq-bg-elevated)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-accent-gold)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            {roomCode ? (
              /* Waiting Room */
              <div className="rounded-2xl border border-[var(--sq-border-strong)] bg-[var(--sq-bg-surface)] p-5 sm:p-6 shadow-[var(--sq-shadow-mystery)]">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--sq-border-subtle)] pb-4">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--sq-accent-gold)]">
                      {transportKind === 'supabase'
                        ? 'Live Classroom Room'
                        : 'Offline / Cross-Tab Room'}
                    </p>
                    <div className="mt-1 flex items-center gap-3">
                      <h1 className="font-archival-serif text-2xl sm:text-3xl font-bold tracking-widest text-[var(--sq-ink-primary)]">
                        {roomCode}
                      </h1>
                      <button
                        type="button"
                        onClick={() => void handleCopyRoomCode()}
                        className="min-h-[44px] inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--sq-border-strong)] bg-[var(--sq-bg-elevated)] px-3 py-1 text-xs font-semibold text-[var(--sq-ink-primary)] hover:border-[var(--sq-accent-gold)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-accent-gold)]"
                      >
                        {copiedCode ? (
                          <Check className="h-3.5 w-3.5 text-[var(--sq-accent-emerald)]" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        <span>{copiedCode ? 'Copied' : 'Copy Code'}</span>
                      </button>
                    </div>
                    <p className="mt-1 text-xs text-[var(--sq-ink-muted)]">
                      Share this 5-character code with 1–3 classmates (or open{' '}
                      <code className="font-mono font-semibold">/multiplayer</code>{' '}
                      in a second browser tab to test locally).
                    </p>
                  </div>

                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-elevated)] px-3 py-1 text-xs font-semibold text-[var(--sq-ink-secondary)]">
                    <Wifi className="h-3.5 w-3.5 text-[var(--sq-accent-emerald)]" />
                    <span>{connectionStatus}</span>
                  </span>
                </div>

                {/* Connected Racers List */}
                <div className="mt-4 space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-[var(--sq-ink-muted)]">
                    Connected Racers ({connectedCount} / 4)
                  </p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {participants.map((p) => (
                      <div
                        key={p.playerId}
                        className="flex items-center justify-between rounded-xl border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-canvas)] px-3.5 py-2.5 text-xs"
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className={`h-2.5 w-2.5 rounded-full ${
                              p.connected
                                ? 'bg-[var(--sq-accent-emerald)]'
                                : 'bg-[var(--sq-accent-crimson)]'
                            }`}
                          />
                          <span className="font-bold text-[var(--sq-ink-primary)]">
                            {p.nickname}
                          </span>
                          {p.sectionCode && (
                            <span className="rounded-full bg-[var(--sq-bg-elevated)] px-2 py-0.5 text-[10px] font-semibold text-[var(--sq-ink-muted)]">
                              {p.sectionCode}
                            </span>
                          )}
                        </div>
                        {p.isHost && (
                          <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-[var(--sq-accent-gold)]">
                            <Crown className="h-3.5 w-3.5" />
                            Host
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Match Deck Scope Info / Host Selector */}
                <div className="mt-4 rounded-xl border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-canvas)] p-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-bold text-[var(--sq-ink-primary)]">
                        Match Deck Scope:
                      </span>{' '}
                      <span className="text-[var(--sq-ink-secondary)]">
                        {chapterFilter
                          ? `Chapter ${chapterFilter}: ${
                              CHAPTERS.find((c) => c.chapter === chapterFilter)?.title
                            } (${CHAPTERS.find((c) => c.chapter === chapterFilter)?.eraSpan})`
                          : 'Quick Blitz (12 Cards across Chapters 1–4)'}
                      </span>
                    </div>

                    {isHost && (
                      <div className="flex flex-wrap gap-1.5">
                        {CHAPTERS.map((ch) => (
                          <button
                            key={ch.chapter}
                            type="button"
                            onClick={() => setChapterFilter(ch.chapter as ChapterId)}
                            className={`min-h-[44px] cursor-pointer rounded-lg px-3 py-1 text-[11px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-accent-gold)] ${
                              chapterFilter === ch.chapter
                                ? 'bg-[var(--sq-accent-crimson)] text-white shadow-xs'
                                : 'border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] text-[var(--sq-ink-secondary)] hover:text-[var(--sq-ink-primary)]'
                            }`}
                          >
                            Ch. {ch.chapter}
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() => setChapterFilter(null)}
                          className={`min-h-[44px] cursor-pointer rounded-lg px-3 py-1 text-[11px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-accent-gold)] ${
                            chapterFilter === null
                              ? 'bg-[var(--sq-accent-crimson)] text-white shadow-xs'
                              : 'border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] text-[var(--sq-ink-secondary)] hover:text-[var(--sq-ink-primary)]'
                          }`}
                        >
                          Quick Blitz
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--sq-border-subtle)] pt-4">
                  <p className="text-xs text-[var(--sq-ink-muted)]">
                    8-Round Shared-Card Duel · 20s round clock · +100 pts / +50 speed bonus
                  </p>
                  {isHost ? (
                    <button
                      type="button"
                      disabled={connectedCount < 2}
                      onClick={() => void startMatch()}
                      className="min-h-[44px] inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[var(--sq-accent-crimson)] px-5 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <Play className="h-4 w-4" />
                      <span>
                        {connectedCount < 2
                          ? 'Need at least 2 players'
                          : 'Start Shared-Card Duel'}
                      </span>
                    </button>
                  ) : (
                    <span className="text-xs font-semibold text-[var(--sq-accent-gold)]">
                      Waiting for Host to start the duel…
                    </span>
                  )}
                </div>
              </div>
            ) : (
              /* Create / Join Forms */
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {/* Host / Create Room */}
                <div className="rounded-2xl border border-[var(--sq-border-strong)] bg-[var(--sq-bg-surface)] p-5 shadow-[var(--sq-shadow-card)]">
                  <p className="text-[11px] font-bold uppercase tracking-[0.15em] text-[var(--sq-accent-gold)]">
                    Host a Match
                  </p>
                  <h2 className="font-archival-serif mt-0.5 text-lg font-bold text-[var(--sq-ink-primary)]">
                    Create 2–4 Player Room
                  </h2>
                  <div className="mt-4 space-y-3 text-xs">
                    <div>
                      <label
                        htmlFor="host-nickname"
                        className="block font-semibold text-[var(--sq-ink-secondary)]"
                      >
                        Nickname
                      </label>
                      <input
                        id="host-nickname"
                        type="text"
                        maxLength={24}
                        value={hostNickname}
                        onChange={(e) => setHostNicknameDraft(e.target.value)}
                        placeholder="e.g., Maria"
                        className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--sq-border-strong)] bg-[var(--sq-bg-canvas)] px-3 py-2 text-sm text-[var(--sq-ink-primary)]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="host-section"
                        className="block font-semibold text-[var(--sq-ink-secondary)]"
                      >
                        Section Code (Optional)
                      </label>
                      <input
                        id="host-section"
                        type="text"
                        maxLength={16}
                        value={hostSection}
                        onChange={(e) => setHostSectionDraft(e.target.value)}
                        placeholder="e.g., BSED-1A"
                        className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--sq-border-strong)] bg-[var(--sq-bg-canvas)] px-3 py-2 text-sm text-[var(--sq-ink-primary)]"
                      />
                    </div>
                    <div>
                      <span className="block font-semibold text-[var(--sq-ink-secondary)]">
                        Match
                      </span>
                      <div className="mt-1.5 flex flex-wrap gap-1.5" role="group" aria-label="Match type">
                        <button
                          type="button"
                          onClick={() => setMatchVariant('same-card')}
                          className={`min-h-[44px] cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                            matchVariant === 'same-card'
                              ? 'bg-[var(--sq-ink-primary)] text-[var(--sq-bg-canvas)]'
                              : 'border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-canvas)] text-[var(--sq-ink-secondary)]'
                          }`}
                        >
                          Same-Card Duel
                        </button>
                        <button
                          type="button"
                          onClick={() => setMatchVariant('paunahan')}
                          className={`min-h-[44px] cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                            matchVariant === 'paunahan'
                              ? 'bg-[var(--sq-ink-primary)] text-[var(--sq-bg-canvas)]'
                              : 'border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-canvas)] text-[var(--sq-ink-secondary)]'
                          }`}
                        >
                          Paunahan Race
                        </button>
                      </div>
                      <p className="mt-1.5 text-[11px] leading-relaxed text-[var(--sq-ink-muted)]">
                        {matchVariant === 'same-card'
                          ? 'Both players place the same card. Picks stay hidden until both lock in.'
                          : 'Take turns. Empty your 4-card hand first.'}
                      </p>
                    </div>
                    <div>
                      <span className="block font-semibold text-[var(--sq-ink-secondary)]">
                        Chapter Deck Scope
                      </span>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {CHAPTERS.map((ch) => (
                          <button
                            key={ch.chapter}
                            type="button"
                            onClick={() => setChapterFilter(ch.chapter as ChapterId)}
                            title={`${ch.title} (${ch.eraSpan})`}
                            className={`min-h-[44px] cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-accent-gold)] ${
                              chapterFilter === ch.chapter
                                ? 'bg-[var(--sq-ink-primary)] text-[var(--sq-bg-canvas)] shadow-xs'
                                : 'border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-canvas)] text-[var(--sq-ink-secondary)] hover:text-[var(--sq-ink-primary)]'
                            }`}
                          >
                            Ch. {ch.chapter}
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() => setChapterFilter(null)}
                          title="Quick Blitz: 12 curated cards across Chapters 1–4"
                          className={`min-h-[44px] cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-accent-gold)] ${
                            chapterFilter === null
                              ? 'bg-[var(--sq-ink-primary)] text-[var(--sq-bg-canvas)] shadow-xs'
                              : 'border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-canvas)] text-[var(--sq-ink-secondary)] hover:text-[var(--sq-ink-primary)]'
                            }`}
                        >
                          Quick Blitz (12 Cards)
                        </button>
                      </div>
                      <p className="mt-1.5 text-[11px] text-[var(--sq-ink-muted)]">
                        {chapterFilter
                          ? `${CHAPTERS.find((c) => c.chapter === chapterFilter)?.title} (${
                              CHAPTERS.find((c) => c.chapter === chapterFilter)?.eraSpan
                            }) · 8-Round Shared-Card Duel`
                          : 'Quick Blitz: 8 Shared Cards across Chapters 1–4'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        void createRoom({
                          nickname: hostNickname,
                          sectionCode: hostSection,
                          chapterFilter,
                        })
                      }
                      className="min-h-[44px] mt-2 w-full cursor-pointer rounded-xl bg-[var(--sq-ink-primary)] px-4 py-2.5 text-sm font-semibold text-[var(--sq-bg-canvas)] hover:opacity-90"
                    >
                      Create Room
                    </button>
                  </div>
                </div>

                {/* Join Room */}
                <div className="rounded-2xl border border-[var(--sq-border-strong)] bg-[var(--sq-bg-surface)] p-5 shadow-[var(--sq-shadow-card)]">
                  <p className="text-[11px] font-bold uppercase tracking-[0.15em] text-[var(--sq-accent-crimson)]">
                    Join Classmates
                  </p>
                  <h2 className="font-archival-serif mt-0.5 text-lg font-bold text-[var(--sq-ink-primary)]">
                    Enter 5-Char Room Code
                  </h2>
                  <div className="mt-4 space-y-3 text-xs">
                    <div>
                      <label
                        htmlFor="join-code"
                        className="block font-semibold text-[var(--sq-ink-secondary)]"
                      >
                        Room Code
                      </label>
                      <input
                        id="join-code"
                        type="text"
                        maxLength={5}
                        value={joinCodeInput}
                        onChange={(e) =>
                          setJoinCodeInput(e.target.value.toUpperCase())
                        }
                        placeholder="e.g., K7M2P"
                        className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--sq-border-strong)] bg-[var(--sq-bg-canvas)] px-3 py-2 font-mono text-sm uppercase tracking-widest text-[var(--sq-ink-primary)]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="join-nickname"
                        className="block font-semibold text-[var(--sq-ink-secondary)]"
                      >
                        Nickname (reuse same name to rejoin within 20s)
                      </label>
                      <input
                        id="join-nickname"
                        type="text"
                        maxLength={24}
                        value={joinNickname}
                        onChange={(e) => setJoinNicknameDraft(e.target.value)}
                        placeholder="e.g., Jose"
                        className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--sq-border-strong)] bg-[var(--sq-bg-canvas)] px-3 py-2 text-sm text-[var(--sq-ink-primary)]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="join-section"
                        className="block font-semibold text-[var(--sq-ink-secondary)]"
                      >
                        Section Code (Optional)
                      </label>
                      <input
                        id="join-section"
                        type="text"
                        maxLength={16}
                        value={joinSection}
                        onChange={(e) => setJoinSectionDraft(e.target.value)}
                        placeholder="e.g., BSED-1A"
                        className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--sq-border-strong)] bg-[var(--sq-bg-canvas)] px-3 py-2 text-sm text-[var(--sq-ink-primary)]"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        void joinRoom({
                          roomCode: joinCodeInput,
                          nickname: joinNickname,
                          sectionCode: joinSection,
                        })
                      }
                      className="min-h-[44px] mt-2 w-full cursor-pointer rounded-xl bg-[var(--sq-accent-crimson)] px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90"
                    >
                      Join Room
                    </button>
                  </div>
                </div>
              </div>
            )}
          </main>
        ) : (
          /* ================================================================= */
          /* ACTIVE MULTIPLAYER RACE BOARD                                     */
          /* ================================================================= */
          <DndContext
            sensors={sensors}
            collisionDetection={timelineCollisionDetection}
            onDragEnd={handleDragEnd}
          >
            {/* Players, Round Progress & 20s Simultaneous Round Clock */}
            <div className="mx-auto mt-3 w-full min-w-0 max-w-6xl space-y-3 sq-page-x">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2 font-semibold text-[var(--sq-ink-muted)]">
                  <span>
                    Room{' '}
                    <span className="font-mono font-bold text-[var(--sq-ink-primary)]">
                      {roomCode}
                    </span>
                  </span>
                  <span>·</span>
                  <span>
                    {game.chapter ? `Ch.${game.chapter}` : 'Quick Blitz'}
                  </span>
                  <span>·</span>
                  <span className="rounded-full bg-[var(--sq-bg-elevated)] px-2.5 py-0.5 font-bold text-[var(--sq-ink-primary)]">
                    Round {game.roundNumber ?? 1} / {game.totalRounds ?? 8}
                  </span>
                </div>

                {game.status === 'playing' && (
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-bold tabular-nums ${
                      roundPhase === 'reveal'
                        ? 'border-[var(--sq-accent-gold)] bg-[var(--sq-accent-gold)]/15 text-[var(--sq-ink-primary)]'
                        : turnSecondsLeft <= 5
                          ? 'border-[var(--sq-accent-crimson)] bg-[var(--sq-accent-crimson)]/15 text-[var(--sq-accent-crimson)]'
                          : 'border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] text-[var(--sq-ink-primary)]'
                    }`}
                  >
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {roundPhase === 'reveal'
                        ? `Revealing (${revealSecondsLeft}s)`
                        : `${turnSecondsLeft}s to lock in`}
                    </span>
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
                {game.players.map((p) => {
                  const sub = game.submissions?.[p.id]
                  const revealSub =
                    roundPhase === 'reveal'
                      ? game.lastRoundSummary?.submissions[p.id]
                      : undefined
                  const isLocked = Boolean(sub?.hasLockedIn)

                  return (
                    <div
                      key={p.id}
                      className={`flex min-w-0 items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-xs transition-all sm:px-3 ${
                        p.streak >= 2
                          ? 'border-[var(--sq-accent-emerald)]/70 bg-[var(--sq-bg-surface)] ring-2 ring-[var(--sq-accent-emerald)]/30 shadow-[0_0_16px_rgba(22,163,74,0.24)]'
                          : roundPhase === 'picking' && isLocked
                            ? 'border-[var(--sq-accent-emerald)]/50 bg-[var(--sq-bg-surface)]'
                            : 'border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)]/85'
                      } ${p.forfeited ? 'opacity-50' : ''}`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1">
                          <span className="truncate font-bold text-[var(--sq-ink-primary)]">
                            {p.name}
                            {p.id === me?.id ? ' (You)' : ''}
                          </span>
                          {p.streak >= 2 && (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-[var(--sq-accent-emerald)]/15 px-1.5 py-0.5 text-[10px] font-bold text-[var(--sq-accent-emerald)]">
                              <Flame className="h-3 w-3" aria-hidden="true" />
                              {p.streak}x
                            </span>
                          )}
                          {!p.connected && !p.forfeited && (
                            <WifiOff
                              className="h-3.5 w-3.5 shrink-0 text-[var(--sq-accent-crimson)]"
                              aria-label="Disconnected (20s grace)"
                            />
                          )}
                        </div>
                        <p className="text-[11px] text-[var(--sq-ink-muted)] tabular-nums">
                          {p.score}/{game.totalRounds ?? 8} ok ·{' '}
                          {formatMs(p.totalTimeMs)}
                        </p>
                      </div>

                      <div className="text-right shrink-0 space-y-0.5">
                        <p className="text-sm font-extrabold tabular-nums text-[var(--sq-ink-primary)]">
                          {p.points ?? 0}{' '}
                          <span className="text-[10px] font-semibold text-[var(--sq-ink-muted)]">
                            pts
                          </span>
                        </p>
                        {p.forfeited ? (
                          <span className="inline-block rounded-full bg-[var(--sq-bg-elevated)] px-2 py-0.5 text-[10px] font-bold text-[var(--sq-ink-muted)]">
                            Forfeit
                          </span>
                        ) : roundPhase === 'reveal' && revealSub ? (
                          revealSub.isCorrect ? (
                            <span
                              className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                revealSub.gotSpeedBonus
                                  ? 'bg-[var(--sq-accent-gold)] text-[var(--sq-accent-gold-ink)]'
                                  : 'bg-[var(--sq-accent-emerald)]/15 text-[var(--sq-accent-emerald)]'
                              }`}
                            >
                              {revealSub.gotSpeedBonus && (
                                <Zap className="h-2.5 w-2.5" aria-hidden="true" />
                              )}
                              +{revealSub.pointsEarned} pts
                            </span>
                          ) : (
                            <span className="inline-block rounded-full bg-[var(--sq-accent-crimson)]/15 px-2 py-0.5 text-[10px] font-bold text-[var(--sq-accent-crimson)]">
                              {revealSub.timedOut ? 'Timed Out' : 'Missed'}
                            </span>
                          )
                        ) : isLocked ? (
                          <span className="text-[10px] font-bold text-[var(--sq-accent-emerald)]">
                            Locked In ✓
                          </span>
                        ) : (
                          <span className="animate-pulse text-[10px] font-semibold text-[var(--sq-ink-muted)]">
                            Thinking...
                          </span>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            <main className="flex min-w-0 flex-1 flex-col justify-center py-2 sm:py-4">
              <Timeline
                timeline={game.timeline}
                canPlace={canPlace}
                newlyPlacedCardId={newlyPlacedCardId}
                inspectedCardId={inspectedCard?.id ?? null}
                trackLabel="Shared Timeline"
                keyboardSlotIndex={keyboardSlotIndex}
                getSlotLock={getSlotLock}
                getOwnerLabel={getOwnerLabel}
                correctToastText="Correct"
                missedToastText="Missed"
                onPlaceAtSlot={handlePlaceAtSlot}
                onSelectCard={(c) => inspectCard(c)}
              />

              <EraRuler
                timeline={game.timeline}
                chapter={game.chapter}
                uiMode={game.chapter ? 'chapter' : 'daily'}
              />

              <InspectedCardBanner
                card={inspectedCard}
                onClose={() => inspectCard(null)}
              />
            </main>

            <section className="relative z-20 mx-auto w-full min-w-0 max-w-3xl sq-page-x pt-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:pt-2 sm:pb-6">
              {lastMoveRejection && (
                <div className="mx-auto mb-2 max-w-2xl rounded-xl border border-[var(--sq-accent-crimson)]/40 bg-[var(--sq-bg-surface)] px-3.5 py-2 text-xs text-[var(--sq-accent-crimson)]">
                  {lastMoveRejection}
                </div>
              )}

              {game.status === 'finished' ? (
                <div className="mx-auto flex max-w-[460px] flex-col items-center gap-3 rounded-2xl border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] px-5 py-4 text-center shadow-sm">
                  <p className="text-xs font-bold uppercase tracking-wider text-[var(--sq-accent-gold)]">
                    Duel Winner: {standings[0]?.name} ({standings[0]?.points ?? 0} pts)
                  </p>
                  <div className="flex flex-wrap justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowResults(true)}
                      className="min-h-[44px] inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--sq-ink-primary)] px-4 py-2 text-xs font-semibold text-[var(--sq-bg-canvas)]"
                    >
                      <Trophy className="h-4 w-4 text-[var(--sq-accent-gold)]" />
                      <span>Duel Standings</span>
                    </button>
                    {isHost && (
                      <button
                        type="button"
                        onClick={() => void startMatch()}
                        className="min-h-[44px] inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--sq-accent-crimson)] px-4 py-2 text-xs font-semibold text-white"
                      >
                        <Play className="h-4 w-4" />
                        <span>Rematch</span>
                      </button>
                    )}
                  </div>
                </div>
              ) : roundPhase === 'reveal' && game.lastRoundSummary ? (
                <div className="space-y-3">
                  <VerdictBanner
                    type={getDuelVerdictType(
                      game.players,
                      game.lastRoundSummary.submissions
                    )}
                    fasterPlayerName={
                      game.players.find(
                        (player) =>
                          player.id === game.lastRoundSummary?.fastestCorrectPlayerId
                      )?.name
                    }
                    player1Name={
                      game.players.find(
                        (player) =>
                          game.lastRoundSummary?.submissions[player.id]?.isCorrect
                      )?.name ?? game.players[0]?.name
                    }
                    player2Name={
                      game.players.find(
                        (player) =>
                          game.lastRoundSummary?.submissions[player.id]?.isCorrect
                      )?.name ?? game.players[1]?.name
                    }
                    displayDate={game.lastRoundSummary.card.displayDate}
                    cardTitle={game.lastRoundSummary.card.title}
                    onComplete={handleVerdictComplete}
                  />
                  <p className="mx-auto max-w-2xl rounded-xl border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] px-4 py-3 text-sm leading-relaxed text-[var(--sq-ink-secondary)]">
                    {game.lastRoundSummary.card.explanation}
                  </p>
                  <div className="mx-auto flex max-w-2xl justify-end">
                    {isHost && (
                      <button
                        type="button"
                        onClick={() => void advanceToNextRound()}
                        className="min-h-[44px] inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--sq-ink-primary)] px-4 py-2 text-xs font-semibold text-[var(--sq-bg-canvas)] hover:opacity-90"
                      >
                        <span>
                          {game.drawPile.length === 0 ? 'Final Standings' : 'Next Card'}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 text-[var(--sq-accent-gold)]" />
                      </button>
                    )}
                  </div>

                  {/* Per-player Picks Breakdown */}
                  <div className="mt-3 grid grid-cols-1 gap-1.5 border-t border-[var(--sq-border-subtle)] pt-3 sm:grid-cols-2">
                    {game.players
                      .filter((p) => !p.forfeited)
                      .map((p) => {
                        const res = game.lastRoundSummary?.submissions[p.id]
                        return (
                          <div
                            key={p.id}
                            className="flex items-center justify-between gap-2 rounded-lg bg-[var(--sq-bg-canvas)] px-3 py-1.5 text-xs"
                          >
                            <span className="truncate font-semibold text-[var(--sq-ink-primary)]">
                              {p.name}
                            </span>
                            {res?.isCorrect ? (
                              <span className="inline-flex items-center gap-1 font-bold text-[var(--sq-result-correct-ink)] tabular-nums">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                +{res.pointsEarned} pts
                                {res.gotSpeedBonus ? ' ⚡' : ''} (
                                {formatMs(res.responseTimeMs)})
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 font-semibold text-[var(--sq-result-wrong-ink)]">
                                <AlertCircle className="h-3.5 w-3.5" />
                                {res?.timedOut ? 'Timed Out (0 pts)' : 'Missed (0 pts)'}
                              </span>
                            )}
                          </div>
                        )
                      })}
                  </div>
                </div>
              ) : isPaunahan ? (
                <div className="space-y-2.5">
                  <p className="text-center text-xs font-semibold text-[var(--sq-ink-secondary)]">
                    {myTurn
                      ? 'Your turn. Place the top card of your hand.'
                      : `Waiting for ${game.players[game.currentTurnIndex]?.name ?? 'the other player'}.`}
                  </p>
                  {myTurn && me?.hand[0] && (
                    <SharedMysteryCard
                      card={me.hand[0]}
                      disabled={!canPlace}
                      keyboardActive={keyboardSlotIndex !== null}
                      onToggleKeyboardPicker={handleToggleKeyboardPicker}
                    />
                  )}
                </div>
              ) : activeCard ? (
                <div className="space-y-2.5">
                  {hasLockedIn ? (
                    <div className="mx-auto flex w-full max-w-[var(--sq-mystery-card)] flex-col items-center gap-2">
                      <p className="text-center text-xs font-bold text-[var(--sq-accent-emerald)]">
                        Locked In ✓
                      </p>
                      {undoUntilMs && roundPhase === 'picking' && (
                        <button
                          type="button"
                          onClick={() => void undoPick()}
                          className="min-h-[44px] cursor-pointer rounded-xl border border-[var(--sq-border-strong)] bg-[var(--sq-bg-surface)] px-4 text-xs font-semibold text-[var(--sq-ink-primary)]"
                        >
                          Undo lock
                        </button>
                      )}
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={localLockedSlotIndex === null}
                      onClick={() => void lockPick()}
                      className="mx-auto flex min-h-[48px] w-full max-w-[var(--sq-mystery-card)] cursor-pointer items-center justify-center rounded-xl bg-[var(--sq-ink-primary)] px-4 text-sm font-semibold text-[var(--sq-bg-canvas)] disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      Lock In
                    </button>
                  )}
                  <SharedMysteryCard
                    card={activeCard}
                    disabled={!canPlace}
                    keyboardActive={keyboardSlotIndex !== null}
                    onToggleKeyboardPicker={handleToggleKeyboardPicker}
                  />
                </div>
              ) : null}
            </section>
          </DndContext>
        )}
      </div>

      <HowToPlayModal
        open={showHowToPlay}
        onClose={() => setShowHowToPlay(false)}
      />

      <LeaderboardModal />

      {/* Multiplayer Result Modal */}
      {game && (
        <Modal
          open={showResults}
          labelledBy="mp-result-title"
          maxWidthClass="max-w-2xl"
          onClose={() => setShowResults(false)}
        >
          <div className="flex max-h-[90dvh] flex-col">
            <div className="flex items-start justify-between gap-3 border-b border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] px-5 py-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sq-accent-gold)]">
                  Shared-Card Duel · Room {roomCode}
                </p>
                <h2
                  id="mp-result-title"
                  className="font-archival-serif text-lg sm:text-xl font-bold text-[var(--sq-ink-primary)]"
                >
                  Winner: {standings[0]?.name ?? 'Completed'} (
                  {standings[0]?.points ?? 0} pts)
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowResults(false)}
                aria-label="Close results"
                className="min-h-[44px] min-w-[44px] inline-flex cursor-pointer items-center justify-center rounded-full text-[var(--sq-ink-muted)] hover:bg-[var(--sq-bg-elevated)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
              <div className="space-y-2">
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
                          {p.forfeited
                            ? 'Forfeited'
                            : `${p.score}/${game.totalRounds ?? 8} correct (${computePlayerAccuracy(p)}%)`}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 tabular-nums">
                      <span className="text-sm font-extrabold text-[var(--sq-accent-emerald)]">
                        {p.points ?? 0} pts
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-[var(--sq-ink-primary)]">
                        <Timer className="h-3.5 w-3.5" />
                        {formatMs(p.totalTimeMs)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowResults(false)
                    openLeaderboard({ mode: 'multiplayer' })
                  }}
                  className="min-h-[44px] flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--sq-accent-gold)] px-4 py-2 text-sm font-bold text-[var(--sq-accent-gold-ink)]"
                >
                  <Award className="h-4 w-4" />
                  <span>View Leaderboard</span>
                </button>
              </div>

              <div className="max-h-52 space-y-2 overflow-y-auto pr-1">
                {game.timeline.map((entry) => (
                  <div
                    key={entry.card.id}
                    className="rounded-xl border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] p-3 text-xs"
                  >
                    <p className="font-bold text-[var(--sq-ink-primary)]">
                      {formatShortDate(entry.card.displayDate)} · {entry.card.title}
                    </p>
                    <p className="mt-0.5 text-[var(--sq-ink-secondary)]">
                      {entry.card.explanation}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] px-5 py-3">
              <button
                type="button"
                onClick={() => setShowResults(false)}
                className="min-h-[44px] cursor-pointer rounded-xl px-4 py-2 text-xs font-semibold text-[var(--sq-ink-secondary)]"
              >
                Inspect Timeline
              </button>
              {isHost && (
                <button
                  type="button"
                  onClick={() => void startMatch()}
                  className="min-h-[44px] cursor-pointer rounded-xl bg-[var(--sq-accent-crimson)] px-4 py-2 text-xs font-semibold text-white"
                >
                  Rematch
                </button>
              )}
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
