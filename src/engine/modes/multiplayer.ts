import { buildRaceDeck, getDateSortKey, NATIVE_CARDS } from '../deck'
import { createRng } from '../rng'
import type {
  CreateGameOptions,
  DuelRoundSummary,
  DuelSubmission,
  GameState,
  HistoricalCard,
  MoveOutcome,
  PlacementResolution,
  PlayerState,
  TimelineEntry,
} from '../types'

export const DUEL_TOTAL_ROUNDS = 8
export const DUEL_ROUND_DURATION_MS = 20_000
export const DUEL_REVEAL_DURATION_MS = 3_000
export const TURN_DURATION_MS = DUEL_ROUND_DURATION_MS
export const RECONNECT_GRACE_MS = 20_000
export const MIN_MULTIPLAYER_PLAYERS = 2
export const MAX_MULTIPLAYER_PLAYERS = 4
export const BASE_CORRECT_POINTS = 100
export const SPEED_BONUS_POINTS = 50

const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

export function generateRoomCode(rng: () => number): string {
  let code = ''
  for (let i = 0; i < 5; i += 1) {
    const idx = Math.floor(rng() * ROOM_CODE_ALPHABET.length)
    code += ROOM_CODE_ALPHABET[idx]
  }
  return code
}

function isValidChronologicalSlot(
  timeline: readonly TimelineEntry[],
  candidate: HistoricalCard,
  slotIndex: number
): boolean {
  if (slotIndex < 0 || slotIndex > timeline.length) return false
  const candKey = getDateSortKey(candidate)
  const leftKey =
    slotIndex > 0 ? getDateSortKey(timeline[slotIndex - 1].card) : null
  const rightKey =
    slotIndex < timeline.length ? getDateSortKey(timeline[slotIndex].card) : null
  if (leftKey !== null && candKey < leftKey) return false
  if (rightKey !== null && candKey > rightKey) return false
  return true
}

function getTrueChronologicalSlot(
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
 * Speed bonus tie-break: lowest response time, then lower cumulative
 * `totalTimeMs` from earlier rounds, then the earlier roster seat.
 */
function selectSpeedBonusWinner(
  players: readonly PlayerState[],
  provisional: Record<string, DuelSubmission>
): string | null {
  const rosterIndex = new Map(players.map((player, index) => [player.id, index]))
  const correctIds = players
    .filter((player) => provisional[player.id]?.isCorrect)
    .map((player) => player.id)
  if (correctIds.length === 0) return null

  const ranked = [...correctIds].sort((aId, bId) => {
    const timeDiff =
      provisional[aId].responseTimeMs - provisional[bId].responseTimeMs
    if (timeDiff !== 0) return timeDiff
    const aPlayer = players.find((player) => player.id === aId)
    const bPlayer = players.find((player) => player.id === bId)
    const cumulativeDiff =
      (aPlayer?.totalTimeMs ?? 0) - (bPlayer?.totalTimeMs ?? 0)
    if (cumulativeDiff !== 0) return cumulativeDiff
    return (rosterIndex.get(aId) ?? 0) - (rosterIndex.get(bId) ?? 0)
  })

  return ranked[0] ?? null
}

export type DuelVerdictType =
  | 'both-correct'
  | 'player1-only'
  | 'player2-only'
  | 'both-missed'

/**
 * Maps a resolved round onto the parchment verdict banner.
 * Seat 0 is Player 1 and seat 1 is Player 2. Any later lone winner
 * still uses `player1-only` so the banner can show that player's name.
 */
export function getDuelVerdictType(
  players: readonly PlayerState[],
  submissions: Record<string, DuelSubmission>
): DuelVerdictType {
  const active = players.filter(
    (player) => !player.forfeited && submissions[player.id]
  )
  const correct = active.filter((player) => submissions[player.id]?.isCorrect)
  if (correct.length === 0) return 'both-missed'
  if (correct.length >= 2) return 'both-correct'
  const seat = active.findIndex((player) => player.id === correct[0]?.id)
  return seat === 1 ? 'player2-only' : 'player1-only'
}

/**
 * Archival verdict copy shown after every simultaneous round.
 * Two or more correct players: "Both Correct! +50 Speed Bonus ⚡".
 * Exactly one: "{Name} Only!" (for example "Player 1 Only!").
 * None: "Both Missed".
 */
export function buildDuelVerdictBanner(
  players: readonly PlayerState[],
  submissions: Record<string, DuelSubmission>
): string {
  const active = players.filter(
    (player) => !player.forfeited && submissions[player.id]
  )
  const correct = active.filter((player) => submissions[player.id]?.isCorrect)
  if (correct.length === 0) return 'Both Missed'
  if (correct.length >= 2) return 'Both Correct! +50 Speed Bonus ⚡'
  return `${correct[0]?.name ?? 'Player 1'} Only!`
}

export function rankDuelPlayers(players: readonly PlayerState[]): PlayerState[] {
  return [...players].sort((a, b) => {
    if (a.forfeited !== b.forfeited) return a.forfeited ? 1 : -1
    const ptsDiff = (b.points ?? 0) - (a.points ?? 0)
    if (ptsDiff !== 0) return ptsDiff
    if (b.score !== a.score) return b.score - a.score
    return a.totalTimeMs - b.totalTimeMs
  })
}

/**
 * Masks submitted `slotIndex` values while `roundPhase === 'picking'` so peers
 * only see `hasLockedIn: true` and cannot copy an opponent's slot pick before reveal.
 */
export const DUEL_UNDO_WINDOW_MS = 3_000
export const DUEL_OPEN_WINDOW_MS = 2_500

function activeDuelPlayers(state: GameState): PlayerState[] {
  return state.players.filter((player) => !player.forfeited)
}

function allActiveLocked(state: GameState): boolean {
  const active = activeDuelPlayers(state)
  const subs = state.submissions ?? {}
  return active.length > 0 && active.every((player) => Boolean(subs[player.id]?.hasLockedIn))
}

export function lockDuelCommit(
  state: GameState,
  params: { playerId: string; cardId: string; commitHash: string; nowMs: number }
): GameState {
  if (state.mode !== 'multiplayer' || state.status !== 'playing') {
    throw new Error(`Cannot lock a pick when game status is "${state.status}".`)
  }
  if (state.roundPhase !== 'picking') {
    throw new Error('Picks can only be sealed while the round is open.')
  }
  if (!state.activeCard || state.activeCard.id !== params.cardId) {
    throw new Error(`Card "${params.cardId}" is not the active round card.`)
  }
  if (!params.commitHash || params.commitHash.length < 32) {
    throw new Error('A lock must include a commit hash, not a slot.')
  }
  const player = state.players.find((p) => p.id === params.playerId)
  if (!player) throw new Error(`Player "${params.playerId}" does not belong to this match.`)
  if (player.forfeited) throw new Error(`Player "${params.playerId}" has forfeited.`)
  if (state.submissions?.[player.id]?.hasLockedIn) {
    throw new Error(`Player "${player.name}" has already locked in this round.`)
  }

  const elapsed = Math.max(0, params.nowMs - (state.roundStartedAt ?? state.createdAt))
  const submissions: Record<string, DuelSubmission> = {
    ...(state.submissions ?? {}),
    [player.id]: {
      slotIndex: null,
      hasLockedIn: true,
      responseTimeMs: elapsed,
      isCorrect: false,
      pointsEarned: 0,
      gotSpeedBonus: false,
      commitHash: params.commitHash,
    },
  }
  const next: GameState = {
    ...state,
    submissions,
    updatedAt: params.nowMs,
  }
  return allActiveLocked(next)
    ? { ...next, unsealNotBefore: params.nowMs + DUEL_UNDO_WINDOW_MS }
    : { ...next, unsealNotBefore: null }
}

export function unlockDuelCommit(
  state: GameState,
  params: { playerId: string; nowMs: number }
): GameState {
  if (state.roundPhase !== 'picking') {
    throw new Error('The undo window is closed.')
  }
  const sub = state.submissions?.[params.playerId]
  if (!sub?.hasLockedIn) {
    throw new Error('That player has not locked a pick.')
  }
  if (
    state.unsealNotBefore != null &&
    params.nowMs >= state.unsealNotBefore
  ) {
    throw new Error('The undo window is closed.')
  }
  const submissions = { ...(state.submissions ?? {}) }
  delete submissions[params.playerId]
  return {
    ...state,
    submissions,
    unsealNotBefore: null,
    updatedAt: params.nowMs,
  }
}

export function beginDuelUnsealing(state: GameState, nowMs: number): GameState {
  if (state.roundPhase !== 'picking') return state
  return {
    ...state,
    roundPhase: 'unsealing',
    unsealNotBefore: null,
    turnExpiresAt: nowMs + DUEL_OPEN_WINDOW_MS,
    updatedAt: nowMs,
  }
}

export function maybeBeginDuelUnsealing(state: GameState, nowMs: number): GameState {
  if (
    state.roundPhase !== 'picking' ||
    state.unsealNotBefore == null ||
    nowMs < state.unsealNotBefore
  ) {
    return state
  }
  return beginDuelUnsealing(state, nowMs)
}

export function openDuelPick(
  state: GameState,
  params: { playerId: string; cardId: string; slotIndex: number; nowMs: number }
): GameState {
  if (state.roundPhase !== 'unsealing') {
    throw new Error('Opens are only accepted while the round is unsealing.')
  }
  if (!state.activeCard || state.activeCard.id !== params.cardId) {
    throw new Error(`Card "${params.cardId}" is not the active round card.`)
  }
  if (params.slotIndex < 0 || params.slotIndex > state.timeline.length) {
    throw new Error(`Invalid slotIndex ${params.slotIndex}.`)
  }
  const sub = state.submissions?.[params.playerId]
  if (!sub?.hasLockedIn || !sub.commitHash) {
    throw new Error('That player has no sealed pick to open.')
  }
  if (sub.slotIndex !== null) {
    throw new Error('That pick is already open.')
  }
  const submissions: Record<string, DuelSubmission> = {
    ...(state.submissions ?? {}),
    [params.playerId]: { ...sub, slotIndex: params.slotIndex },
  }
  const next: GameState = { ...state, submissions, updatedAt: params.nowMs }
  const sealed = Object.values(submissions).filter((entry) => entry.hasLockedIn)
  const allOpened = sealed.length > 0 && sealed.every((entry) => entry.slotIndex !== null)
  return allOpened ? resolveDuelRound(next, params.nowMs) : next
}
export function sanitizeDuelStateForBroadcast(state: GameState): GameState {
  if (
    state.mode !== 'multiplayer' ||
    (state.roundPhase !== 'picking' && state.roundPhase !== 'unsealing') ||
    !state.submissions
  ) {
    return state
  }

  const maskedSubmissions: Record<string, DuelSubmission> = {}
  for (const [playerId, sub] of Object.entries(state.submissions)) {
    maskedSubmissions[playerId] = {
      slotIndex: null,
      hasLockedIn: sub.hasLockedIn,
      responseTimeMs: sub.responseTimeMs,
      isCorrect: false,
      pointsEarned: 0,
      gotSpeedBonus: false,
    }
  }

  return {
    ...state,
    submissions: maskedSubmissions,
  }
}

export function createMultiplayerGameState(
  options: CreateGameOptions
): GameState {
  if (options.multiplayerVariant === 'paunahan') {
    return createPaunahanGameState(options)
  }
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
    playerCount: 2,
    maxDrawPile: 4,
  })

  const sharedDeck = prepared.cards.slice(0, DUEL_TOTAL_ROUNDS)
  if (sharedDeck.length === 0) {
    throw new Error('Cannot start multiplayer duel with zero mystery cards.')
  }

  const players: PlayerState[] = rawPlayers.map((seedPlayer, idx) => ({
    id: seedPlayer.id?.trim() || `player-${idx + 1}`,
    name: seedPlayer.name.trim() || `Player ${idx + 1}`,
    sectionCode: seedPlayer.sectionCode?.trim() || undefined,
    kind: 'human',
    isHost: seedPlayer.isHost ?? idx === 0,
    hand: [],
    score: 0,
    points: 0,
    streak: 0,
    bestStreak: 0,
    mistakes: 0,
    totalTimeMs: 0,
    connected: true,
    disconnectedAt: null,
    forfeited: false,
  }))

  const nowMs = options.nowMs ?? 0
  const [firstCard, ...remainingCards] = sharedDeck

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
    drawPile: remainingCards,
    activeCard: firstCard ?? null,
    players,
    currentTurnIndex: 0,
    lives: null,
    maxLives: null,
    totalMysteryCards: sharedDeck.length,
    guessHistory: [],
    moveLog: [],
    lastOutcome: null,
    winnerId: null,
    turnNumber: 1,
    turnDurationMs: DUEL_ROUND_DURATION_MS,
    turnExpiresAt: nowMs + DUEL_ROUND_DURATION_MS,
    roundPhase: 'picking',
    roundNumber: 1,
    totalRounds: sharedDeck.length,
    roundStartedAt: nowMs,
    unsealNotBefore: null,
    revealExpiresAt: null,
    submissions: {},
    lastRoundSummary: null,
    lastTimeout: null,
    multiplayerVariant: 'same-card',
    createdAt: nowMs,
    updatedAt: nowMs,
  }
}

export function resolveDuelRound(state: GameState, nowMs: number): GameState {
  if (
    state.mode !== 'multiplayer' ||
    state.status !== 'playing' ||
    !state.activeCard
  ) {
    return state
  }

  const card = state.activeCard
  const roundNumber = state.roundNumber ?? 1
  const currentSubs = state.submissions ?? {}
  const trueSlotIndex = getTrueChronologicalSlot(state.timeline, card)

  // First pass: score correctness without revealing picks to anyone yet.
  const provisional: Record<string, DuelSubmission> = {}

  for (const player of state.players) {
    if (player.forfeited) continue
    const rawSub = currentSubs[player.id]
    const hasLockedIn = Boolean(rawSub?.hasLockedIn && rawSub.slotIndex !== null)
    const responseTimeMs = hasLockedIn
      ? Math.max(0, rawSub!.responseTimeMs)
      : DUEL_ROUND_DURATION_MS

    const isCorrect =
      hasLockedIn &&
      rawSub!.slotIndex !== null &&
      isValidChronologicalSlot(state.timeline, card, rawSub!.slotIndex)

    provisional[player.id] = {
      slotIndex: hasLockedIn ? rawSub!.slotIndex : null,
      hasLockedIn,
      responseTimeMs,
      isCorrect,
      pointsEarned: 0,
      gotSpeedBonus: false,
      timedOut: !hasLockedIn,
    }
  }

  const fastestCorrectPlayerId = selectSpeedBonusWinner(
    state.players,
    provisional
  )
  const fastestCorrectTimeMs =
    fastestCorrectPlayerId !== null
      ? provisional[fastestCorrectPlayerId].responseTimeMs
      : Infinity

  // Second pass: award +100 base points & +50 speed bonus
  const evaluatedSubs: Record<string, DuelSubmission> = {}
  const updatedPlayers: PlayerState[] = state.players.map((player) => {
    if (player.forfeited) return player
    const entry = provisional[player.id]
    if (!entry) return player

    const gotSpeedBonus = Boolean(
      entry.isCorrect && player.id === fastestCorrectPlayerId
    )
    const pointsEarned = entry.isCorrect
      ? BASE_CORRECT_POINTS + (gotSpeedBonus ? SPEED_BONUS_POINTS : 0)
      : 0

    evaluatedSubs[player.id] = {
      ...entry,
      pointsEarned,
      gotSpeedBonus,
    }

    const nextStreak = entry.isCorrect ? player.streak + 1 : 0
    return {
      ...player,
      points: (player.points ?? 0) + pointsEarned,
      score: entry.isCorrect ? player.score + 1 : player.score,
      streak: nextStreak,
      bestStreak: Math.max(player.bestStreak, nextStreak),
      mistakes: entry.isCorrect ? player.mistakes : player.mistakes + 1,
      totalTimeMs: player.totalTimeMs + entry.responseTimeMs,
    }
  })

  const anyCorrect = fastestCorrectPlayerId !== null
  const nextTimeline: TimelineEntry[] = [
    ...state.timeline.slice(0, trueSlotIndex),
    {
      card,
      isSeed: false,
      placedByPlayerId: fastestCorrectPlayerId ?? 'shared',
      wasCorrect: anyCorrect,
      placedOrder: state.timeline.length,
    },
    ...state.timeline.slice(trueSlotIndex),
  ]

  const summary: DuelRoundSummary = {
    roundNumber,
    card,
    trueSlotIndex,
    fastestCorrectPlayerId,
    submissions: evaluatedSubs,
    verdictBanner: buildDuelVerdictBanner(updatedPlayers, evaluatedSubs),
    revealedAt: nowMs,
  }

  const outcomePlayer =
    updatedPlayers.find((p) => p.id === fastestCorrectPlayerId) ??
    updatedPlayers[0]

  const outcome: MoveOutcome = {
    moveNumber: state.moveLog.length + 1,
    playerId: outcomePlayer?.id ?? 'shared',
    playerName: outcomePlayer?.name ?? 'Round',
    card,
    chosenSlotIndex: trueSlotIndex,
    insertedSlotIndex: trueSlotIndex,
    isCorrect: anyCorrect,
    penaltyCardDrawn: null,
    livesAfterMove: null,
    responseTimeMs:
      fastestCorrectTimeMs < Infinity ? fastestCorrectTimeMs : DUEL_ROUND_DURATION_MS,
  }

  return {
    ...state,
    timeline: nextTimeline,
    players: updatedPlayers,
    roundPhase: 'reveal',
    submissions: evaluatedSubs,
    lastRoundSummary: summary,
    lastOutcome: outcome,
    moveLog: [...state.moveLog, outcome],
    guessHistory: [...state.guessHistory, anyCorrect],
    turnExpiresAt: null,
    revealExpiresAt: nowMs + DUEL_REVEAL_DURATION_MS,
    lastTimeout: null,
    updatedAt: nowMs,
  }
}

export function advanceDuelRound(state: GameState, nowMs: number): GameState {
  if (
    state.mode !== 'multiplayer' ||
    state.status !== 'playing' ||
    state.roundPhase !== 'reveal'
  ) {
    return state
  }

  if (state.drawPile.length === 0) {
    const ranked = rankDuelPlayers(state.players)
    return {
      ...state,
      status: 'finished',
      activeCard: null,
      turnExpiresAt: null,
      revealExpiresAt: null,
      winnerId: ranked[0]?.id ?? null,
      updatedAt: nowMs,
    }
  }

  const [nextCard, ...restPile] = state.drawPile
  return {
    ...state,
    activeCard: nextCard,
    drawPile: restPile,
    roundPhase: 'picking',
    roundNumber: (state.roundNumber ?? 1) + 1,
    roundStartedAt: nowMs,
    turnNumber: state.turnNumber + 1,
    turnExpiresAt: nowMs + DUEL_ROUND_DURATION_MS,
    revealExpiresAt: null,
    submissions: {},
    unsealNotBefore: null,
    updatedAt: nowMs,
  }
}

export function submitDuelPick(
  state: GameState,
  params: {
    playerId: string
    cardId: string
    slotIndex: number
    nowMs: number
    responseTimeMs?: number
  }
): GameState {
  if (state.mode !== 'multiplayer' || state.status !== 'playing') {
    throw new Error(`Cannot submit pick when game status is "${state.status}".`)
  }
  if (state.roundPhase !== 'picking') {
    throw new Error('Round is currently revealing results; wait for the next card.')
  }
  if (!state.activeCard || state.activeCard.id !== params.cardId) {
    throw new Error(`Card "${params.cardId}" is not the active round card.`)
  }
  if (params.slotIndex < 0 || params.slotIndex > state.timeline.length) {
    throw new Error(
      `Invalid slotIndex ${params.slotIndex}; must be within 0..${state.timeline.length}.`
    )
  }

  const player = state.players.find((p) => p.id === params.playerId)
  if (!player) {
    throw new Error(`Player "${params.playerId}" does not belong to this match.`)
  }
  if (player.forfeited) {
    throw new Error(`Player "${params.playerId}" has forfeited.`)
  }

  const prevSubs = state.submissions ?? {}
  if (prevSubs[player.id]?.hasLockedIn) {
    throw new Error(`Player "${player.name}" has already locked in this round.`)
  }

  const elapsed =
    params.responseTimeMs !== undefined
      ? Math.max(0, params.responseTimeMs)
      : Math.max(0, params.nowMs - (state.roundStartedAt ?? state.createdAt))

  const nextSubs: Record<string, DuelSubmission> = {
    ...prevSubs,
    [player.id]: {
      slotIndex: params.slotIndex,
      hasLockedIn: true,
      responseTimeMs: elapsed,
      isCorrect: false,
      pointsEarned: 0,
      gotSpeedBonus: false,
    },
  }

  const updatedState: GameState = {
    ...state,
    submissions: nextSubs,
    updatedAt: params.nowMs,
  }

  const connectedActivePlayers = updatedState.players.filter(
    (p) => !p.forfeited && p.connected
  )
  const allLockedIn =
    connectedActivePlayers.length > 0 &&
    connectedActivePlayers.every((p) => Boolean(nextSubs[p.id]?.hasLockedIn))

  if (allLockedIn) {
    return resolveDuelRound(updatedState, params.nowMs)
  }

  return updatedState
}

export function applyMultiplayerMoveStep(
  state: GameState,
  resolution: PlacementResolution
): GameState {
  const activePlayer = state.players[state.currentTurnIndex] ?? state.players[0]
  if (!activePlayer) {
    throw new Error('Multiplayer state has no active players.')
  }
  return submitDuelPick(state, {
    playerId: activePlayer.id,
    cardId: resolution.card.id,
    slotIndex: resolution.chosenSlotIndex,
    nowMs: resolution.nowMs,
    responseTimeMs: resolution.responseTimeMs,
  })
}

export function applyDuelRoundTimeout(state: GameState, nowMs: number): GameState {
  if (state.mode !== 'multiplayer' || state.status !== 'playing') {
    return state
  }

  if (
    state.roundPhase === 'picking' &&
    state.turnExpiresAt !== null &&
    nowMs >= state.turnExpiresAt
  ) {
    const needsOpen = Object.values(state.submissions ?? {}).some(
      (sub) => sub.hasLockedIn && sub.slotIndex === null && Boolean(sub.commitHash)
    )
    return needsOpen ? beginDuelUnsealing(state, nowMs) : resolveDuelRound(state, nowMs)
  }

  if (
    state.roundPhase === 'unsealing' &&
    state.turnExpiresAt !== null &&
    nowMs >= state.turnExpiresAt
  ) {
    return resolveDuelRound(state, nowMs)
  }

  if (
    state.roundPhase === 'reveal' &&
    state.revealExpiresAt != null &&
    nowMs >= state.revealExpiresAt
  ) {
    return advanceDuelRound(state, nowMs)
  }

  return state
}

export const applyTurnTimeout = applyDuelRoundTimeout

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
    const ranked = rankDuelPlayers(players)
    return {
      ...state,
      status: 'finished',
      players,
      winnerId: ranked[0]?.id ?? null,
      turnExpiresAt: null,
      revealExpiresAt: null,
      updatedAt: nowMs,
    }
  }

  const updated: GameState = {
    ...state,
    players,
    updatedAt: nowMs,
  }

  // If all remaining connected players already locked in, resolve the round immediately
  const connected = players.filter((p) => !p.forfeited && p.connected)
  const subs = updated.submissions ?? {}
  if (
    updated.roundPhase === 'picking' &&
    connected.length > 0 &&
    connected.every((p) => Boolean(subs[p.id]?.hasLockedIn)) &&
    connected.every((p) => subs[p.id]?.slotIndex !== null)
  ) {
    return resolveDuelRound(updated, nowMs)
  }

  return updated
}

const PAUNAHAN_HAND_SIZE = 4
const PAUNAHAN_TURN_MS = 30_000

export function createPaunahanGameState(options: CreateGameOptions): GameState {
  const rawPlayers = options.players ?? []
  if (
    rawPlayers.length < MIN_MULTIPLAYER_PLAYERS ||
    rawPlayers.length > MAX_MULTIPLAYER_PLAYERS
  ) {
    throw new Error(
      `Multiplayer requires ${MIN_MULTIPLAYER_PLAYERS} to ${MAX_MULTIPLAYER_PLAYERS} players (got ${rawPlayers.length}).`
    )
  }
  const seed = options.seed ?? `race-${options.nowMs ?? 1}`
  const rng = createRng(seed)
  const prepared = buildRaceDeck(rng, {
    chapter: options.chapter ?? null,
    cards: options.cards ?? NATIVE_CARDS,
    playerCount: rawPlayers.length,
  })
  const nowMs = options.nowMs ?? 0
  const players: PlayerState[] = rawPlayers.map((seedPlayer, idx) => ({
    id: seedPlayer.id?.trim() || `player-${idx + 1}`,
    name: seedPlayer.name.trim() || `Player ${idx + 1}`,
    sectionCode: seedPlayer.sectionCode?.trim() || undefined,
    kind: 'human',
    isHost: seedPlayer.isHost ?? idx === 0,
    hand: prepared.cards.slice(idx * PAUNAHAN_HAND_SIZE, (idx + 1) * PAUNAHAN_HAND_SIZE),
    score: 0,
    points: 0,
    streak: 0,
    bestStreak: 0,
    mistakes: 0,
    totalTimeMs: 0,
    connected: true,
    disconnectedAt: null,
    forfeited: false,
  }))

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
    drawPile: prepared.cards.slice(rawPlayers.length * PAUNAHAN_HAND_SIZE),
    activeCard: null,
    players,
    currentTurnIndex: 0,
    lives: null,
    maxLives: null,
    totalMysteryCards: PAUNAHAN_HAND_SIZE,
    guessHistory: [],
    moveLog: [],
    lastOutcome: null,
    winnerId: null,
    turnNumber: 1,
    turnDurationMs: PAUNAHAN_TURN_MS,
    turnExpiresAt: nowMs + PAUNAHAN_TURN_MS,
    multiplayerVariant: 'paunahan',
    createdAt: nowMs,
    updatedAt: nowMs,
  }
}

export function applyPaunahanMoveStep(
  state: GameState,
  resolution: PlacementResolution
): GameState {
  const activeIdx = state.currentTurnIndex
  const activePlayer = state.players[activeIdx]
  if (!activePlayer) throw new Error('Paunahan race has no active player.')

  const remainingHand = activePlayer.hand.filter((card) => card.id !== resolution.card.id)
  let nextDrawPile = state.drawPile
  let penaltyCardDrawn: HistoricalCard | null = null
  if (!resolution.isCorrect && state.drawPile.length > 0) {
    const [drawn, ...rest] = state.drawPile
    penaltyCardDrawn = drawn ?? null
    nextDrawPile = rest
  }
  const nextHand = penaltyCardDrawn ? [...remainingHand, penaltyCardDrawn] : remainingHand
  const nextStreak = resolution.isCorrect ? activePlayer.streak + 1 : 0
  const players = state.players.map((player, index) =>
    index === activeIdx
      ? {
          ...player,
          hand: nextHand,
          score: resolution.isCorrect ? player.score + 1 : player.score,
          streak: nextStreak,
          bestStreak: Math.max(player.bestStreak, nextStreak),
          mistakes: resolution.isCorrect ? player.mistakes : player.mistakes + 1,
          totalTimeMs: player.totalTimeMs + resolution.responseTimeMs,
        }
      : player
  )
  const won = Boolean(resolution.isCorrect && nextHand.length === 0)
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
    status: won ? 'finished' : 'playing',
    timeline: resolution.nextTimeline,
    drawPile: nextDrawPile,
    players,
    currentTurnIndex: won ? activeIdx : (activeIdx + 1) % players.length,
    moveLog: [...state.moveLog, outcome],
    lastOutcome: outcome,
    winnerId: won ? activePlayer.id : null,
    turnNumber: state.turnNumber + 1,
    turnExpiresAt: won ? null : resolution.nowMs + PAUNAHAN_TURN_MS,
    updatedAt: resolution.nowMs,
  }
}
