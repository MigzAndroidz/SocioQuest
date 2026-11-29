import { describe, expect, it } from 'vitest'
import {
  applyMove,
  chooseAiMove,
  chooseSlot,
  createGame,
  createRng,
  getCanonicalSlotIndex,
  isValidPlacement,
  NATIVE_CARDS,
  type AiSkill,
  type TimelineEntry,
} from '../engine'

function simulateAiAccuracy(skill: AiSkill, trials: number): number {
  const rng = createRng(`ai-eval-${skill}`)
  // Build a representative 6-card timeline spanning 1869–1898
  const anchorIds = ['ch1-01', 'ch1-10', 'ch2-04', 'ch2-09', 'ch3-09', 'ch4-08']
  const timeline: TimelineEntry[] = anchorIds.map((id, idx) => ({
    card: NATIVE_CARDS.find((c) => c.id === id)!,
    isSeed: idx === 0,
    placedByPlayerId: 'seed',
    wasCorrect: true,
    placedOrder: idx,
  }))
  const testCards = NATIVE_CARDS.filter((c) => !anchorIds.includes(c.id))

  let correctCount = 0
  for (let i = 0; i < trials; i += 1) {
    const candidate = testCards[i % testCards.length]
    const chosenSlot = chooseSlot(timeline, candidate, skill, rng)
    expect(chosenSlot).toBeGreaterThanOrEqual(0)
    expect(chosenSlot).toBeLessThanOrEqual(timeline.length)

    if (isValidPlacement(timeline, candidate, chosenSlot)) {
      correctCount += 1
    }
  }
  return correctCount / trials
}

describe('AI skill separation & determinism', () => {
  it('separates easy, medium, and hard AI accuracy reliably', () => {
    const trials = 300
    const easyAcc = simulateAiAccuracy('easy', trials)
    const medAcc = simulateAiAccuracy('medium', trials)
    const hardAcc = simulateAiAccuracy('hard', trials)

    expect(easyAcc).toBeLessThan(0.55)
    expect(medAcc).toBeGreaterThan(0.6)
    expect(medAcc).toBeLessThan(0.84)
    expect(hardAcc).toBeGreaterThan(0.85)
    expect(hardAcc).toBeGreaterThan(medAcc)
    expect(medAcc).toBeGreaterThan(easyAcc)
  })

  it('produces identical slot picks for identical RNG seeds', () => {
    const timeline: TimelineEntry[] = [
      {
        card: NATIVE_CARDS[4],
        isSeed: true,
        placedByPlayerId: 'seed',
        wasCorrect: true,
        placedOrder: 0,
      },
    ]
    const card = NATIVE_CARDS[0]
    const slotA = chooseSlot(timeline, card, 'medium', createRng('same-seed'))
    const slotB = chooseSlot(timeline, card, 'medium', createRng('same-seed'))
    expect(slotA).toBe(slotB)
  })

  it('plays a complete headless Vs AI match to a deterministic winner', () => {
    let state = createGame({
      mode: 'versus-ai',
      seed: 'full-ai-match',
      aiSkill: 'hard',
      nowMs: 1000,
    })
    const aiRng = createRng('ai-turn-rng')

    let safety = 0
    while (state.status === 'playing' && safety < 40) {
      safety += 1
      const active = state.players[state.currentTurnIndex]
      if (active.kind === 'human') {
        const card = active.hand[0]
        const slot = getCanonicalSlotIndex(state.timeline, card)
        state = applyMove(state, {
          type: 'PLACE_CARD',
          playerId: active.id,
          cardId: card.id,
          slotIndex: slot,
          nowMs: 1000 + safety * 500,
        })
      } else {
        state = applyMove(state, chooseAiMove(state, aiRng, 1000 + safety * 500))
      }
    }

    expect(state.status).toBe('finished')
    expect(state.winnerId).toBeTruthy()
    const winner = state.players.find((p) => p.id === state.winnerId)
    expect(winner?.hand).toHaveLength(0)
  })
})
