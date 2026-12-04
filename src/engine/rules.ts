import { getDateSortKey } from './deck'
import { verifySealedPick } from './commitPick'
import {
  advanceDuelRound,
  createMultiplayerGameState,
  lockDuelCommit,
  openDuelPick,
  submitDuelPick,
  unlockDuelCommit,
  applyPaunahanMoveStep,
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

  if (state.mode === 'multiplayer' && state.multiplayerVariant !== 'paunahan') {
    const nowMs = action.nowMs ?? state.updatedAt + 1
    return submitDuelPick(state, {
      playerId: action.playerId,
      cardId: action.cardId,
      slotIndex: action.slotIndex,
      nowMs,
      responseTimeMs: action.responseTimeMs,
    })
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
      return applyPaunahanMoveStep(state, resolution)
    default: {
      throw new Error(`Unsupported game mode: ${String(state.mode)}`)
    }
  }
}

export interface HostMoveIntent {
  type?: 'SUBMIT_PICK' | 'NEXT_ROUND'
  playerId: string
  cardId: string
  slotIndex: number
}

export type HostMoveAdjudication =
  | { accepted: true; state: GameState }
  | { accepted: false; reason: string; state: GameState }

/**
 * Host-authoritative gate validating incoming peer MoveIntents (SUBMIT_PICK / NEXT_ROUND)
 * before applying to the Simultaneous Shared-Card Duel state.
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

  if (intent.type === 'NEXT_ROUND') {
    if (intent.playerId !== hostId) {
      return {
        accepted: false,
        reason: 'Only the room host can manually advance rounds.',
        state,
      }
    }
    if (state.roundPhase !== 'reveal') {
      return {
        accepted: false,
        reason: 'Cannot advance round before all picks are revealed.',
        state,
      }
    }
    return { accepted: true, state: advanceDuelRound(state, nowMs) }
  }

  const target = state.players.find((p) => p.id === intent.playerId)
  if (!target) {
    return {
      accepted: false,
      reason: `Player "${intent.playerId}" does not belong to this match.`,
      state,
    }
  }
  if (target.forfeited) {
    return {
      accepted: false,
      reason: `Player "${intent.playerId}" has forfeited.`,
      state,
    }
  }

  if (state.multiplayerVariant === 'paunahan') {
    try {
      return {
        accepted: true,
        state: applyMove(state, {
          type: 'PLACE_CARD',
          playerId: intent.playerId,
          cardId: intent.cardId,
          slotIndex: intent.slotIndex,
          nowMs,
        }),
      }
    } catch (err) {
      return {
        accepted: false,
        reason: err instanceof Error ? err.message : 'Invalid race move.',
        state,
      }
    }
  }

  try {
    const nextState = submitDuelPick(state, {
      playerId: intent.playerId,
      cardId: intent.cardId,
      slotIndex: intent.slotIndex,
      nowMs,
      responseTimeMs: Math.max(
        0,
        nowMs - (state.roundStartedAt ?? state.createdAt)
      ),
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

export interface CommitMoveIntent {
  type: 'LOCK' | 'UNLOCK' | 'OPEN'
  playerId: string
  cardId: string
  roundNumber?: number
  commitHash?: string
  slotIndex?: number
  nonce?: string
}

/**
 * Host gate for commit-reveal. LOCK and UNLOCK never carry a slot.
 * OPEN is rejected when the hash does not match the sealed pick.
 */
export async function adjudicateCommitIntent(
  state: GameState,
  hostId: string,
  intent: CommitMoveIntent,
  nowMs: number
): Promise<HostMoveAdjudication> {
  if (state.mode !== 'multiplayer' || state.multiplayerVariant === 'paunahan') {
    return {
      accepted: false,
      reason: 'Commit-reveal is only used for the same-card duel.',
      state,
    }
  }
  const host = state.players.find((player) => player.id === hostId)
  if (!host?.isHost) {
    return {
      accepted: false,
      reason: `Player "${hostId}" is not authorized as host.`,
      state,
    }
  }

  try {
    if (intent.type === 'LOCK') {
      if (!intent.commitHash) {
        return { accepted: false, reason: 'Lock is missing a commit hash.', state }
      }
      return {
        accepted: true,
        state: lockDuelCommit(state, {
          playerId: intent.playerId,
          cardId: intent.cardId,
          commitHash: intent.commitHash,
          nowMs,
        }),
      }
    }
    if (intent.type === 'UNLOCK') {
      return {
        accepted: true,
        state: unlockDuelCommit(state, { playerId: intent.playerId, nowMs }),
      }
    }
    const sealed = state.submissions?.[intent.playerId]
    if (
      intent.slotIndex === undefined ||
      !intent.nonce ||
      !sealed?.commitHash ||
      !(await verifySealedPick(
        sealed.commitHash,
        state.roundNumber ?? intent.roundNumber ?? 1,
        intent.playerId,
        intent.slotIndex,
        intent.nonce
      ))
    ) {
      return {
        accepted: false,
        reason: 'Opened pick does not match the sealed commit.',
        state,
      }
    }
    return {
      accepted: true,
      state: openDuelPick(state, {
        playerId: intent.playerId,
        cardId: intent.cardId,
        slotIndex: intent.slotIndex,
        nowMs,
      }),
    }
  } catch (err) {
    return {
      accepted: false,
      reason: err instanceof Error ? err.message : 'Invalid sealed pick.',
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
 * Ranks players in Vs AI (fewest cards remaining first) and Shared-Card Duel (points desc, score desc, time asc).
 */
export function rankRacePlayers(players: readonly PlayerState[]): PlayerState[] {
  return [...players].sort((a, b) => {
    if (a.forfeited !== b.forfeited) return a.forfeited ? 1 : -1
    if (a.hand.length !== b.hand.length) return a.hand.length - b.hand.length
    const ptsDiff = (b.points ?? 0) - (a.points ?? 0)
    if (ptsDiff !== 0) return ptsDiff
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
