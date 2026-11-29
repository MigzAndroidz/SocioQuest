import { buildRaceDeck, NATIVE_CARDS } from '../deck'
import { createRng } from '../rng'
import type {
  AiSkill,
  CreateGameOptions,
  GameState,
  MoveOutcome,
  PlacementResolution,
  PlayerState,
} from '../types'

export const VERSUS_AI_HAND_SIZE = 4

export const AI_OPPONENT_NAMES: Record<AiSkill, string> = {
  easy: 'Katipunero Bot',
  medium: 'Ilustrado Scholar',
  hard: 'Archivist Supremo',
}

export function createVersusAiGameState(options: CreateGameOptions): GameState {
  const aiSkill: AiSkill = options.aiSkill ?? 'medium'
  const seed = options.seed ?? `vs-ai-${aiSkill}-${options.nowMs ?? 1}`
  const rng = createRng(seed)
  const cardsPool = options.cards ?? NATIVE_CARDS

  const prepared = buildRaceDeck(rng, {
    chapter: options.chapter ?? null,
    cards: cardsPool,
    playerCount: 2,
  })

  const humanHand = prepared.cards.slice(0, VERSUS_AI_HAND_SIZE)
  const aiHand = prepared.cards.slice(
    VERSUS_AI_HAND_SIZE,
    VERSUS_AI_HAND_SIZE * 2
  )
  const drawPile = prepared.cards.slice(VERSUS_AI_HAND_SIZE * 2)
  const nowMs = options.nowMs ?? 0

  const human: PlayerState = {
    id: 'player-1',
    name: options.playerName?.trim() || 'Student',
    kind: 'human',
    isHost: true,
    hand: humanHand,
    score: 0,
    streak: 0,
    bestStreak: 0,
    mistakes: 0,
    totalTimeMs: 0,
    connected: true,
    disconnectedAt: null,
    forfeited: false,
  }

  const ai: PlayerState = {
    id: 'ai-bot',
    name: AI_OPPONENT_NAMES[aiSkill],
    kind: 'ai',
    aiSkill,
    isHost: false,
    hand: aiHand,
    score: 0,
    streak: 0,
    bestStreak: 0,
    mistakes: 0,
    totalTimeMs: 0,
    connected: true,
    disconnectedAt: null,
    forfeited: false,
  }

  return {
    id: `game-${seed}`,
    mode: 'versus-ai',
    seed,
    dateKey: null,
    chapter: options.chapter ?? null,
    status: 'playing',
    timeline: [
      {
        card: prepared.seedCard,
        isSeed: true,
        placedByPlayerId: 'seed',
        wasCorrect: true,
        placedOrder: 0,
      },
    ],
    drawPile,
    activeCard: null,
    players: [human, ai],
    currentTurnIndex: 0,
    lives: null,
    maxLives: null,
    totalMysteryCards: VERSUS_AI_HAND_SIZE,
    guessHistory: [],
    moveLog: [],
    lastOutcome: null,
    winnerId: null,
    turnNumber: 1,
    turnDurationMs: null,
    turnExpiresAt: null,
    createdAt: nowMs,
    updatedAt: nowMs,
  }
}

export function applyVersusAiMoveStep(
  state: GameState,
  resolution: PlacementResolution
): GameState {
  const activeIdx = state.currentTurnIndex
  const activePlayer = state.players[activeIdx]
  if (!activePlayer) {
    throw new Error('Vs AI state has invalid turn index.')
  }

  const remainingHand = activePlayer.hand.filter(
    (c) => c.id !== resolution.card.id
  )

  let penaltyCardDrawn: typeof resolution.card | null = null
  let nextDrawPile = state.drawPile

  if (!resolution.isCorrect) {
    if (state.drawPile.length > 0) {
      const [drawn, ...rest] = state.drawPile
      penaltyCardDrawn = drawn ?? null
      nextDrawPile = rest
    } else {
      // Find an unused reserve card from NATIVE_CARDS so a mistake never empties the hand
      const usedIds = new Set([
        ...state.timeline.map((t) => t.card.id),
        ...state.players.flatMap((p) => p.hand.map((c) => c.id)),
      ])
      const candidate =
        (state.chapter
          ? NATIVE_CARDS.filter((c) => c.chapter === state.chapter)
          : NATIVE_CARDS
        ).find((c) => !usedIds.has(c.id)) ??
        NATIVE_CARDS.find((c) => !usedIds.has(c.id))

      if (candidate) {
        penaltyCardDrawn = candidate
      }
    }
  }

  const nextHand = penaltyCardDrawn
    ? [...remainingHand, penaltyCardDrawn]
    : remainingHand

  const nextStreak = resolution.isCorrect ? activePlayer.streak + 1 : 0
  const updatedPlayers = state.players.map((p, idx) =>
    idx === activeIdx
      ? {
          ...p,
          hand: nextHand,
          score: resolution.isCorrect ? p.score + 1 : p.score,
          streak: nextStreak,
          bestStreak: Math.max(p.bestStreak, nextStreak),
          mistakes: resolution.isCorrect ? p.mistakes : p.mistakes + 1,
          totalTimeMs: p.totalTimeMs + resolution.responseTimeMs,
        }
      : p
  )

  const hasWon = Boolean(resolution.isCorrect && nextHand.length === 0)
  const outcome: MoveOutcome = {
    moveNumber: state.moveLog.length + 1,
    playerId: activePlayer.id,
    playerName: activePlayer.name,
    card: resolution.card,
    chosenSlotIndex: resolution.chosenSlotIndex,
    insertedSlotIndex: resolution.insertedSlotIndex,
    isCorrect: resolution.isCorrect,
    penaltyCardDrawn,
    livesAfterMove: null,
    responseTimeMs: resolution.responseTimeMs,
  }

  return {
    ...state,
    status: hasWon ? 'finished' : 'playing',
    timeline: resolution.nextTimeline,
    drawPile: nextDrawPile,
    players: updatedPlayers,
    currentTurnIndex: hasWon
      ? activeIdx
      : (activeIdx + 1) % updatedPlayers.length,
    moveLog: [...state.moveLog, outcome],
    lastOutcome: outcome,
    winnerId: hasWon ? activePlayer.id : null,
    turnNumber: state.turnNumber + 1,
    updatedAt: resolution.nowMs,
  }
}
