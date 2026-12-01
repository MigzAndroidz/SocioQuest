import { describe, expect, it } from 'vitest'
import {
  applyMove,
  buildRaceDeck,
  createGame,
  createRng,
  getCanonicalSlotIndex,
} from '../engine'

describe('Race Deck Scoping & Draw Pile Capping', () => {
  it('scopes Chapter 1–3 to 12-card era sets with a capped draw pile', () => {
    const rng = createRng('test-ch1-scope')
    const deck = buildRaceDeck(rng, { chapter: 1, playerCount: 2 })

    // Total cards = seedCard (1) + cards (11) = 12 cards
    expect(deck.seedCard.chapter).toBe(1)
    for (const card of deck.cards) {
      expect(card.chapter).toBe(1)
    }
    // For 2 players (8 cards dealt), draw pile is 11 - 8 = 3 cards
    expect(deck.cards.length).toBe(11)
  })

  it('scopes Chapter 4 to Chapter 4 events and caps the draw pile', () => {
    const rng = createRng('test-ch4-scope')
    const deck = buildRaceDeck(rng, { chapter: 4, playerCount: 2 })

    expect(deck.seedCard.chapter).toBe(4)
    for (const card of deck.cards) {
      expect(card.chapter).toBe(4)
    }
    // 8 cards dealt + 5 max draw pile = 13 cards in deck.cards
    expect(deck.cards.length).toBeLessThanOrEqual(13)
  })

  it('generates a balanced 12-card Quick Blitz deck when chapter is null', () => {
    const rng = createRng('test-blitz-scope')
    const deck = buildRaceDeck(rng, { chapter: null, playerCount: 2 })

    const allCards = [deck.seedCard, ...deck.cards]
    expect(allCards).toHaveLength(12)

    // Verify events span across chapters 1, 2, 3, and 4
    const chaptersPresent = new Set(allCards.map((c) => c.chapter))
    expect(chaptersPresent.has(1)).toBe(true)
    expect(chaptersPresent.has(2)).toBe(true)
    expect(chaptersPresent.has(3)).toBe(true)
    expect(chaptersPresent.has(4)).toBe(true)
  })

  it('builds a scoped 8-round Simultaneous Shared-Card Duel deck + 1 anchor for 4 players', () => {
    const rng = createRng('test-4p-ch1')
    const deck = buildRaceDeck(rng, { chapter: 1, playerCount: 4 })

    // 1 anchor + 8 shared rounds = 9 cards minimum
    expect(deck.cards.length).toBeGreaterThanOrEqual(9)

    const game = createGame({
      mode: 'multiplayer',
      chapter: 1,
      players: [
        { id: 'p1', name: 'Player 1' },
        { id: 'p2', name: 'Player 2' },
        { id: 'p3', name: 'Player 3' },
        { id: 'p4', name: 'Player 4' },
      ],
      seed: 'mp-4p-test',
      nowMs: 1000,
    })

    for (const player of game.players) {
      expect(player.hand).toHaveLength(0)
      expect(player.points ?? 0).toBe(0)
    }
    expect(game.timeline).toHaveLength(1)
    expect(game.activeCard).toBeDefined()
    expect(game.drawPile).toHaveLength(7)
    expect(game.totalRounds).toBe(8)
    expect(game.roundNumber).toBe(1)
  })

  it('prevents winning on an incorrect placement even on the final card', () => {
    const state = createGame({
      mode: 'versus-ai',
      chapter: 1,
      seed: 'no-win-on-miss',
      nowMs: 1000,
    })

    const human = state.players[0]
    const card = human.hand[0]
    const correctSlot = getCanonicalSlotIndex(state.timeline, card)
    const wrongSlot = correctSlot === 0 ? state.timeline.length : 0

    // Set human hand to just 1 card
    const singleCardState = {
      ...state,
      drawPile: [], // empty draw pile
      players: [
        { ...human, hand: [card] },
        state.players[1],
      ],
    }

    const nextState = applyMove(singleCardState, {
      type: 'PLACE_CARD',
      playerId: human.id,
      cardId: card.id,
      slotIndex: wrongSlot,
      nowMs: 2000,
    })

    expect(nextState.lastOutcome?.isCorrect).toBe(false)
    expect(nextState.status).toBe('playing')
    expect(nextState.winnerId).toBeNull()
  })
})
