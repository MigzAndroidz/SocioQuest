import { describe, expect, it } from 'vitest'
import {
  buildChapterDeck,
  buildDailyDeck,
  checkDeckAmbiguity,
  createGame,
  createRng,
  NATIVE_CARDS,
} from '../engine'

describe('Seeded determinism & deck builder', () => {
  it('produces identical Daily Quest deals for the same YYYY-MM-DD seed', () => {
    const deckA = buildDailyDeck('2026-11-29')
    const deckB = buildDailyDeck('2026-11-29')
    const deckNextDay = buildDailyDeck('2026-11-30')

    expect(deckA.seedCard.id).toBe(deckB.seedCard.id)
    expect(deckA.cards.map((c) => c.id)).toEqual(deckB.cards.map((c) => c.id))
    expect(deckA.cards).toHaveLength(8)

    // Ensure coverage across all 4 chapters in a 9-card daily set
    const chaptersRepresented = new Set([
      deckA.seedCard.chapter,
      ...deckA.cards.map((c) => c.chapter),
    ])
    expect(chaptersRepresented).toEqual(new Set([1, 2, 3, 4]))

    expect(deckA.cards.map((c) => c.id)).not.toEqual(
      deckNextDay.cards.map((c) => c.id)
    )
  })

  it('creates identical GameState snapshots for identical Daily Quest seeds', () => {
    const g1 = createGame({ mode: 'solo-daily', dateKey: '2026-11-29' })
    const g2 = createGame({ mode: 'solo-daily', dateKey: '2026-11-29' })

    expect(g1.timeline[0].card.id).toBe(g2.timeline[0].card.id)
    expect(g1.activeCard?.id).toBe(g2.activeCard?.id)
    expect(g1.drawPile.map((c) => c.id)).toEqual(g2.drawPile.map((c) => c.id))
    expect(g1.lives).toBe(3)
    expect(g1.totalMysteryCards).toBe(8)
  })

  it('builds complete chapter decks (12 for Ch1–3, 16 for Ch4) and passes ambiguity check', () => {
    expect(checkDeckAmbiguity(NATIVE_CARDS).hasAmbiguity).toBe(false)

    const ch1 = buildChapterDeck(1, createRng('ch1-seed'))
    const ch4 = buildChapterDeck(4, createRng('ch4-seed'))
    expect(ch1.cards).toHaveLength(11)
    expect(ch4.cards).toHaveLength(15)
  })
})
