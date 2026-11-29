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

  const resolution = {
    card: cardToPlace,
    chosenSlotIndex: action.slotIndex,
    insertedSlotIndex,
    isCorrect,
    nextTimeline,
    nowMs: action.nowMs ?? state.updatedAt + 1,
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

export function buildEmojiGrid(guessHistory: readonly boolean[]): string {
  return guessHistory.map((ok) => (ok ? '🟩' : '🟥')).join('')
}
