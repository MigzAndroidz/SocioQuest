import { describe, expect, it } from 'vitest'
import {
  advanceDuelRound,
  applyDuelRoundTimeout,
  BASE_CORRECT_POINTS,
  buildDuelVerdictBanner,
  getDuelVerdictType,
  createMultiplayerGameState,
  DUEL_REVEAL_DURATION_MS,
  DUEL_ROUND_DURATION_MS,
  DUEL_TOTAL_ROUNDS,
  getCanonicalSlotIndex,
  processHostMoveIntent,
  rankDuelPlayers,
  sanitizeDuelStateForBroadcast,
  SPEED_BONUS_POINTS,
  submitDuelPick,
} from '../engine'

describe('Multiplayer Simultaneous Shared-Card Duel Engine', () => {
  it('initializes an 8-round shared deck with 1 starting anchor for chapter and quick-blitz presets', () => {
    const ch2 = createMultiplayerGameState({
      mode: 'multiplayer',
      chapter: 2,
      seed: 'duel-ch2-seed',
      players: [
        { id: 'p1', name: 'Ana', isHost: true },
        { id: 'p2', name: 'Ben' },
      ],
      nowMs: 1_000,
    })

    expect(ch2.status).toBe('playing')
    expect(ch2.roundPhase).toBe('picking')
    expect(ch2.roundNumber).toBe(1)
    expect(ch2.totalRounds).toBe(DUEL_TOTAL_ROUNDS)
    expect(ch2.timeline).toHaveLength(1)
    expect(ch2.activeCard).toBeDefined()
    expect(ch2.drawPile).toHaveLength(DUEL_TOTAL_ROUNDS - 1)
    expect(ch2.players.every((p) => p.hand.length === 0 && (p.points ?? 0) === 0)).toBe(true)

    const blitz = createMultiplayerGameState({
      mode: 'multiplayer',
      chapter: null,
      seed: 'duel-blitz-seed',
      players: [
        { id: 'p1', name: 'Ana', isHost: true },
        { id: 'p2', name: 'Ben' },
        { id: 'p3', name: 'Cara' },
      ],
      nowMs: 2_000,
    })

    expect(blitz.timeline).toHaveLength(1)
    expect(blitz.activeCard).toBeDefined()
    expect(blitz.drawPile).toHaveLength(DUEL_TOTAL_ROUNDS - 1)
    expect(blitz.players).toHaveLength(3)
  })

  it('masks opponent slotIndex until reveal via sanitizeDuelStateForBroadcast', () => {
    let state = createMultiplayerGameState({
      mode: 'multiplayer',
      chapter: 1,
      seed: 'duel-secret-seed',
      players: [
        { id: 'p1', name: 'Ana', isHost: true },
        { id: 'p2', name: 'Ben' },
      ],
      nowMs: 10_000,
    })

    const card = state.activeCard!
    const trueSlot = getCanonicalSlotIndex(state.timeline, card)

    state = submitDuelPick(state, {
      playerId: 'p1',
      cardId: card.id,
      slotIndex: trueSlot,
      nowMs: 12_000,
    })

    expect(state.roundPhase).toBe('picking')
    expect(state.submissions?.['p1']?.slotIndex).toBe(trueSlot)

    // Broadcast during picking must hide slotIndex so peers cannot copy
    const sanitizedPicking = sanitizeDuelStateForBroadcast(state)
    expect(sanitizedPicking.submissions?.['p1']?.hasLockedIn).toBe(true)
    expect(sanitizedPicking.submissions?.['p1']?.slotIndex).toBeNull()
    expect(sanitizedPicking.submissions?.['p1']?.isCorrect).toBe(false)
    expect(sanitizedPicking.submissions?.['p1']?.pointsEarned).toBe(0)

    // Reject duplicate pick by p1
    expect(() =>
      submitDuelPick(state, {
        playerId: 'p1',
        cardId: card.id,
        slotIndex: trueSlot === 0 ? 1 : 0,
        nowMs: 12_500,
      })
    ).toThrow(/already locked in/i)

    // p2 submits -> transitions to reveal, where sanitized state preserves breakdown
    state = submitDuelPick(state, {
      playerId: 'p2',
      cardId: card.id,
      slotIndex: trueSlot === 0 ? 1 : 0,
      nowMs: 13_000,
    })
    expect(state.roundPhase).toBe('reveal')

    const sanitizedReveal = sanitizeDuelStateForBroadcast(state)
    expect(sanitizedReveal.submissions?.['p1']?.slotIndex).toBe(trueSlot)
    expect(sanitizedReveal.submissions?.['p1']?.pointsEarned).toBe(
      BASE_CORRECT_POINTS + SPEED_BONUS_POINTS
    )
    expect(sanitizedReveal.submissions?.['p2']?.pointsEarned).toBe(0)
  })

  it('awards +100 base and +50 speed bonus to the fastest correct player, and +100 to slower correct players', () => {
    let state = createMultiplayerGameState({
      mode: 'multiplayer',
      chapter: 3,
      seed: 'duel-scoring-seed',
      players: [
        { id: 'p1', name: 'Ana', isHost: true },
        { id: 'p2', name: 'Ben' },
        { id: 'p3', name: 'Cara' },
      ],
      nowMs: 20_000,
    })

    const card = state.activeCard!
    const correctSlot = getCanonicalSlotIndex(state.timeline, card)
    const wrongSlot = correctSlot === 0 ? 1 : 0

    // Ben locks in slowest (5_000ms) with correct slot
    state = submitDuelPick(state, {
      playerId: 'p2',
      cardId: card.id,
      slotIndex: correctSlot,
      nowMs: 25_000,
    })
    // Cara locks in wrong slot fast (1_500ms) -> should NOT receive speed bonus
    state = submitDuelPick(state, {
      playerId: 'p3',
      cardId: card.id,
      slotIndex: wrongSlot,
      nowMs: 21_500,
    })
    // Ana locks in fastest among correct players (2_000ms)
    state = submitDuelPick(state, {
      playerId: 'p1',
      cardId: card.id,
      slotIndex: correctSlot,
      nowMs: 22_000,
    })

    expect(state.roundPhase).toBe('reveal')
    expect(state.timeline).toHaveLength(2)
    expect(state.timeline[correctSlot].card.id).toBe(card.id)
    expect(state.lastRoundSummary?.fastestCorrectPlayerId).toBe('p1')
    expect(state.lastRoundSummary?.trueSlotIndex).toBe(correctSlot)

    const p1 = state.players.find((p) => p.id === 'p1')!
    const p2 = state.players.find((p) => p.id === 'p2')!
    const p3 = state.players.find((p) => p.id === 'p3')!

    expect(p1.points).toBe(BASE_CORRECT_POINTS + SPEED_BONUS_POINTS) // 150
    expect(p1.score).toBe(1)
    expect(p2.points).toBe(BASE_CORRECT_POINTS) // 100
    expect(p2.score).toBe(1)
    expect(p3.points).toBe(0)
    expect(p3.mistakes).toBe(1)
  })

  it('auto-resolves at 20s timeout and auto-advances after 3s reveal across all 8 rounds to completion', () => {
    let clock = 100_000
    let state = createMultiplayerGameState({
      mode: 'multiplayer',
      chapter: 4,
      seed: 'duel-full-match-seed',
      players: [
        { id: 'p1', name: 'Ana', isHost: true },
        { id: 'p2', name: 'Ben' },
      ],
      nowMs: clock,
    })

    // Play Rounds 1..7 normally, and let Round 8 hit timeout
    for (let round = 1; round <= DUEL_TOTAL_ROUNDS; round++) {
      expect(state.roundNumber).toBe(round)
      expect(state.roundPhase).toBe('picking')
      const card = state.activeCard!
      const correctSlot = getCanonicalSlotIndex(state.timeline, card)

      if (round < DUEL_TOTAL_ROUNDS) {
        // Host p1 answers faster in odd rounds, Ben faster in even rounds
        const p1Time = round % 2 === 1 ? clock + 1_200 : clock + 3_000
        const p2Time = round % 2 === 1 ? clock + 2_500 : clock + 1_000

        state = submitDuelPick(state, {
          playerId: 'p1',
          cardId: card.id,
          slotIndex: correctSlot,
          nowMs: p1Time,
        })
        state = submitDuelPick(state, {
          playerId: 'p2',
          cardId: card.id,
          slotIndex: correctSlot,
          nowMs: p2Time,
        })
        expect(state.roundPhase).toBe('reveal')

        // Before 3s reveal window ends -> applyDuelRoundTimeout does not advance yet
        const beforeRevealEnd = applyDuelRoundTimeout(state, state.revealExpiresAt! - 1)
        expect(beforeRevealEnd.roundNumber).toBe(round)
        expect(beforeRevealEnd.roundPhase).toBe('reveal')

        // At reveal expiry -> advances to next round
        clock = state.revealExpiresAt!
        state = applyDuelRoundTimeout(state, clock)
        expect(state.roundNumber).toBe(round + 1)
        expect(state.roundPhase).toBe('picking')
      } else {
        // Final round: only p1 answers before 20s timeout; p2 times out
        state = submitDuelPick(state, {
          playerId: 'p1',
          cardId: card.id,
          slotIndex: correctSlot,
          nowMs: clock + 4_000,
        })
        expect(state.roundPhase).toBe('picking')

        clock += DUEL_ROUND_DURATION_MS
        state = applyDuelRoundTimeout(state, clock)
        expect(state.roundPhase).toBe('reveal')
        expect(state.submissions?.['p2']?.timedOut).toBe(true)
        expect(state.submissions?.['p2']?.pointsEarned).toBe(0)

        // Wait 3s reveal expiry -> match completes
        clock += DUEL_REVEAL_DURATION_MS
        state = advanceDuelRound(state, clock)
      }
    }

    expect(state.status).toBe('finished')
    expect(state.timeline).toHaveLength(1 + DUEL_TOTAL_ROUNDS)
    expect(state.activeCard).toBeNull()

    // Ana: 4 fastest rounds (4*150=600) + 3 slower rounds (3*100=300) + round 8 fastest (150) = 1050
    // Ben: 3 fastest rounds (3*150=450) + 4 slower rounds (4*100=400) + round 8 timeout (0) = 850
    const ranked = rankDuelPlayers(state.players)
    expect(ranked[0].id).toBe('p1')
    expect(ranked[0].points).toBe(1050)
    expect(ranked[1].id).toBe('p2')
    expect(ranked[1].points).toBe(850)
    expect(state.winnerId).toBe('p1')
  })

  it('allows host NEXT_ROUND intent during reveal to skip remaining 3s wait', () => {
    let state = createMultiplayerGameState({
      mode: 'multiplayer',
      chapter: 1,
      seed: 'duel-host-next-seed',
      players: [
        { id: 'host-1', name: 'Ana', isHost: true },
        { id: 'peer-2', name: 'Ben' },
      ],
      nowMs: 1_000,
    })

    const card = state.activeCard!
    const slot = getCanonicalSlotIndex(state.timeline, card)
    state = submitDuelPick(state, { playerId: 'host-1', cardId: card.id, slotIndex: slot, nowMs: 2_000 })
    state = submitDuelPick(state, { playerId: 'peer-2', cardId: card.id, slotIndex: slot, nowMs: 3_000 })
    expect(state.roundPhase).toBe('reveal')

    // Peer cannot force NEXT_ROUND
    const peerAttempt = processHostMoveIntent(
      state,
      'host-1',
      { type: 'NEXT_ROUND', playerId: 'peer-2', cardId: card.id, slotIndex: 0 },
      3_200
    )
    expect(peerAttempt.accepted).toBe(false)

    // Host can advance immediately
    const hostNext = processHostMoveIntent(
      state,
      'host-1',
      { type: 'NEXT_ROUND', playerId: 'host-1', cardId: card.id, slotIndex: 0 },
      3_200
    )
    expect(hostNext.accepted).toBe(true)
    expect(hostNext.state.roundNumber).toBe(2)
    expect(hostNext.state.roundPhase).toBe('picking')
  })

  it('awards the speed bonus to the earlier seat when response times match at 0 cumulative time', () => {
    let state = createMultiplayerGameState({
      mode: 'multiplayer',
      chapter: 2,
      seed: 'duel-seat-tie-seed',
      players: [
        { id: 'p1', name: 'Player 1', isHost: true },
        { id: 'p2', name: 'Player 2' },
      ],
      nowMs: 1_000,
    })
    const card = state.activeCard!
    const slot = getCanonicalSlotIndex(state.timeline, card)
    state = submitDuelPick(state, {
      playerId: 'p2',
      cardId: card.id,
      slotIndex: slot,
      nowMs: 2_000,
      responseTimeMs: 2_000,
    })
    state = submitDuelPick(state, {
      playerId: 'p1',
      cardId: card.id,
      slotIndex: slot,
      nowMs: 2_000,
      responseTimeMs: 2_000,
    })
    expect(state.lastRoundSummary?.fastestCorrectPlayerId).toBe('p1')
    expect(state.lastRoundSummary?.verdictBanner).toBe(
      'Both Correct! +50 Speed Bonus ⚡'
    )
    expect(state.players.find((p) => p.id === 'p1')?.points).toBe(
      BASE_CORRECT_POINTS + SPEED_BONUS_POINTS
    )
    expect(state.players.find((p) => p.id === 'p2')?.points).toBe(
      BASE_CORRECT_POINTS
    )
  })

  it('keeps simultaneous picks hidden, then breaks a speed-bonus tie and names the verdict', () => {
    let state = createMultiplayerGameState({
      mode: 'multiplayer',
      chapter: 1,
      seed: 'duel-tie-seed',
      players: [
        { id: 'p1', name: 'Player 1', isHost: true },
        { id: 'p2', name: 'Player 2' },
      ],
      nowMs: 50_000,
    })

    const firstCard = state.activeCard!
    const firstSlot = getCanonicalSlotIndex(state.timeline, firstCard)
    const wrongSlot = firstSlot === 0 ? 1 : 0

    // Both lock the same round before reveal. Player 2 is quicker, so they
    // carry the lower cumulative time into the tie on the next card.
    state = submitDuelPick(state, {
      playerId: 'p1',
      cardId: firstCard.id,
      slotIndex: firstSlot,
      nowMs: 53_000,
      responseTimeMs: 3_000,
    })
    const hidden = sanitizeDuelStateForBroadcast(state)
    expect(hidden.roundPhase).toBe('picking')
    expect(hidden.submissions?.p1?.hasLockedIn).toBe(true)
    expect(hidden.submissions?.p1?.slotIndex).toBeNull()

    state = submitDuelPick(state, {
      playerId: 'p2',
      cardId: firstCard.id,
      slotIndex: firstSlot,
      nowMs: 51_000,
      responseTimeMs: 1_000,
    })
    expect(state.roundPhase).toBe('reveal')
    expect(state.lastRoundSummary?.verdictBanner).toBe(
      'Both Correct! +50 Speed Bonus ⚡'
    )
    expect(
      getDuelVerdictType(state.players, state.lastRoundSummary!.submissions)
    ).toBe('both-correct')
    expect(state.lastRoundSummary?.fastestCorrectPlayerId).toBe('p2')
    expect(state.timeline[state.lastRoundSummary!.trueSlotIndex].card.id).toBe(
      firstCard.id
    )

    state = advanceDuelRound(state, 54_000)
    const secondCard = state.activeCard!
    const secondSlot = getCanonicalSlotIndex(state.timeline, secondCard)

    // Identical correct times: Player 2 wins the +50 because their earlier
    // round left them with the lower totalTimeMs.
    state = submitDuelPick(state, {
      playerId: 'p1',
      cardId: secondCard.id,
      slotIndex: secondSlot,
      nowMs: 56_000,
      responseTimeMs: 2_000,
    })
    state = submitDuelPick(state, {
      playerId: 'p2',
      cardId: secondCard.id,
      slotIndex: secondSlot,
      nowMs: 56_000,
      responseTimeMs: 2_000,
    })
    expect(state.lastRoundSummary?.fastestCorrectPlayerId).toBe('p2')
    expect(state.players.find((p) => p.id === 'p2')?.points).toBe(
      BASE_CORRECT_POINTS + SPEED_BONUS_POINTS + BASE_CORRECT_POINTS + SPEED_BONUS_POINTS
    )
    expect(state.players.find((p) => p.id === 'p1')?.points).toBe(
      BASE_CORRECT_POINTS + BASE_CORRECT_POINTS
    )

    state = advanceDuelRound(state, 60_000)
    const thirdCard = state.activeCard!
    const thirdSlot = getCanonicalSlotIndex(state.timeline, thirdCard)
    state = submitDuelPick(state, {
      playerId: 'p1',
      cardId: thirdCard.id,
      slotIndex: thirdSlot,
      nowMs: 61_000,
      responseTimeMs: 1_000,
    })
    state = submitDuelPick(state, {
      playerId: 'p2',
      cardId: thirdCard.id,
      slotIndex: wrongSlot,
      nowMs: 61_200,
      responseTimeMs: 1_200,
    })
    expect(state.lastRoundSummary?.verdictBanner).toBe('Player 1 Only!')
    expect(getDuelVerdictType(state.players, state.lastRoundSummary!.submissions)).toBe(
      'player1-only'
    )
    expect(buildDuelVerdictBanner(state.players, state.lastRoundSummary!.submissions)).toBe(
      'Player 1 Only!'
    )

    state = advanceDuelRound(state, 65_000)
    const missedCard = state.activeCard!
    state = applyDuelRoundTimeout(state, 65_000 + DUEL_ROUND_DURATION_MS)
    expect(state.roundPhase).toBe('reveal')
    expect(state.submissions?.p1?.timedOut).toBe(true)
    expect(state.submissions?.p1?.slotIndex).toBeNull()
    expect(state.submissions?.p2?.pointsEarned).toBe(0)
    expect(state.lastRoundSummary?.verdictBanner).toBe('Both Missed')
    expect(getDuelVerdictType(state.players, state.lastRoundSummary!.submissions)).toBe(
      'both-missed'
    )
    expect(state.timeline.some((entry) => entry.card.id === missedCard.id)).toBe(true)
  })
})
