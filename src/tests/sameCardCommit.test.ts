import { describe, expect, it } from 'vitest'
import {
  adjudicateCommitIntent,
  applyDuelRoundTimeout,
  createGame,
  createMultiplayerGameState,
  DUEL_OPEN_WINDOW_MS,
  DUEL_UNDO_WINDOW_MS,
  getCanonicalSlotIndex,
  lockDuelCommit,
  makePickNonce,
  maybeBeginDuelUnsealing,
  sanitizeDuelStateForBroadcast,
  sealPick,
  unlockDuelCommit,
} from '../engine'

const players = [
  { id: 'p1', name: 'Ana', isHost: true },
  { id: 'p2', name: 'Ben' },
]

describe('Same-card commit-reveal', () => {
  it('never puts a slot in a lock message or a pre-reveal broadcast', async () => {
    let state = createMultiplayerGameState({
      mode: 'multiplayer',
      chapter: 1,
      seed: 'seal-1',
      players,
      nowMs: 1_000,
    })
    const card = state.activeCard!
    const slot = getCanonicalSlotIndex(state.timeline, card)
    const nonce = makePickNonce()
    const commitHash = await sealPick(1, 'p1', slot, nonce)
    const lockMessage = {
      type: 'LOCK' as const,
      playerId: 'p1',
      cardId: card.id,
      roundNumber: 1,
      commitHash,
      clientTimestamp: 2_000,
    }
    expect(JSON.stringify(lockMessage)).not.toContain('slotIndex')

    state = lockDuelCommit(state, {
      playerId: 'p1',
      cardId: card.id,
      commitHash,
      nowMs: 2_000,
    })
    const broadcast = sanitizeDuelStateForBroadcast(state)
    expect(broadcast.submissions?.p1?.hasLockedIn).toBe(true)
    expect(broadcast.submissions?.p1?.slotIndex).toBeNull()
    expect(JSON.stringify(broadcast.submissions)).not.toContain(`"slotIndex":${slot}`)
  })

  it('lets a player undo inside the window and rejects a late undo', () => {
    let state = createMultiplayerGameState({
      mode: 'multiplayer',
      chapter: 1,
      seed: 'undo-1',
      players,
      nowMs: 5_000,
    })
    const card = state.activeCard!
    state = lockDuelCommit(state, {
      playerId: 'p1',
      cardId: card.id,
      commitHash: 'a'.repeat(64),
      nowMs: 6_000,
    })
    state = unlockDuelCommit(state, { playerId: 'p1', nowMs: 6_500 })
    expect(state.submissions?.p1).toBeUndefined()

    state = lockDuelCommit(state, {
      playerId: 'p1',
      cardId: card.id,
      commitHash: 'b'.repeat(64),
      nowMs: 7_000,
    })
    state = lockDuelCommit(state, {
      playerId: 'p2',
      cardId: card.id,
      commitHash: 'c'.repeat(64),
      nowMs: 7_200,
    })
    expect(state.unsealNotBefore).toBe(7_200 + DUEL_UNDO_WINDOW_MS)
    expect(() =>
      unlockDuelCommit(state, { playerId: 'p2', nowMs: state.unsealNotBefore! })
    ).toThrow(/undo window/i)
  })

  it('scores both, one, and none, and rejects a tampered open', async () => {
    let state = createMultiplayerGameState({
      mode: 'multiplayer',
      chapter: 1,
      seed: 'score-seal',
      players,
      nowMs: 10_000,
    })
    const card = state.activeCard!
    const correct = getCanonicalSlotIndex(state.timeline, card)
    const wrong = correct === 0 ? 1 : 0
    const nonce1 = makePickNonce()
    const nonce2 = makePickNonce()
    const hash1 = await sealPick(1, 'p1', correct, nonce1)
    const hash2 = await sealPick(1, 'p2', wrong, nonce2)
    state = lockDuelCommit(state, {
      playerId: 'p1',
      cardId: card.id,
      commitHash: hash1,
      nowMs: 11_000,
    })
    state = lockDuelCommit(state, {
      playerId: 'p2',
      cardId: card.id,
      commitHash: hash2,
      nowMs: 12_000,
    })
    state = maybeBeginDuelUnsealing(state, state.unsealNotBefore!)
    expect(state.roundPhase).toBe('unsealing')

    const tamper = await adjudicateCommitIntent(
      state,
      'p1',
      {
        type: 'OPEN',
        playerId: 'p2',
        cardId: card.id,
        roundNumber: 1,
        slotIndex: correct,
        nonce: nonce2,
      },
      16_000
    )
    expect(tamper.accepted).toBe(false)
    expect(tamper.state.submissions?.p2?.slotIndex).toBeNull()

    const open1 = await adjudicateCommitIntent(
      state,
      'p1',
      {
        type: 'OPEN',
        playerId: 'p1',
        cardId: card.id,
        roundNumber: 1,
        slotIndex: correct,
        nonce: nonce1,
      },
      16_100
    )
    expect(open1.accepted).toBe(true)
    const open2 = await adjudicateCommitIntent(
      open1.state,
      'p1',
      {
        type: 'OPEN',
        playerId: 'p2',
        cardId: card.id,
        roundNumber: 1,
        slotIndex: wrong,
        nonce: nonce2,
      },
      16_200
    )
    expect(open2.accepted).toBe(true)
    expect(open2.state.roundPhase).toBe('reveal')
    expect(open2.state.players.find((p) => p.id === 'p1')?.points).toBe(150)
    expect(open2.state.players.find((p) => p.id === 'p2')?.points).toBe(0)
    expect(open2.state.lastRoundSummary?.verdictBanner).toBe('Ana Only!')

    let bothCorrect = createMultiplayerGameState({
      mode: 'multiplayer',
      chapter: 1,
      seed: 'both-hit',
      players,
      nowMs: 40_000,
    })
    const bothCard = bothCorrect.activeCard!
    const bothSlot = getCanonicalSlotIndex(bothCorrect.timeline, bothCard)
    const nonceA = makePickNonce()
    const nonceB = makePickNonce()
    bothCorrect = lockDuelCommit(bothCorrect, {
      playerId: 'p1',
      cardId: bothCard.id,
      commitHash: await sealPick(1, 'p1', bothSlot, nonceA),
      nowMs: 41_000,
    })
    bothCorrect = lockDuelCommit(bothCorrect, {
      playerId: 'p2',
      cardId: bothCard.id,
      commitHash: await sealPick(1, 'p2', bothSlot, nonceB),
      nowMs: 41_400,
    })
    bothCorrect = maybeBeginDuelUnsealing(bothCorrect, bothCorrect.unsealNotBefore!)
    const openA = await adjudicateCommitIntent(
      bothCorrect,
      'p1',
      {
        type: 'OPEN',
        playerId: 'p1',
        cardId: bothCard.id,
        slotIndex: bothSlot,
        nonce: nonceA,
      },
      45_000
    )
    const openB = await adjudicateCommitIntent(
      openA.state,
      'p1',
      {
        type: 'OPEN',
        playerId: 'p2',
        cardId: bothCard.id,
        slotIndex: bothSlot,
        nonce: nonceB,
      },
      45_100
    )
    expect(openB.state.roundPhase).toBe('reveal')
    expect(openB.state.players.find((p) => p.id === 'p1')?.points).toBe(150)
    expect(openB.state.players.find((p) => p.id === 'p2')?.points).toBe(100)
    expect(openB.state.lastRoundSummary?.verdictBanner).toBe(
      'Both Correct! +50 Speed Bonus ⚡'
    )

    const both = createMultiplayerGameState({
      mode: 'multiplayer',
      chapter: 1,
      seed: 'both-miss',
      players,
      nowMs: 20_000,
    })
    const missed = applyDuelRoundTimeout(
      both,
      both.turnExpiresAt!
    )
    expect(missed.roundPhase).toBe('reveal')
    expect(missed.lastRoundSummary?.verdictBanner).toBe('Both Missed')
  })

  it('opens a sealed pick after the round clock and still scores the honest lock', async () => {
    let state = createMultiplayerGameState({
      mode: 'multiplayer',
      chapter: 1,
      seed: 'timeout-open',
      players,
      nowMs: 30_000,
    })
    const card = state.activeCard!
    const slot = getCanonicalSlotIndex(state.timeline, card)
    const nonce = makePickNonce()
    const hash = await sealPick(1, 'p1', slot, nonce)
    state = lockDuelCommit(state, {
      playerId: 'p1',
      cardId: card.id,
      commitHash: hash,
      nowMs: 31_000,
    })
    state = applyDuelRoundTimeout(state, state.turnExpiresAt!)
    expect(state.roundPhase).toBe('unsealing')
    expect(state.turnExpiresAt! - state.updatedAt).toBe(DUEL_OPEN_WINDOW_MS)
    const opened = await adjudicateCommitIntent(
      state,
      'p1',
      {
        type: 'OPEN',
        playerId: 'p1',
        cardId: card.id,
        slotIndex: slot,
        nonce,
      },
      state.updatedAt + 100
    )
    expect(opened.accepted).toBe(true)
    expect(opened.state.roundPhase).toBe('reveal')
    expect(opened.state.players.find((p) => p.id === 'p1')?.points).toBe(150)
    expect(opened.state.submissions?.p2?.timedOut).toBe(true)
  })

  it('deals a 4-card Paunahan hand race without leaking into the same-card deck', () => {
    const race = createGame({
      mode: 'multiplayer',
      multiplayerVariant: 'paunahan',
      chapter: 1,
      seed: 'race-1',
      players,
      nowMs: 1,
    })
    expect(race.multiplayerVariant).toBe('paunahan')
    expect(race.players.every((player) => player.hand.length === 4)).toBe(true)
    expect(race.activeCard).toBeNull()
  })
})
