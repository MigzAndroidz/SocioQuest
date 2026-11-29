import { getDateSortKey } from './deck'
import {
  applyMultiplayerMoveStep,
  createMultiplayerGameState,
} from './modes/multiplayer'
import { applySoloMoveStep, createSoloGameState } from './modes/solo'
import {
  applyVersusAiMoveStep,
  createVersusAiGameState,
} from './modes/versusAI'
import type {
  CreateGameOptions,
  GameState,
  HistoricalCard,
  MoveAction,
  PlayerState,
  TimelineEntry,
} from './types'

export function compareCardsByDate(
  a: HistoricalCard,
  b: HistoricalCard
): number {
  return getDateSortKey(a) - getDateSortKey(b)
}

/**
 * Checks whether placing `candidate` at `slotIndex` (0..timeline.length)
 * preserves non-decreasing chronological order. Equal ISO dates are valid
 * immediately before, between, or after matching-date cards.
 */
export function isValidPlacement(
  timeline: readonly TimelineEntry[],
  candidate: HistoricalCard,
  slotIndex: number
): boolean {
  if (!Number.isInteger(slotIndex) || slotIndex < 0 || slotIndex > timeline.length) {
    return false
  }

  const candKey = getDateSortKey(candidate)
  const leftKey =
    slotIndex > 0 ? getDateSortKey(timeline[slotIndex - 1].card) : null
  const rightKey =
    slotIndex < timeline.length ? getDateSortKey(timeline[slotIndex].card) : null

  if (leftKey !== null && leftKey > candKey) {
    return false
  }
  if (rightKey !== null && candKey > rightKey) {
    return false
  }
  return true
}

export function getValidSlotIndices(
  timeline: readonly TimelineEntry[],
  candidate: HistoricalCard
): number[] {
  const valid: number[] = []
  for (let i = 0; i <= timeline.length; i += 1) {
    if (isValidPlacement(timeline, candidate, i)) {
      valid.push(i)
    }
  }
  return valid
}

/**
 * Returns the canonical chronological insertion index for a card on the timeline.
 */
export function getCanonicalSlotIndex(
  timeline: readonly TimelineEntry[],
  candidate: HistoricalCard
): number {
  const candKey = getDateSortKey(candidate)
  const idx = timeline.findIndex(
    (entry) => getDateSortKey(entry.card) > candKey
  )
  return idx === -1 ? timeline.length : idx
}

/**
 * Inserts a card chronologically into the timeline. When the player's chosen
 * slot is valid (including equal-ISO-date slots), honors chosenSlotIndex;
 * otherwise auto-inserts into the true chronological slot so learners see
 * the accurate order.
 */
export function insertCardInTruePosition(
  timeline: readonly TimelineEntry[],
  entry: TimelineEntry,
  chosenSlotIndex?: number
): { nextTimeline: TimelineEntry[]; insertedSlotIndex: number; isCorrect: boolean } {
  const isCorrect =
    chosenSlotIndex !== undefined &&
    isValidPlacement(timeline, entry.card, chosenSlotIndex)

  const insertedSlotIndex =
    isCorrect && chosenSlotIndex !== undefined
      ? chosenSlotIndex
      : getCanonicalSlotIndex(timeline, entry.card)

  const nextTimeline = [
    ...timeline.slice(0, insertedSlotIndex),
    { ...entry, wasCorrect: isCorrect },
    ...timeline.slice(insertedSlotIndex),
  ]

  return { nextTimeline, insertedSlotIndex, isCorrect }
}

/**
 * Single Source of Truth game initializer across Solo, Vs AI, and Multiplayer.
 */
export function createGame(options: CreateGameOptions): GameState {
  switch (options.mode) {
    case 'solo-daily':
    case 'solo-chapter':
      return createSoloGameState(options)
    case 'versus-ai':
      return createVersusAiGameState(options)
    case 'multiplayer':
      return createMultiplayerGameState(options)
    default: {
      const exhaustive: never = options.mode
      throw new Error(`Unsupported game mode: ${String(exhaustive)}`)
    }
  }
}

/**
 * Single Source of Truth move reducer across Solo, Vs AI, and Multiplayer.
 */
export function applyMove(state: GameState, action: MoveAction): GameState {
  if (state.status !== 'playing') {
    throw new Error(`Cannot apply move when game status is "${state.status}".`)
  }

  const activePlayer = state.players[state.currentTurnIndex]
  if (!activePlayer || activePlayer.id !== action.playerId) {
    throw new Error(
      `It is not player "${action.playerId}"'s turn (expected "${activePlayer?.id ?? 'none'}").`
    )
  }

  if (action.slotIndex < 0 || action.slotIndex > state.timeline.length) {
    throw new Error(
      `Invalid slotIndex ${action.slotIndex}; must be within 0..${state.timeline.length}.`
    )
  }

  let cardToPlace: HistoricalCard | undefined

  if (state.mode === 'solo-daily' || state.mode === 'solo-chapter') {
    if (!state.activeCard || state.activeCard.id !== action.cardId) {
      throw new Error(
        `Card "${action.cardId}" is not the active solo mystery card.`
      )
    }
    cardToPlace = state.activeCard
  } else {
    cardToPlace = activePlayer.hand.find((c) => c.id === action.cardId)
    if (!cardToPlace) {
      throw new Error(
        `Card "${action.cardId}" is not in player "${activePlayer.id}"'s hand.`
      )
    }
  }

  const placedOrder = state.moveLog.length + 1
  const { nextTimeline, insertedSlotIndex, isCorrect } =
    insertCardInTruePosition(
      state.timeline,
      {
        card: cardToPlace,
        isSeed: false,
        placedByPlayerId: activePlayer.id,
        wasCorrect: true,
        placedOrder,
      },
      action.slotIndex
    )

  const nowMs = action.nowMs ?? state.updatedAt + 1
  const responseTimeMs =
    action.responseTimeMs !== undefined
      ? Math.max(0, action.responseTimeMs)
      : action.nowMs !== undefined
        ? Math.max(0, action.nowMs - state.updatedAt)
        : 0

  const resolution = {
    card: cardToPlace,
    chosenSlotIndex: action.slotIndex,
    insertedSlotIndex,
    isCorrect,
    nextTimeline,
    nowMs,
    responseTimeMs,
  }

  switch (state.mode) {
    case 'solo-daily':
    case 'solo-chapter':
      return applySoloMoveStep(state, resolution)
    case 'versus-ai':
      return applyVersusAiMoveStep(state, resolution)
    case 'multiplayer':
      return applyMultiplayerMoveStep(state, resolution)
    default: {
      const exhaustive: never = state.mode
      throw new Error(`Unsupported game mode: ${String(exhaustive)}`)
    }
  }
}

export interface HostMoveIntent {
  playerId: string
  cardId: string
  slotIndex: number
}

export type HostMoveAdjudication =
  | { accepted: true; state: GameState }
  | { accepted: false; reason: string; state: GameState }

/**
 * Host-authoritative gate validating incoming peer MoveIntents before applying.
 * Rejects non-host adjudication, finished games, out-of-turn players, or invalid slots/cards.
 */
export function processHostMoveIntent(
  state: GameState,
  hostId: string,
  intent: HostMoveIntent,
  nowMs: number
): HostMoveAdjudication {
  if (state.mode !== 'multiplayer') {
    return {
      accepted: false,
      reason: 'Host move adjudication is only valid for multiplayer matches.',
      state,
    }
  }
  if (state.status !== 'playing') {
    return {
      accepted: false,
      reason: `Match already ended (${state.status}).`,
      state,
    }
  }
  const host = state.players.find((p) => p.id === hostId)
  if (!host || !host.isHost) {
    return {
      accepted: false,
      reason: `Player "${hostId}" is not authorized as host.`,
      state,
    }
  }

  const active = state.players[state.currentTurnIndex]
  if (!active || active.id !== intent.playerId) {
    return {
      accepted: false,
      reason: `Out-of-turn move rejected for "${intent.playerId}" (expected "${active?.id ?? 'none'}").`,
      state,
    }
  }
  if (active.forfeited) {
    return {
      accepted: false,
      reason: `Player "${intent.playerId}" has forfeited.`,
      state,
    }
  }

  try {
    const nextState = applyMove(state, {
      type: 'PLACE_CARD',
      playerId: intent.playerId,
      cardId: intent.cardId,
      slotIndex: intent.slotIndex,
      nowMs,
      responseTimeMs: Math.max(0, nowMs - state.updatedAt),
    })
    return { accepted: true, state: nextState }
  } catch (err) {
    return {
      accepted: false,
      reason: err instanceof Error ? err.message : 'Invalid move intent.',
      state,
    }
  }
}

export function buildEmojiGrid(guessHistory: readonly boolean[]): string {
  return guessHistory.map((ok) => (ok ? '🟩' : '🟥')).join('')
}

export function computePlayerAccuracy(player: Pick<PlayerState, 'score' | 'mistakes'>): number {
  const attempts = player.score + player.mistakes
  if (attempts <= 0) return 0
  return Math.round((player.score / attempts) * 100)
}

/**
 * Ranks players in a Timeline Race match: non-forfeited first, fewest cards
 * remaining first, then score desc, accuracy desc, and totalTimeMs asc.
 */
export function rankRacePlayers(players: readonly PlayerState[]): PlayerState[] {
  return [...players].sort((a, b) => {
    if (a.forfeited !== b.forfeited) return a.forfeited ? 1 : -1
    if (a.hand.length !== b.hand.length) return a.hand.length - b.hand.length
    if (b.score !== a.score) return b.score - a.score
    const accDiff = computePlayerAccuracy(b) - computePlayerAccuracy(a)
    if (accDiff !== 0) return accDiff
    return a.totalTimeMs - b.totalTimeMs
  })
}

export interface LeaderboardSortable {
  score: number
  accuracyPct: number
  totalTimeMs: number
}

/**
 * Sorts leaderboard records per faculty spec: score desc, accuracy desc, totalTimeMs asc.
 */
export function sortLeaderboardEntries<T extends LeaderboardSortable>(
  entries: readonly T[]
): T[] {
  return [...entries].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score
    if (b.accuracyPct !== a.accuracyPct) return b.accuracyPct - a.accuracyPct
    return a.totalTimeMs - b.totalTimeMs
  })
}
