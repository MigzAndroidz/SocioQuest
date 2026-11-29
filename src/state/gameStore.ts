'use client'

import { create } from 'zustand'
import {
  applyMove,
  createGame,
  NATIVE_CARDS,
  SOLO_MAX_LIVES,
  type CardDifficulty,
  type ChapterId,
  type GameState,
  type HistoricalCard,
} from '../engine'
import {
  DEFAULT_DAILY_STATS,
  getLocalDateKey,
  loadDailySnapshot,
  loadDailyStats,
  recordDailyOutcome,
  recordRoundProgress,
  saveDailySnapshot,
  type DailyStats,
} from './soloPersistence'
import { useAuthStore } from './authStore'
import { useLeaderboardStore } from './leaderboardStore'
import {
  playPaperSlide,
  playSuccessChime,
  playWoodTap,
  playWrongThud,
} from '../utils/soundEffects'

const CARD_BY_ID = new Map<string, HistoricalCard>(
  NATIVE_CARDS.map((card) => [card.id, card])
)

export interface PendingRevealNote {
  card: HistoricalCard
  isRoundEnding: boolean
}

function hydrateDailyGame(dateKey: string): {
  game: GameState
  elapsedSeconds: number
  roundFinished: boolean
  showResults: boolean
} {
  const baseGame = createGame({
    mode: 'solo-daily',
    dateKey,
    nowMs: 0,
  })

  const saved = loadDailySnapshot(dateKey)
  if (!saved || saved.timeline.length === 0) {
    return {
      game: baseGame,
      elapsedSeconds: 0,
      roundFinished: false,
      showResults: false,
    }
  }

  const timeline = saved.timeline
    .map((item) => {
      const card = CARD_BY_ID.get(item.cardId)
      if (!card) return null
      return {
        card,
        isSeed: item.isSeed,
        placedByPlayerId: item.isSeed ? 'seed' : 'solo-player',
        wasCorrect: item.wasCorrect,
        placedOrder: item.placedOrder,
      }
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null)

  if (timeline.length === 0) {
    return {
      game: baseGame,
      elapsedSeconds: 0,
      roundFinished: false,
      showResults: false,
    }
  }

  const drawPile = saved.drawPileIds
    .map((id) => CARD_BY_ID.get(id))
    .filter((c): c is HistoricalCard => Boolean(c))

  const activeCard = saved.activeCardId
    ? (CARD_BY_ID.get(saved.activeCardId) ?? null)
    : null

  const isFinished = saved.status === 'won' || saved.status === 'lost'
  const score = saved.guessHistory.filter(Boolean).length
  const mistakes = saved.guessHistory.filter((g) => !g).length

  const restoredGame: GameState = {
    ...baseGame,
    status: saved.status,
    timeline,
    drawPile: isFinished ? [] : drawPile,
    activeCard: isFinished ? null : activeCard,
    lives: saved.lives,
    guessHistory: saved.guessHistory,
    players: [
      {
        ...baseGame.players[0],
        score,
        mistakes,
      },
    ],
    turnNumber: saved.guessHistory.length + 1,
  }

  return {
    game: restoredGame,
    elapsedSeconds: saved.elapsedSeconds,
    roundFinished: isFinished,
    showResults: isFinished,
  }
}

interface SoloGameStore {
  initialized: boolean
  dateKey: string
  uiMode: 'daily' | 'chapter'
  chapter: ChapterId
  difficultyFilter: CardDifficulty | null
  game: GameState
  elapsedSeconds: number
  turnStartedAtMs: number
  newlyPlacedCardId: string | null
  correctToastCard: HistoricalCard | null
  pendingNote: PendingRevealNote | null
  inspectedCard: HistoricalCard | null
  roundFinished: boolean
  showHowToPlay: boolean
  showResults: boolean
  dailyStats: DailyStats
  announcement: string

  initClient: () => void
  selectDailyMode: () => void
  selectChapterMode: (
    chapter: ChapterId,
    difficultyFilter?: CardDifficulty | null
  ) => void
  setDifficultyFilter: (difficultyFilter: CardDifficulty | null) => void
  replayChapter: () => void
  placeCardAtSlot: (slotIndex: number) => void
  dismissPendingNote: () => void
  dismissCorrectToast: () => void
  inspectCard: (card: HistoricalCard | null) => void
  tickTimer: () => void
  setShowHowToPlay: (open: boolean) => void
  setShowResults: (open: boolean) => void
  setAnnouncement: (message: string) => void
  syncDailyStatsFromStorage: () => void
}

let toastTimerId: number | null = null
let resultTimerId: number | null = null

function clearFeedbackTimers(): void {
  if (typeof window === 'undefined') return
  if (toastTimerId !== null) {
    window.clearTimeout(toastTimerId)
    toastTimerId = null
  }
  if (resultTimerId !== null) {
    window.clearTimeout(resultTimerId)
    resultTimerId = null
  }
}

const INITIAL_FALLBACK_DATE = '2026-11-29'
const INITIAL_FALLBACK_GAME = createGame({
  mode: 'solo-daily',
  dateKey: INITIAL_FALLBACK_DATE,
  nowMs: 0,
})

export const useGameStore = create<SoloGameStore>((set, get) => ({
  initialized: false,
  dateKey: INITIAL_FALLBACK_DATE,
  uiMode: 'daily',
  chapter: 1,
  difficultyFilter: null,
  game: INITIAL_FALLBACK_GAME,
  elapsedSeconds: 0,
  turnStartedAtMs: 0,
  newlyPlacedCardId: null,
  correctToastCard: null,
  pendingNote: null,
  inspectedCard: null,
  roundFinished: false,
  showHowToPlay: false,
  showResults: false,
  dailyStats: DEFAULT_DAILY_STATS,
  announcement: '',

  initClient: () => {
    if (get().initialized) return
    clearFeedbackTimers()
    const todayKey = getLocalDateKey()
    const stats = loadDailyStats()
    const restored = hydrateDailyGame(todayKey)
    set({
      initialized: true,
      dateKey: todayKey,
      uiMode: 'daily',
      game: restored.game,
      elapsedSeconds: restored.elapsedSeconds,
      turnStartedAtMs: restored.roundFinished ? 0 : Date.now(),
      roundFinished: restored.roundFinished,
      showResults: restored.showResults,
      dailyStats: stats,
      newlyPlacedCardId: null,
      correctToastCard: null,
      pendingNote: null,
      inspectedCard: null,
      announcement: `Daily Quest loaded for ${todayKey}.`,
    })
  },

  selectDailyMode: () => {
    clearFeedbackTimers()
    const todayKey = getLocalDateKey()
    const restored = hydrateDailyGame(todayKey)
    set({
      dateKey: todayKey,
      uiMode: 'daily',
      game: restored.game,
      elapsedSeconds: restored.elapsedSeconds,
      turnStartedAtMs: restored.roundFinished ? 0 : Date.now(),
      roundFinished: restored.roundFinished,
      showResults: restored.showResults,
      newlyPlacedCardId: null,
      correctToastCard: null,
      pendingNote: null,
      inspectedCard: null,
      announcement: `Switched to Daily Quest for ${todayKey}.`,
    })
  },

  selectChapterMode: (chapter, difficultyFilter) => {
    clearFeedbackTimers()
    const current = get()
    if (current.uiMode === 'daily' && !current.roundFinished) {
      saveDailySnapshot(current.game, current.elapsedSeconds)
    }

    const nextFilter =
      difficultyFilter !== undefined ? difficultyFilter : current.difficultyFilter
    const freshGame = createGame({
      mode: 'solo-chapter',
      chapter,
      difficultyFilter: nextFilter,
      nowMs: Date.now(),
    })

    set({
      uiMode: 'chapter',
      chapter,
      difficultyFilter: nextFilter,
      game: freshGame,
      elapsedSeconds: 0,
      turnStartedAtMs: Date.now(),
      newlyPlacedCardId: null,
      correctToastCard: null,
      pendingNote: null,
      inspectedCard: null,
      roundFinished: false,
      showResults: false,
      announcement: `Started Chapter ${chapter} Study Mode with ${freshGame.totalMysteryCards} mystery cards.`,
    })
  },

  setDifficultyFilter: (difficultyFilter) => {
    const { chapter, selectChapterMode } = get()
    selectChapterMode(chapter, difficultyFilter)
  },

  replayChapter: () => {
    const { chapter, difficultyFilter } = get()
    clearFeedbackTimers()
    const freshGame = createGame({
      mode: 'solo-chapter',
      chapter,
      difficultyFilter,
      nowMs: Date.now(),
    })
    set({
      uiMode: 'chapter',
      game: freshGame,
      elapsedSeconds: 0,
      turnStartedAtMs: Date.now(),
      newlyPlacedCardId: null,
      correctToastCard: null,
      pendingNote: null,
      inspectedCard: null,
      roundFinished: false,
      showResults: false,
      announcement: `Restarted Chapter ${chapter}.`,
    })
  },

  placeCardAtSlot: (slotIndex) => {
    const state = get()
    const activeCard = state.game.activeCard
    if (
      !activeCard ||
      state.pendingNote ||
      state.roundFinished ||
      state.game.status !== 'playing'
    ) {
      return
    }

    const nowMs = Date.now()
    const responseTimeMs =
      state.turnStartedAtMs > 0 ? Math.max(0, nowMs - state.turnStartedAtMs) : 0

    const nextGame = applyMove(state.game, {
      type: 'PLACE_CARD',
      playerId: state.game.players[0].id,
      cardId: activeCard.id,
      slotIndex,
      nowMs,
      responseTimeMs,
    })

    const outcome = nextGame.lastOutcome
    const isCorrect = Boolean(outcome?.isCorrect)
    const isEnding = nextGame.status !== 'playing'
    const livesRemaining = nextGame.lives ?? SOLO_MAX_LIVES
    const currentStreak = nextGame.players[0]?.streak ?? 0

    playWoodTap()
    if (isCorrect) {
      playSuccessChime(currentStreak)
      if (!isEnding && typeof window !== 'undefined') {
        window.setTimeout(() => playPaperSlide(), 220)
      }
    } else {
      playWrongThud()
    }

    clearFeedbackTimers()

    if (state.uiMode === 'daily') {
      saveDailySnapshot(nextGame, state.elapsedSeconds)
      if (isEnding) {
        const won = nextGame.status === 'won'
        set((prev) => ({
          dailyStats: recordDailyOutcome(prev.dailyStats, state.dateKey, won),
        }))
      }
    }

    if (isEnding) {
      const score = nextGame.guessHistory.filter(Boolean).length
      const maxScore = nextGame.totalMysteryCards
      const accuracyPct =
        maxScore > 0 ? Math.round((score / maxScore) * 100) : 0
      const authState = useAuthStore.getState()
      const authUser = authState.user

      const nextProgress = recordRoundProgress({
        chapter: state.uiMode === 'chapter' ? state.chapter : null,
        correctCount: score,
        attemptedCount: nextGame.guessHistory.length,
        maxScore,
        completed: nextGame.status === 'won',
        isGuest: !authUser,
        dailyOutcome:
          state.uiMode === 'daily'
            ? { won: nextGame.status === 'won' }
            : undefined,
      })
      void authState.syncProgressToAccount(nextProgress)

      void useLeaderboardStore.getState().recordEntry({
        id:
          state.uiMode === 'daily'
            ? `${authUser ? `${authUser.id}-` : ''}daily-${state.dateKey}`
            : `ch-${state.chapter}-${nextGame.id}`,
        nickname: authUser?.displayName || nextGame.players[0]?.name || 'Student',
        sectionCode: authUser?.sectionCode ?? undefined,
        userId: authUser?.id,
        userEmail: authUser?.email,
        isVerified: Boolean(authUser?.isVerified),
        mode: state.uiMode === 'daily' ? 'daily' : 'chapter',
        chapter: state.uiMode === 'chapter' ? state.chapter : null,
        score,
        maxScore,
        accuracyPct,
        totalTimeMs: state.elapsedSeconds * 1000,
        dateKey: state.uiMode === 'daily' ? state.dateKey : undefined,
      })
    }

    if (isCorrect) {
      if (typeof window !== 'undefined') {
        toastTimerId = window.setTimeout(() => {
          set({ correctToastCard: null })
          toastTimerId = null
        }, 6000)

        if (isEnding) {
          const reduced =
            typeof window.matchMedia === 'function' &&
            window.matchMedia('(prefers-reduced-motion: reduce)').matches
          resultTimerId = window.setTimeout(
            () => {
              set({ showResults: true })
              resultTimerId = null
            },
            reduced ? 150 : 900
          )
        }
      }

      set({
        game: nextGame,
        turnStartedAtMs: isEnding ? 0 : Date.now(),
        newlyPlacedCardId: activeCard.id,
        correctToastCard: activeCard,
        inspectedCard: null,
        roundFinished: isEnding,
        announcement: `Correct placement! ${activeCard.title} placed at ${activeCard.displayDate}. ${livesRemaining} of ${SOLO_MAX_LIVES} hearts remaining.`,
      })
      return
    }

    // Wrong placement: pause on Historical Note while card sits at true position
    set({
      game: nextGame,
      turnStartedAtMs: 0,
      newlyPlacedCardId: activeCard.id,
      correctToastCard: null,
      inspectedCard: null,
      pendingNote: {
        card: activeCard,
        isRoundEnding: isEnding,
      },
      announcement: `Incorrect placement. ${activeCard.title} moved to its true chronological position: ${activeCard.displayDate}. ${livesRemaining} of ${SOLO_MAX_LIVES} hearts remaining.`,
    })
  },

  dismissPendingNote: () => {
    const state = get()
    if (!state.pendingNote) return
    const ending = state.pendingNote.isRoundEnding
    if (!ending && state.game.activeCard) {
      playPaperSlide()
    }
    set({
      pendingNote: null,
      turnStartedAtMs: ending ? 0 : Date.now(),
      roundFinished: ending,
      showResults: ending,
      announcement: ending
        ? 'Round complete. Results summary opened.'
        : state.game.activeCard
          ? `Next mystery card: ${state.game.activeCard.title}`
          : '',
    })
  },

  dismissCorrectToast: () => set({ correctToastCard: null }),

  inspectCard: (card) =>
    set((prev) => ({
      inspectedCard: prev.inspectedCard?.id === card?.id ? null : card,
    })),

  tickTimer: () => {
    const s = get()
    if (
      !s.initialized ||
      s.roundFinished ||
      s.pendingNote !== null ||
      s.showHowToPlay ||
      s.showResults ||
      !s.game.activeCard
    ) {
      return
    }
    set({ elapsedSeconds: s.elapsedSeconds + 1 })
  },

  setShowHowToPlay: (open) => set({ showHowToPlay: open }),
  setShowResults: (open) => set({ showResults: open }),
  setAnnouncement: (announcement) => set({ announcement }),
  syncDailyStatsFromStorage: () => set({ dailyStats: loadDailyStats() }),
}))
