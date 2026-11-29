import { buildRaceDeck, NATIVE_CARDS } from '../deck'
import { createRng } from '../rng'
import type {
  CreateGameOptions,
  GameState,
  MoveOutcome,
  PlacementResolution,
  PlayerState,
} from '../types'

export const MULTIPLAYER_HAND_SIZE = 4
export const MIN_MULTIPLAYER_PLAYERS = 2
export const MAX_MULTIPLAYER_PLAYERS = 4
export const TURN_DURATION_MS = 30_000
export const RECONNECT_GRACE_MS = 20_000

const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

export function generateRoomCode(rng: () => number): string {
  let code = ''
  for (let i = 0; i < 5; i += 1) {
    const idx = Math.floor(rng() * ROOM_CODE_ALPHABET.length)
    code += ROOM_CODE_ALPHABET[idx]
  }
  return code
}

function findNextActivePlayerIndex(
  players: readonly PlayerState[],
  fromIndex: number
): number {
  for (let offset = 1; offset <= players.length; offset += 1) {
    const idx = (fromIndex + offset) % players.length
    if (!players[idx].forfeited) {
      return idx
    }
  }
  return fromIndex
}

export function createMultiplayerGameState(
  options: CreateGameOptions
): GameState {
  const rawPlayers = options.players ?? []
  if (
    rawPlayers.length < MIN_MULTIPLAYER_PLAYERS ||
    rawPlayers.length > MAX_MULTIPLAYER_PLAYERS
  ) {
    throw new Error(
      `Multiplayer requires ${MIN_MULTIPLAYER_PLAYERS} to ${MAX_MULTIPLAYER_PLAYERS} players (got ${rawPlayers.length}).`
    )
  }

  const seed = options.seed ?? `mp-${options.nowMs ?? 1}`
  const rng = createRng(seed)
  const cardsPool = options.cards ?? NATIVE_CARDS

  const prepared = buildRaceDeck(rng, {
    chapter: options.chapter ?? null,
    cards: cardsPool,
    playerCount: rawPlayers.length,
  })

  let cursor = 0
  const players: PlayerState[] = rawPlayers.map((seedPlayer, idx) => {
    const hand = prepared.cards.slice(cursor, cursor + MULTIPLAYER_HAND_SIZE)
    cursor += MULTIPLAYER_HAND_SIZE
    return {
      id: seedPlayer.id?.trim() || `player-${idx + 1}`,
      name: seedPlayer.name.trim() || `Player ${idx + 1}`,
      sectionCode: seedPlayer.sectionCode?.trim() || undefined,
      kind: 'human',
      isHost: seedPlayer.isHost ?? idx === 0,
      hand,
      score: 0,
      streak: 0,
      bestStreak: 0,
      mistakes: 0,
      totalTimeMs: 0,
      connected: true,
      disconnectedAt: null,
      forfeited: false,
    }
  })

  const drawPile = prepared.cards.slice(cursor)
  const nowMs = options.nowMs ?? 0

  return {
    id: `game-${seed}`,
    mode: 'multiplayer',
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
    players,
    currentTurnIndex: 0,
    lives: null,
    maxLives: null,
    totalMysteryCards: MULTIPLAYER_HAND_SIZE,
    guessHistory: [],
    moveLog: [],
    lastOutcome: null,
    winnerId: null,
    turnNumber: 1,
    turnDurationMs: TURN_DURATION_MS,
    turnExpiresAt: nowMs + TURN_DURATION_MS,
    lastTimeout: null,
    createdAt: nowMs,
    updatedAt: nowMs,
  }
}

export function applyMultiplayerMoveStep(
  state: GameState,
  resolution: PlacementResolution
): GameState {
  const activeIdx = state.currentTurnIndex
  const activePlayer = state.players[activeIdx]
  if (!activePlayer) {
    throw new Error('Multiplayer state has invalid turn index.')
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

  const nextTurnIndex = hasWon
    ? activeIdx
    : findNextActivePlayerIndex(updatedPlayers, activeIdx)

  return {
    ...state,
    status: hasWon ? 'finished' : 'playing',
    timeline: resolution.nextTimeline,
    drawPile: nextDrawPile,
    players: updatedPlayers,
    currentTurnIndex: nextTurnIndex,
    moveLog: [...state.moveLog, outcome],
    lastOutcome: outcome,
    winnerId: hasWon ? activePlayer.id : null,
    turnNumber: state.turnNumber + 1,
    turnExpiresAt: hasWon ? null : resolution.nowMs + TURN_DURATION_MS,
    lastTimeout: null,
    updatedAt: resolution.nowMs,
  }
}

export function applyTurnTimeout(state: GameState, nowMs: number): GameState {
  if (state.mode !== 'multiplayer' || state.status !== 'playing') {
    return state
  }
  if (state.turnExpiresAt !== null && nowMs < state.turnExpiresAt) {
    return state
  }

  const activeIdx = state.currentTurnIndex
  const activePlayer = state.players[activeIdx]
  if (!activePlayer) return state

  const [penaltyCard, ...restPile] = state.drawPile
  const updatedPlayers = state.players.map((p, idx) =>
    idx === activeIdx
      ? {
          ...p,
          hand: penaltyCard ? [...p.hand, penaltyCard] : p.hand,
          streak: 0,
          mistakes: p.mistakes + 1,
          totalTimeMs: p.totalTimeMs + TURN_DURATION_MS,
        }
      : p
  )

  const nextTurnIndex = findNextActivePlayerIndex(updatedPlayers, activeIdx)
  return {
    ...state,
    drawPile: penaltyCard ? restPile : state.drawPile,
    players: updatedPlayers,
    currentTurnIndex: nextTurnIndex,
    turnNumber: state.turnNumber + 1,
    turnExpiresAt: nowMs + TURN_DURATION_MS,
    lastTimeout: {
      playerId: activePlayer.id,
      playerName: activePlayer.name,
      drewPenalty: Boolean(penaltyCard),
      turnNumber: state.turnNumber,
    },
    updatedAt: nowMs,
  }
}

export function markPlayerDisconnected(
  state: GameState,
  playerId: string,
  nowMs: number
): GameState {
  const players = state.players.map((p) =>
    p.id === playerId && p.connected
      ? { ...p, connected: false, disconnectedAt: nowMs }
      : p
  )
  return { ...state, players, updatedAt: nowMs }
}

export function reconnectPlayer(
  state: GameState,
  playerId: string,
  nowMs: number
): GameState {
  const target = state.players.find((p) => p.id === playerId)
  if (!target) {
    throw new Error(`Player "${playerId}" does not belong to this match.`)
  }
  if (target.forfeited) {
    throw new Error(`Player "${playerId}" has already forfeited due to timeout.`)
  }
  if (
    target.disconnectedAt !== null &&
    nowMs - target.disconnectedAt > RECONNECT_GRACE_MS
  ) {
    throw new Error(
      `Reconnect grace period (${RECONNECT_GRACE_MS / 1000}s) expired for "${playerId}".`
    )
  }

  const players = state.players.map((p) =>
    p.id === playerId
      ? { ...p, connected: true, disconnectedAt: null }
      : p
  )
  return { ...state, players, updatedAt: nowMs }
}

/**
 * Reconnects a disconnected player by matching nickname within the 20s grace period.
 */
export function reconnectPlayerByNickname(
  state: GameState,
  nickname: string,
  nowMs: number
): { state: GameState; playerId: string } {
  const norm = nickname.trim().toLowerCase()
  const target = state.players.find(
    (p) => p.name.trim().toLowerCase() === norm
  )
  if (!target) {
    throw new Error(`No player matching nickname "${nickname}" in this room.`)
  }
  return {
    state: reconnectPlayer(state, target.id, nowMs),
    playerId: target.id,
  }
}

export function pruneExpiredDisconnects(
  state: GameState,
  nowMs: number
): GameState {
  if (state.mode !== 'multiplayer' || state.status !== 'playing') {
    return state
  }

  let changed = false
  let players = state.players.map((p) => {
    if (
      !p.connected &&
      !p.forfeited &&
      p.disconnectedAt !== null &&
      nowMs - p.disconnectedAt > RECONNECT_GRACE_MS
    ) {
      changed = true
      return { ...p, forfeited: true }
    }
    return p
  })

  if (!changed) return state

  const remaining = players.filter((p) => !p.forfeited)
  if (remaining.length > 0 && !remaining.some((p) => p.isHost)) {
    const newHostId = remaining[0].id
    players = players.map((p) => ({ ...p, isHost: p.id === newHostId }))
  }

  if (remaining.length <= 1) {
    return {
      ...state,
      status: 'finished',
      players,
      winnerId: remaining[0]?.id ?? null,
      turnExpiresAt: null,
      updatedAt: nowMs,
    }
  }

  const currentForfeited = players[state.currentTurnIndex]?.forfeited
  const nextTurnIndex = currentForfeited
    ? findNextActivePlayerIndex(players, state.currentTurnIndex)
    : state.currentTurnIndex

  return {
    ...state,
    players,
    currentTurnIndex: nextTurnIndex,
    turnExpiresAt: currentForfeited
      ? nowMs + TURN_DURATION_MS
      : state.turnExpiresAt,
    updatedAt: nowMs,
  }
}
