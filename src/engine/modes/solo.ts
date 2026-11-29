import { buildChapterDeck, buildDailyDeck, NATIVE_CARDS } from '../deck'
import { createRng } from '../rng'
import type {
  ChapterId,
  CreateGameOptions,
  GameState,
  MoveOutcome,
  PlacementResolution,
  PlayerState,
} from '../types'

export const SOLO_MAX_LIVES = 3
export const DAILY_MYSTERY_COUNT = 8

export function createSoloGameState(options: CreateGameOptions): GameState {
  const isDaily = options.mode === 'solo-daily'
  const dateKey = options.dateKey ?? '2026-01-01'
  const chapter: ChapterId | null = isDaily
    ? null
    : ((options.chapter ?? 1) as ChapterId)

  const seed =
    options.seed ??
    (isDaily
      ? `daily-${dateKey}`
      : `chapter-${chapter}-${options.difficultyFilter ?? 'all'}-${options.nowMs ?? 1}`)

  const cardsPool = options.cards ?? NATIVE_CARDS
  const prepared = isDaily
    ? buildDailyDeck(dateKey, cardsPool)
    : buildChapterDeck(
        chapter ?? 1,
        createRng(seed),
        cardsPool,
        options.difficultyFilter ?? null
      )

  const [firstCard, ...restCards] = prepared.cards
  const nowMs = options.nowMs ?? 0

  const player: PlayerState = {
    id: 'solo-player',
    name: options.playerName?.trim() || 'Student',
    kind: 'human',
    isHost: true,
    hand: [],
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
    mode: isDaily ? 'solo-daily' : 'solo-chapter',
    seed,
    dateKey: isDaily ? dateKey : null,
    chapter,
    status: firstCard ? 'playing' : 'won',
    timeline: [
      {
        card: prepared.seedCard,
        isSeed: true,
        placedByPlayerId: 'seed',
        wasCorrect: true,
        placedOrder: 0,
      },
    ],
    drawPile: restCards,
    activeCard: firstCard ?? null,
    players: [player],
    currentTurnIndex: 0,
    lives: SOLO_MAX_LIVES,
    maxLives: SOLO_MAX_LIVES,
    totalMysteryCards: prepared.cards.length,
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

export function applySoloMoveStep(
  state: GameState,
  resolution: PlacementResolution
): GameState {
  const player = state.players[0]
  if (!player) {
    throw new Error('Solo state is missing player.')
  }

  const prevLives = state.lives ?? SOLO_MAX_LIVES
  const nextLives = resolution.isCorrect
    ? prevLives
    : Math.max(0, prevLives - 1)

  const nextStreak = resolution.isCorrect ? player.streak + 1 : 0
  const updatedPlayer: PlayerState = {
    ...player,
    score: resolution.isCorrect ? player.score + 1 : player.score,
    streak: nextStreak,
    bestStreak: Math.max(player.bestStreak, nextStreak),
    mistakes: resolution.isCorrect ? player.mistakes : player.mistakes + 1,
    totalTimeMs: player.totalTimeMs + resolution.responseTimeMs,
  }

  const nextGuessHistory = [...state.guessHistory, resolution.isCorrect]
  const [nextActive, ...nextDrawPile] = state.drawPile

  const isOutOfLives = nextLives <= 0
  const isDeckFinished = !nextActive
  const nextStatus = isOutOfLives
    ? 'lost'
    : isDeckFinished
      ? 'won'
      : 'playing'

  const outcome: MoveOutcome = {
    moveNumber: state.moveLog.length + 1,
    playerId: player.id,
    playerName: player.name,
    card: resolution.card,
    chosenSlotIndex: resolution.chosenSlotIndex,
    insertedSlotIndex: resolution.insertedSlotIndex,
    isCorrect: resolution.isCorrect,
    penaltyCardDrawn: null,
    livesAfterMove: nextLives,
    responseTimeMs: resolution.responseTimeMs,
  }

  return {
    ...state,
    status: nextStatus,
    timeline: resolution.nextTimeline,
    drawPile: nextStatus === 'playing' ? nextDrawPile : [],
    activeCard: nextStatus === 'playing' ? (nextActive ?? null) : null,
    players: [updatedPlayer],
    lives: nextLives,
    guessHistory: nextGuessHistory,
    moveLog: [...state.moveLog, outcome],
    lastOutcome: outcome,
    winnerId: nextStatus === 'won' ? player.id : null,
    turnNumber: state.turnNumber + 1,
    updatedAt: resolution.nowMs,
  }
}
