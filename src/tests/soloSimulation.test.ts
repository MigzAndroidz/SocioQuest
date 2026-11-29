import { describe, expect, it } from 'vitest'
import {
  applyMove,
  buildEmojiGrid,
  createGame,
  getCanonicalSlotIndex,
  getDateSortKey,
} from '../engine'

describe('Headless full Solo game simulation', () => {
  it('completes a full 9-card Daily Quest from start to victory', () => {
    let state = createGame({
      mode: 'solo-daily',
      dateKey: '2026-11-29',
      playerName: 'Research Participant 01',
      nowMs: 1000,
    })

    expect(state.status).toBe('playing')
    expect(state.timeline).toHaveLength(1)
    expect(state.totalMysteryCards).toBe(8)

    let step = 0
    while (state.status === 'playing' && state.activeCard) {
      step += 1
      const correctSlot = getCanonicalSlotIndex(state.timeline, state.activeCard)
      state = applyMove(state, {
        type: 'PLACE_CARD',
        playerId: 'solo-player',
        cardId: state.activeCard.id,
        slotIndex: correctSlot,
        nowMs: 1000 + step * 1500,
      })
    }

    expect(step).toBe(8)
    expect(state.status).toBe('won')
    expect(state.lives).toBe(3)
    expect(state.players[0].score).toBe(8)
    expect(state.players[0].bestStreak).toBe(8)
    expect(state.timeline).toHaveLength(9)
    expect(buildEmojiGrid(state.guessHistory)).toBe('🟩🟩🟩🟩🟩🟩🟩🟩')

    // Confirm final timeline is strictly non-decreasing chronologically
    for (let i = 1; i < state.timeline.length; i += 1) {
      expect(getDateSortKey(state.timeline[i - 1].card)).toBeLessThanOrEqual(
        getDateSortKey(state.timeline[i].card)
      )
    }
  })

  it('completes a full 16-card Chapter 4 Study simulation with mixed accuracy', () => {
    let state = createGame({
      mode: 'solo-chapter',
      chapter: 4,
      seed: 'ch4-headless-sim',
      nowMs: 1000,
    })

    expect(state.totalMysteryCards).toBe(15)

    // Intentionally make 2 mistakes early, then answer remaining cards correctly
    let moveIdx = 0
    while (state.status === 'playing' && state.activeCard) {
      moveIdx += 1
      const correctSlot = getCanonicalSlotIndex(state.timeline, state.activeCard)
      const chosenSlot =
        moveIdx <= 2
          ? correctSlot === 0
            ? state.timeline.length
            : 0
          : correctSlot

      state = applyMove(state, {
        type: 'PLACE_CARD',
        playerId: 'solo-player',
        cardId: state.activeCard.id,
        slotIndex: chosenSlot,
        nowMs: 1000 + moveIdx * 1000,
      })
    }

    expect(moveIdx).toBe(15)
    expect(state.status).toBe('won')
    expect(state.lives).toBe(1)
    expect(state.players[0].score).toBe(13)
    expect(state.players[0].mistakes).toBe(2)
    expect(state.timeline).toHaveLength(16)
    expect(buildEmojiGrid(state.guessHistory).startsWith('🟥🟥🟩')).toBe(true)
  })
})
