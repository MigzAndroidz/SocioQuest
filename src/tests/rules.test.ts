import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { HistoricalCard } from '../data/cards.schema'
import {
  applyMove,
  applyTurnTimeout,
  createGame,
  DUEL_ROUND_DURATION_MS,
  getCanonicalSlotIndex,
  isValidPlacement,
  markPlayerDisconnected,
  NATIVE_CARDS,
  pruneExpiredDisconnects,
  RECONNECT_GRACE_MS,
  reconnectPlayer,
  type TimelineEntry,
} from '../engine'

function collectTsFiles(dir: string): string[] {
  const out: string[] = []
  for (const name of readdirSync(dir)) {
    const full = join(dir, name)
    if (statSync(full).isDirectory()) {
      out.push(...collectTsFiles(full))
    } else if (name.endsWith('.ts')) {
      out.push(full)
    }
  }
  return out
}

const makeSyntheticCard = (
  id: string,
  isoDate: string,
  chapter: 1 | 2 | 3 | 4 = 1
): HistoricalCard => ({
  id,
  chapter,
  title: `Event ${id}`,
  blurb: 'Synthetic historical event description without numeric clues.',
  category: 'Colonial Policy',
  isoDate,
  sortKey: Number(isoDate.replace(/-/g, '')),
  year: Number(isoDate.slice(0, 4)),
  displayDate: isoDate,
  explanation: 'Synthetic historical explanation for automated engine verification.',
  verified: false,
})

describe('Engine architectural purity', () => {
  it('contains zero React, DOM, window, localStorage, or network imports in src/engine', () => {
    const files = collectTsFiles(join(process.cwd(), 'src', 'engine'))
    expect(files.length).toBeGreaterThanOrEqual(8)

    const forbiddenPatterns = [
      /from\s+['"]react['"]/,
      /from\s+['"]react-dom['"]/,
      /from\s+['"]@dnd-kit/,
      /from\s+['"]zustand['"]/,
      /from\s+['"]@supabase/,
      /from\s+['"][^'"]*(?:transport|state|ui|research)/,
      /\bwindow\./,
      /\bdocument\./,
      /\blocalStorage\b/,
      /\bsessionStorage\b/,
      /\bfetch\s*\(/,
    ]

    for (const file of files) {
      const content = readFileSync(file, 'utf8')
      for (const pattern of forbiddenPatterns) {
        expect(content, `${file} matched forbidden pattern ${pattern}`).not.toMatch(
          pattern
        )
      }
    }
  })
})

describe('Chronological placement validity & equal ISO dates', () => {
  const c1869 = makeSyntheticCard('s-1869', '1869-11-17')
  const c1872a = makeSyntheticCard('s-1872a', '1872-01-20')
  const c1872b = makeSyntheticCard('s-1872b', '1872-01-20')
  const c1896 = makeSyntheticCard('s-1896', '1896-08-23')

  it('validates earlier, between, and later placements accurately', () => {
    const timeline: TimelineEntry[] = [
      {
        card: c1872a,
        isSeed: true,
        placedByPlayerId: 'seed',
        wasCorrect: true,
        placedOrder: 0,
      },
      {
        card: c1896,
        isSeed: false,
        placedByPlayerId: 'p1',
        wasCorrect: true,
        placedOrder: 1,
      },
    ]

    expect(isValidPlacement(timeline, c1869, 0)).toBe(true)
    expect(isValidPlacement(timeline, c1869, 1)).toBe(false)
    expect(isValidPlacement(timeline, c1869, 2)).toBe(false)
    expect(isValidPlacement(timeline, c1869, -1)).toBe(false)
    expect(isValidPlacement(timeline, c1869, 3)).toBe(false)
  })

  it('accepts equal ISO dates immediately before or after matching-date cards', () => {
    const timeline: TimelineEntry[] = [
      {
        card: c1869,
        isSeed: false,
        placedByPlayerId: 'p1',
        wasCorrect: true,
        placedOrder: 1,
      },
      {
        card: c1872a,
        isSeed: true,
        placedByPlayerId: 'seed',
        wasCorrect: true,
        placedOrder: 0,
      },
      {
        card: c1896,
        isSeed: false,
        placedByPlayerId: 'p1',
        wasCorrect: true,
        placedOrder: 2,
      },
    ]

    // c1872b shares 1872-01-20 with c1872a (at index 1)
    expect(isValidPlacement(timeline, c1872b, 0)).toBe(false) // before 1869
    expect(isValidPlacement(timeline, c1872b, 1)).toBe(true) // right before 1872a
    expect(isValidPlacement(timeline, c1872b, 2)).toBe(true) // right after 1872a
    expect(isValidPlacement(timeline, c1872b, 3)).toBe(false) // after 1896
  })
})

describe('True-position auto-insertion, 3-heart lives, and penalty draws', () => {
  it('auto-inserts misplaced solo card at true chronological position and deducts 1 heart', () => {
    let state = createGame({
      mode: 'solo-chapter',
      chapter: 1,
      seed: 'test-solo-ch1',
      nowMs: 1000,
    })

    expect(state.lives).toBe(3)
    expect(state.timeline).toHaveLength(1)

    const firstCard = state.activeCard!
    const trueSlot = getCanonicalSlotIndex(state.timeline, firstCard)
    const wrongSlot = trueSlot === 0 ? 1 : 0

    state = applyMove(state, {
      type: 'PLACE_CARD',
      playerId: 'solo-player',
      cardId: firstCard.id,
      slotIndex: wrongSlot,
      nowMs: 2000,
    })

    expect(state.lives).toBe(2)
    expect(state.lastOutcome?.isCorrect).toBe(false)
    expect(state.lastOutcome?.insertedSlotIndex).toBe(trueSlot)
    expect(state.timeline[trueSlot].card.id).toBe(firstCard.id)
    expect(state.timeline[trueSlot].wasCorrect).toBe(false)

    // Lose remaining 2 hearts
    for (let i = 0; i < 2; i += 1) {
      const card = state.activeCard!
      const correct = getCanonicalSlotIndex(state.timeline, card)
      const bad = correct === 0 ? state.timeline.length : 0
      state = applyMove(state, {
        type: 'PLACE_CARD',
        playerId: 'solo-player',
        cardId: card.id,
        slotIndex: bad,
        nowMs: 3000 + i * 1000,
      })
    }

    expect(state.lives).toBe(0)
    expect(state.status).toBe('lost')
    expect(state.activeCard).toBeNull()
  })

  it('handles Vs AI penalty card draws on mistakes and shrinks hand on correct placement', () => {
    let state = createGame({
      mode: 'versus-ai',
      seed: 'vs-ai-penalty-test',
      aiSkill: 'medium',
      nowMs: 1000,
    })

    expect(state.players[0].hand).toHaveLength(4)
    expect(state.players[1].hand).toHaveLength(4)
    const initialDrawCount = state.drawPile.length

    // Human makes a wrong move -> hand stays at 4 (1 placed + 1 penalty drawn)
    const humanCard = state.players[0].hand[0]
    const trueSlot = getCanonicalSlotIndex(state.timeline, humanCard)
    const wrongSlot = trueSlot === 0 ? 1 : 0

    state = applyMove(state, {
      type: 'PLACE_CARD',
      playerId: 'player-1',
      cardId: humanCard.id,
      slotIndex: wrongSlot,
      nowMs: 2000,
    })

    expect(state.lastOutcome?.isCorrect).toBe(false)
    expect(state.lastOutcome?.penaltyCardDrawn).not.toBeNull()
    expect(state.players[0].hand).toHaveLength(4)
    expect(state.drawPile).toHaveLength(initialDrawCount - 1)
    expect(state.currentTurnIndex).toBe(1)

    // AI makes a correct move -> AI hand shrinks to 3
    const aiCard = state.players[1].hand[0]
    const aiCorrectSlot = getCanonicalSlotIndex(state.timeline, aiCard)
    state = applyMove(state, {
      type: 'PLACE_CARD',
      playerId: 'ai-bot',
      cardId: aiCard.id,
      slotIndex: aiCorrectSlot,
      nowMs: 3000,
    })

    expect(state.lastOutcome?.isCorrect).toBe(true)
    expect(state.lastOutcome?.penaltyCardDrawn).toBeNull()
    expect(state.players[1].hand).toHaveLength(3)
    expect(state.currentTurnIndex).toBe(0)
  })

  it('supports multiplayer 20s duel round timeout and 20s disconnect/rejoin rules', () => {
    let state = createGame({
      mode: 'multiplayer',
      seed: 'mp-room-test',
      players: [
        { id: 'p1', name: 'Ana', isHost: true },
        { id: 'p2', name: 'Ben' },
        { id: 'p3', name: 'Cara' },
      ],
      nowMs: 10_000,
      cards: NATIVE_CARDS,
    })

    expect(state.turnExpiresAt).toBe(10_000 + DUEL_ROUND_DURATION_MS)
    expect(state.roundPhase).toBe('picking')
    expect(state.activeCard).toBeDefined()

    // Timeout round 1 at 10_000 + 20_000 -> transitions to reveal, marks players timed out
    state = applyTurnTimeout(state, 10_000 + DUEL_ROUND_DURATION_MS)
    expect(state.roundPhase).toBe('reveal')
    expect(state.submissions?.['p1']?.timedOut).toBe(true)

    // p2 disconnects at 45_000 and reconnects within 20s at 60_000
    state = markPlayerDisconnected(state, 'p2', 45_000)
    expect(state.players[1].connected).toBe(false)
    state = reconnectPlayer(state, 'p2', 60_000)
    expect(state.players[1].connected).toBe(true)

    // p1 (host) disconnects at 65_000 and exceeds 20s grace -> forfeited + host migrates
    state = markPlayerDisconnected(state, 'p1', 65_000)
    state = pruneExpiredDisconnects(state, 65_000 + RECONNECT_GRACE_MS + 1)
    expect(state.players[0].forfeited).toBe(true)
    expect(state.players[1].isHost).toBe(true)
    expect(state.status).toBe('playing')
  })
})
