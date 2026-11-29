'use client'

import { create } from 'zustand'
import {
  applyMove,
  chooseAiMove,
  computePlayerAccuracy,
  createGame,
  createRng,
  type AiSkill,
  type ChapterId,
  type GameState,
  type HistoricalCard,
} from '../engine'
import { useAuthStore } from './authStore'
import { useLeaderboardStore } from './leaderboardStore'
import { recordRoundProgress } from './soloPersistence'
import {
  playPaperSlide,
  playSuccessChime,
  playWoodTap,
  playWrongThud,
} from '../utils/soundEffects'

function recordVersusAiFinish(nextGame: GameState): void {
  const humanAfter = nextGame.players[0]
  if (!humanAfter) return

  const authState = useAuthStore.getState()
  const authUser = authState.user
  const attempted = humanAfter.score + humanAfter.mistakes

  const nextProgress = recordRoundProgress({
    chapter: nextGame.chapter,
    correctCount: humanAfter.score,
    attemptedCount: attempted,
    maxScore: Math.max(1, attempted),
    completed: nextGame.winnerId === humanAfter.id,
    isGuest: !authUser,
  })
  void authState.syncProgressToAccount(nextProgress)

  void useLeaderboardStore.getState().recordEntry({
    id: `vsai-${nextGame.id}`,
    nickname: authUser?.displayName || humanAfter.name,
    sectionCode: authUser?.sectionCode ?? undefined,
    userId: authUser?.id,
    userEmail: authUser?.email,
    isVerified: Boolean(authUser?.isVerified),
    mode: 'versus-ai',
    chapter: nextGame.chapter,
    score: humanAfter.score,
    maxScore: Math.max(1, attempted),
    accuracyPct: computePlayerAccuracy(humanAfter),
    totalTimeMs: humanAfter.totalTimeMs,
  })
}

export interface RaceMoveFeedback {
  moveNumber: number
  playerId: string
  playerName: string
  card: HistoricalCard
  isCorrect: boolean
  drewPenalty: boolean
  responseTimeMs: number
}

interface VersusAiStore {
  initialized: boolean
  aiSkill: AiSkill
  chapterFilter: ChapterId | null
  game: GameState
  selectedCardId: string | null
  turnStartedAtMs: number
  aiThinking: boolean
  newlyPlacedCardId: string | null
  lastFeedback: RaceMoveFeedback | null
  inspectedCard: HistoricalCard | null
  showResults: boolean
  showHowToPlay: boolean
  announcement: string

  initMatch: (opts?: {
    aiSkill?: AiSkill
    chapterFilter?: ChapterId | null
  }) => void
  setAiSkill: (aiSkill: AiSkill) => void
  setChapterFilter: (chapterFilter: ChapterId | null) => void
  selectCard: (cardId: string) => void
  placeSelectedCardAtSlot: (slotIndex: number) => void
  executeAiTurn: () => void
  inspectCard: (card: HistoricalCard | null) => void
  setShowResults: (open: boolean) => void
  setShowHowToPlay: (open: boolean) => void
  setAnnouncement: (message: string) => void
}

let aiTimerId: number | null = null

function clearAiTimer(): void {
  if (typeof window === 'undefined') return
  if (aiTimerId !== null) {
    window.clearTimeout(aiTimerId)
    aiTimerId = null
  }
}

const INITIAL_VS_AI_GAME = createGame({
  mode: 'versus-ai',
  chapter: 1,
  aiSkill: 'medium',
  seed: 'initial-vs-ai',
  nowMs: 0,
})

export const useVersusAiStore = create<VersusAiStore>((set, get) => ({
  initialized: false,
  aiSkill: 'medium',
  chapterFilter: 1,
  game: INITIAL_VS_AI_GAME,
  selectedCardId: INITIAL_VS_AI_GAME.players[0]?.hand[0]?.id ?? null,
  turnStartedAtMs: 0,
  aiThinking: false,
  newlyPlacedCardId: null,
  lastFeedback: null,
  inspectedCard: null,
  showResults: false,
  showHowToPlay: false,
  announcement: '',

  initMatch: (opts) => {
    clearAiTimer()
    const state = get()
    const aiSkill = opts?.aiSkill ?? state.aiSkill
    const chapterFilter =
      opts?.chapterFilter !== undefined
        ? opts.chapterFilter
        : state.chapterFilter
    const nowMs = Date.now()
    const fresh = createGame({
      mode: 'versus-ai',
      aiSkill,
      chapter: chapterFilter,
      seed: `vsai-${aiSkill}-${chapterFilter ?? 'all'}-${nowMs}`,
      nowMs,
    })

    set({
      initialized: true,
      aiSkill,
      chapterFilter,
      game: fresh,
      selectedCardId: fresh.players[0]?.hand[0]?.id ?? null,
      turnStartedAtMs: nowMs,
      aiThinking: false,
      newlyPlacedCardId: null,
      lastFeedback: null,
      inspectedCard: null,
      showResults: false,
      announcement: `Started Vs AI race against ${fresh.players[1].name}. Your turn with 4 cards.`,
    })
  },

  setAiSkill: (aiSkill) => {
    get().initMatch({ aiSkill })
  },

  setChapterFilter: (chapterFilter) => {
    get().initMatch({ chapterFilter })
  },

  selectCard: (cardId) => {
    playPaperSlide()
    set({ selectedCardId: cardId })
  },

  placeSelectedCardAtSlot: (slotIndex) => {
    const state = get()
    if (
      state.game.status !== 'playing' ||
      state.game.currentTurnIndex !== 0 ||
      state.aiThinking
    ) {
      return
    }

    const human = state.game.players[0]
    const activeCard =
      human.hand.find((c) => c.id === state.selectedCardId) ?? human.hand[0]
    if (!activeCard) return

    const nowMs = Date.now()
    const responseTimeMs =
      state.turnStartedAtMs > 0
        ? Math.max(0, nowMs - state.turnStartedAtMs)
        : 0

    const nextGame = applyMove(state.game, {
      type: 'PLACE_CARD',
      playerId: human.id,
      cardId: activeCard.id,
      slotIndex,
      nowMs,
      responseTimeMs,
    })

    const outcome = nextGame.lastOutcome!
    const nextHumanHand = nextGame.players[0].hand
    const isFinished = nextGame.status === 'finished'

    playWoodTap()
    if (outcome.isCorrect) {
      playSuccessChime(nextGame.players[0]?.streak ?? 1)
    } else {
      playWrongThud()
    }

    const feedback: RaceMoveFeedback = {
      moveNumber: outcome.moveNumber,
      playerId: human.id,
      playerName: human.name,
      card: activeCard,
      isCorrect: outcome.isCorrect,
      drewPenalty: outcome.penaltyCardDrawn !== null,
      responseTimeMs,
    }

    set({
      game: nextGame,
      selectedCardId: nextHumanHand[0]?.id ?? null,
      newlyPlacedCardId: activeCard.id,
      lastFeedback: feedback,
      inspectedCard: null,
      aiThinking: !isFinished && nextGame.currentTurnIndex === 1,
      showResults: isFinished,
      announcement: outcome.isCorrect
        ? `Correct! ${activeCard.title} cleared from your hand. ${nextHumanHand.length} cards left.`
        : `Wrong placement! ${activeCard.title} moved to ${activeCard.displayDate} and you drew 1 penalty card (${nextHumanHand.length} left).`,
    })

    if (isFinished) {
      recordVersusAiFinish(nextGame)
    }

    if (!isFinished && nextGame.currentTurnIndex === 1 && typeof window !== 'undefined') {
      clearAiTimer()
      const reduced =
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
      aiTimerId = window.setTimeout(
        () => {
          aiTimerId = null
          get().executeAiTurn()
        },
        reduced ? 150 : 850
      )
    }
  },

  executeAiTurn: () => {
    const state = get()
    if (state.game.status !== 'playing' || state.game.currentTurnIndex !== 1) {
      set({ aiThinking: false })
      return
    }

    const aiPlayer = state.game.players[1]
    const aiRng = createRng(`${state.game.seed}-ai-turn-${state.game.turnNumber}`)
    const simulatedAiMs =
      state.aiSkill === 'hard' ? 750 : state.aiSkill === 'medium' ? 950 : 1200

    const move = chooseAiMove(state.game, aiRng, Date.now())
    const nextGame = applyMove(state.game, {
      ...move,
      responseTimeMs: simulatedAiMs,
    })

    const outcome = nextGame.lastOutcome!
    const nextAiHand = nextGame.players[1].hand
    const isFinished = nextGame.status === 'finished'

    const feedback: RaceMoveFeedback = {
      moveNumber: outcome.moveNumber,
      playerId: aiPlayer.id,
      playerName: aiPlayer.name,
      card: outcome.card,
      isCorrect: outcome.isCorrect,
      drewPenalty: outcome.penaltyCardDrawn !== null,
      responseTimeMs: simulatedAiMs,
    }

    set({
      game: nextGame,
      turnStartedAtMs: Date.now(),
      aiThinking: false,
      newlyPlacedCardId: outcome.card.id,
      lastFeedback: feedback,
      showResults: isFinished,
      announcement: outcome.isCorrect
        ? `${aiPlayer.name} placed ${outcome.card.title} correctly (${nextAiHand.length} cards left). Your turn!`
        : `${aiPlayer.name} missed ${outcome.card.title} and drew a penalty card (${nextAiHand.length} cards left). Your turn!`,
    })

    if (isFinished) {
      recordVersusAiFinish(nextGame)
    }
  },

  inspectCard: (card) =>
    set((prev) => ({
      inspectedCard: prev.inspectedCard?.id === card?.id ? null : card,
    })),

  setShowResults: (open) => set({ showResults: open }),
  setShowHowToPlay: (open) => set({ showHowToPlay: open }),
  setAnnouncement: (announcement) => set({ announcement }),
}))
