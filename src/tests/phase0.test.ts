import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { CHAPTERS, validateCardsDataset } from '../data/cards.schema'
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
