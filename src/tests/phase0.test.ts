import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { CHAPTERS, validateCardsDataset } from '../data/cards.schema'
import testsPayload from '../data/tests.json'
import {
  computeCuiMean,
  computeSusScore,
  CUI_INSTRUMENT,
  SUS_INSTRUMENT,
} from '../research/instruments'
import { LocalTransport } from '../transport/LocalTransport'

describe('Phase 0 — cards.json & schema integrity', () => {
  it('validates 52+ cards across Chapters 1–4 with zero schema errors', () => {
    const raw = JSON.parse(
      readFileSync(new URL('../data/cards.json', import.meta.url), 'utf8')
    ) as unknown
    const result = validateCardsDataset(raw)

    expect(result.errors).toEqual([])
    expect(result.valid).toBe(true)
    expect(result.stats.total).toBe(52)
    expect(result.stats.verifiedCount).toBe(0)
    expect(result.stats.unverifiedCount).toBe(52)
    expect(result.stats.perChapter).toEqual({ 1: 12, 2: 12, 3: 12, 4: 16 })
    expect(CHAPTERS).toHaveLength(4)
  })
})

describe('Phase 0 — Pre/Post test & research instruments', () => {
  it('contains balanced 10-item Pre-Test and 10-item Post-Test', () => {
    expect(testsPayload.preTest).toHaveLength(10)
    expect(testsPayload.postTest).toHaveLength(10)

    for (const item of [...testsPayload.preTest, ...testsPayload.postTest]) {
      expect(item.options).toHaveLength(4)
      expect(item.correctIndex).toBeGreaterThanOrEqual(0)
      expect(item.correctIndex).toBeLessThan(4)
    }
  })

  it('computes SUS and CUI scores accurately', () => {
    expect(SUS_INSTRUMENT.items).toHaveLength(10)
    expect(CUI_INSTRUMENT.items).toHaveLength(4)

    // Ideal positive SUS responses: 5 on odd items, 1 on even items => 100
    const perfectSus = Object.fromEntries(
      SUS_INSTRUMENT.items.map((item) => [
        item.id,
        item.reverseScored ? 1 : 5,
      ])
    ) as Record<string, 1 | 5>
    expect(computeSusScore(perfectSus)).toBe(100)

    const cui = Object.fromEntries(
      CUI_INSTRUMENT.items.map((item) => [item.id, 4])
    ) as Record<string, 4>
    expect(computeCuiMean(cui)).toBe(4)
  })
})

describe('Phase 0 — LocalTransport offline contract', () => {
  it('creates room, broadcasts state, and tracks presence offline', async () => {
    const transport = new LocalTransport<{ turn: number }>()
    const seenStates: number[] = []
    const unsub = transport.onStateUpdate((s) => seenStates.push(s.turn))

    const joined = await transport.createRoom({ nickname: 'Student 1', chapter: 1 })
    expect(joined.roomCode).toHaveLength(5)
    expect(transport.getStatus()).toBe('connected')

    await transport.broadcastState({ turn: 2 })
    expect(seenStates).toEqual([2])
    unsub()
  })
})
