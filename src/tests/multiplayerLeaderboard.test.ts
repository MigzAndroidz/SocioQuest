import { describe, expect, it } from 'vitest'
import {
  applyTurnTimeout,
  createGame,
  getCanonicalSlotIndex,
  markPlayerDisconnected,
  processHostMoveIntent,
  pruneExpiredDisconnects,
  RECONNECT_GRACE_MS,
  reconnectPlayerByNickname,
  TURN_DURATION_MS,
  type GameState,
} from '../engine'
import {
  filterAndRankLeaderboard,
  type LeaderboardEntry,
} from '../state/leaderboardStore'
import {
  createTransport,
  isSupabaseConfigured,
  LocalRoomHub,
  LocalTransport,
} from '../transport'

describe('Phase 4 — Host move authority & out-of-turn rejection', () => {
  it('accepts valid active-player moves from host and rejects out-of-turn / non-host moves', () => {
    const state = createGame({
      mode: 'multiplayer',
      seed: 'mp-auth-test',
      players: [
        { id: 'host-1', name: 'Ana', sectionCode: 'BSED-1A', isHost: true },
        { id: 'peer-2', name: 'Ben', sectionCode: 'BSED-1A' },
      ],
      nowMs: 10_000,
    })

    // 1. Out-of-turn intent from peer-2 while it is host-1's turn -> rejected
    const outOfTurn = processHostMoveIntent(
      state,
      'host-1',
      {
        playerId: 'peer-2',
        cardId: state.players[1].hand[0].id,
        slotIndex: 0,
      },
      12_000
    )
    expect(outOfTurn.accepted).toBe(false)
    expect(outOfTurn.state).toBe(state)

    // 2. Non-host caller trying to adjudicate -> rejected
    const nonHostAttempt = processHostMoveIntent(
      state,
      'peer-2',
      {
        playerId: 'host-1',
        cardId: state.players[0].hand[0].id,
        slotIndex: 0,
      },
      12_000
    )
    expect(nonHostAttempt.accepted).toBe(false)

    // 3. Valid move from active player host-1 adjudicated by host-1 -> accepted
    const card = state.players[0].hand[0]
    const slot = getCanonicalSlotIndex(state.timeline, card)
    const valid = processHostMoveIntent(
      state,
      'host-1',
      { playerId: 'host-1', cardId: card.id, slotIndex: slot },
      13_500
    )

    expect(valid.accepted).toBe(true)
    expect(valid.state.currentTurnIndex).toBe(1)
    expect(valid.state.players[0].hand).toHaveLength(3)
    expect(valid.state.players[0].totalTimeMs).toBe(3500)
  })
})

describe('Phase 4 — Turn timeout penalty draws & disconnect/rejoin handling', () => {
  it('enforces 30s turn timeout with +1 penalty card draw and advances turn', () => {
    let state = createGame({
      mode: 'multiplayer',
      seed: 'mp-timeout-test',
      players: [
        { id: 'p1', name: 'Ana', isHost: true },
        { id: 'p2', name: 'Ben' },
      ],
      nowMs: 5_000,
    })

    // Before 30s expires -> no change
    const tooEarly = applyTurnTimeout(state, 5_000 + TURN_DURATION_MS - 1)
    expect(tooEarly).toBe(state)

    // At 30s -> penalty draw & advance
    state = applyTurnTimeout(state, 5_000 + TURN_DURATION_MS)
    expect(state.players[0].hand).toHaveLength(5)
    expect(state.players[0].mistakes).toBe(1)
    expect(state.players[0].totalTimeMs).toBe(TURN_DURATION_MS)
    expect(state.currentTurnIndex).toBe(1)
    expect(state.lastTimeout?.playerId).toBe('p1')
  })

  it('supports 20s disconnect/rejoin by same nickname and forfeits after grace period', () => {
    let state = createGame({
      mode: 'multiplayer',
      seed: 'mp-rejoin-test',
      players: [
        { id: 'p1', name: 'Ana', isHost: true },
        { id: 'p2', name: 'Ben' },
        { id: 'p3', name: 'Cara' },
      ],
      nowMs: 1_000,
    })

    // Ben disconnects at t=2_000 and rejoins by nickname within 20s at t=19_000
    state = markPlayerDisconnected(state, 'p2', 2_000)
    expect(state.players[1].connected).toBe(false)

    const rejoined = reconnectPlayerByNickname(state, 'ben', 19_000)
    expect(rejoined.playerId).toBe('p2')
    expect(rejoined.state.players[1].connected).toBe(true)
    expect(rejoined.state.players[1].hand).toHaveLength(4)

    // Cara disconnects at t=25_000 and misses 20s grace -> forfeited at t=45_001
    state = markPlayerDisconnected(rejoined.state, 'p3', 25_000)
    state = pruneExpiredDisconnects(state, 25_000 + RECONNECT_GRACE_MS + 1)
    expect(state.players[2].forfeited).toBe(true)
    expect(state.status).toBe('playing')
  })
})

describe('Phase 4 — Transport cross-client sync & graceful Supabase fallback', () => {
  it('falls back gracefully to LocalTransport when Supabase env vars are unconfigured', () => {
    expect(isSupabaseConfigured()).toBe(false)
    const t = createTransport<GameState>()
    expect(t.kind).toBe('local')
  })

  it('synchronizes room lobby, state broadcasts, and peer move intents over LocalTransport', async () => {
    const hub = new LocalRoomHub<GameState>()
    const hostTransport = new LocalTransport<GameState>({
      hub,
      enableBroadcastChannel: false,
    })
    const peerTransport = new LocalTransport<GameState>({
      hub,
      enableBroadcastChannel: false,
    })

    const receivedStates: GameState[] = []
    const receivedIntents: string[] = []
    peerTransport.onStateUpdate((s) => receivedStates.push(s))
    hostTransport.onMoveIntent((intent) => receivedIntents.push(intent.playerId))

    const created = await hostTransport.createRoom({
      nickname: 'Maria',
      sectionCode: 'BSED-1A',
    })
    expect(created.roomCode).toHaveLength(5)

    const joined = await peerTransport.joinRoom({
      roomCode: created.roomCode,
      nickname: 'Jose',
      sectionCode: 'BSED-1A',
    })
    expect(joined.roomCode).toBe(created.roomCode)

    const game = createGame({
      mode: 'multiplayer',
      seed: `sync-${created.roomCode}`,
      players: [
        { id: created.playerId, name: 'Maria', isHost: true },
        { id: joined.playerId, name: 'Jose' },
      ],
      nowMs: 1_000,
    })

    await hostTransport.broadcastState(game)
    expect(receivedStates).toHaveLength(1)
    expect(receivedStates[0].players).toHaveLength(2)

    await peerTransport.sendMoveIntent({
      playerId: joined.playerId,
      cardId: game.players[1].hand[0].id,
      slotIndex: 0,
      clientTimestamp: 2_000,
    })
    expect(receivedIntents).toEqual([joined.playerId])

    await peerTransport.leaveRoom()
    await hostTransport.leaveRoom()
  })
})

describe('Phase 4 — Leaderboard ranking order & filtering', () => {
  const sampleEntries: LeaderboardEntry[] = [
    {
      id: 'e1',
      nickname: 'Slow Perfect',
      mode: 'multiplayer',
      chapter: 1,
      score: 4,
      maxScore: 4,
      accuracyPct: 100,
      totalTimeMs: 18_200,
      createdAt: '2026-11-29T00:00:00Z',
      source: 'local',
    },
    {
      id: 'e2',
      nickname: 'Fast Perfect',
      mode: 'multiplayer',
      chapter: 1,
      score: 4,
      maxScore: 4,
      accuracyPct: 100,
      totalTimeMs: 9_400,
      createdAt: '2026-11-29T00:01:00Z',
      source: 'local',
    },
    {
      id: 'e3',
      nickname: 'Lower Accuracy',
      mode: 'multiplayer',
      chapter: 1,
      score: 4,
      maxScore: 5,
      accuracyPct: 80,
      totalTimeMs: 6_000,
      createdAt: '2026-11-29T00:02:00Z',
      source: 'local',
    },
    {
      id: 'e4',
      nickname: 'High Score',
      mode: 'multiplayer',
      chapter: 1,
      score: 5,
      maxScore: 6,
      accuracyPct: 83,
      totalTimeMs: 25_000,
      createdAt: '2026-11-29T00:03:00Z',
      source: 'local',
    },
    {
      id: 'e5',
      nickname: 'Daily Player',
      mode: 'daily',
      chapter: null,
      score: 8,
      maxScore: 8,
      accuracyPct: 100,
      totalTimeMs: 42_000,
      createdAt: '2026-11-29T00:04:00Z',
      source: 'local',
    },
  ]

  it('ranks entries strictly by score desc, accuracy desc, totalTimeMs asc and filters by mode/chapter', () => {
    const mpCh1 = filterAndRankLeaderboard(sampleEntries, {
      mode: 'multiplayer',
      chapter: 1,
    })
    expect(mpCh1.map((e) => e.id)).toEqual(['e4', 'e2', 'e1', 'e3'])

    const dailyOnly = filterAndRankLeaderboard(sampleEntries, { mode: 'daily' })
    expect(dailyOnly.map((e) => e.id)).toEqual(['e5'])
  })
})
