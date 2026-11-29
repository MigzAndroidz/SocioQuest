import { describe, expect, it } from 'vitest'
import { CHAPTER_METADATA, HISTORICAL_EVENTS } from '../data/events'
import {
  buildEmojiGrid,
  buildResearchCode,
  buildShareText,
  dealChapterPuzzle,
  dealDailyPuzzle,
  DEFAULT_DAILY_STATS,
  formatShortDate,
  getLocalDateKey,
  getWinRate,
  getYesterdayDateKey,
  insertEventChronologically,
  isPlacementCorrect,
  recordDailyOutcome,
  type PlacedCard,
} from './gameEngine'

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

describe('HISTORICAL_EVENTS database integrity', () => {
  it('contains exactly 48 verified events (12 per chapter)', () => {
    expect(HISTORICAL_EVENTS).toHaveLength(48)
    for (const ch of [1, 2, 3, 4] as const) {
      const chEvents = HISTORICAL_EVENTS.filter((e) => e.chapter === ch)
      expect(chEvents).toHaveLength(12)
    }
  })

  it('has unique ids, unique sortKeys, valid years, and titles <= 55 chars', () => {
    const ids = new Set<string>()
    const sortKeys = new Set<number>()

    for (const ev of HISTORICAL_EVENTS) {
      expect(ids.has(ev.id)).toBe(false)
      ids.add(ev.id)

      expect(sortKeys.has(ev.sortKey)).toBe(false)
      sortKeys.add(ev.sortKey)

      expect(ev.title.length).toBeLessThanOrEqual(55)
      expect(Math.floor(ev.sortKey / 10000)).toBe(ev.year)
      expect(ev.fact.trim().length).toBeGreaterThan(20)
      expect(ev.displayDate.trim().length).toBeGreaterThan(4)
    }
  })

  it('contains zero digits and zero month names inside any clue text', () => {
    for (const ev of HISTORICAL_EVENTS) {
      expect(ev.clue, `Clue for ${ev.id} contains digits`).not.toMatch(/\d/)
      for (const month of MONTH_NAMES) {
        expect(
          ev.clue,
          `Clue for ${ev.id} mentions month ${month}`
        ).not.toMatch(new RegExp(`\\b${month}\\b`))
      }
    }
  })

  it('has valid anchor IDs for all 4 chapters', () => {
    for (const meta of CHAPTER_METADATA) {
      const match = HISTORICAL_EVENTS.find(
        (e) => e.id === meta.anchorId && e.chapter === meta.chapter
      )
      expect(match).toBeDefined()
    }
  })
})

describe('Daily & Chapter puzzle dealing', () => {
  it('deals a deterministic 9-card Daily Quest (1 Anchor + 8 mystery) for a given date', () => {
    const runA = dealDailyPuzzle('2026-11-28')
    const runB = dealDailyPuzzle('2026-11-28')
    const runOtherDay = dealDailyPuzzle('2026-11-29')

    expect(runA.deck).toHaveLength(8)
    expect(runA.anchor.id).toBe(runB.anchor.id)
    expect(runA.deck.map((d) => d.id)).toEqual(runB.deck.map((d) => d.id))

    const allNineIds = new Set([runA.anchor.id, ...runA.deck.map((d) => d.id)])
    expect(allNineIds.size).toBe(9)

    // Different dates should produce distinct deals
    expect(runA.deck.map((d) => d.id)).not.toEqual(runOtherDay.deck.map((d) => d.id))
  })

  it('deals 12 cards (1 Anchor + 11 mystery) for each Chapter Study mode', () => {
    for (const ch of [1, 2, 3, 4] as const) {
      const puzzle = dealChapterPuzzle(ch)
      expect(puzzle.anchor.chapter).toBe(ch)
      expect(puzzle.deck).toHaveLength(11)
      expect(puzzle.deck.every((d) => d.chapter === ch)).toBe(true)
      expect(puzzle.deck.some((d) => d.id === puzzle.anchor.id)).toBe(false)
    }
  })
})

describe('Timeline placement validation & chronological insertion', () => {
  const ch1 = HISTORICAL_EVENTS.filter((e) => e.chapter === 1)
  const mutiny = ch1.find((e) => e.id === 'ch1-05')! // Jan 20, 1872
  const suez = ch1.find((e) => e.id === 'ch1-02')! // Nov 17, 1869
  const gomburza = ch1.find((e) => e.id === 'ch1-10')! // Feb 17, 1872
  const retake = ch1.find((e) => e.id === 'ch1-06')! // Jan 22, 1872

  it('validates earlier, between, and later placements accurately including same-year YYYYMMDD order', () => {
    const initial: PlacedCard[] = [
      { event: mutiny, isAnchor: true, wasCorrect: true, placedOrder: 0 },
    ]

    expect(isPlacementCorrect(initial, suez, 0)).toBe(true)
    expect(isPlacementCorrect(initial, suez, 1)).toBe(false)

    const withSuez = insertEventChronologically(initial, {
      event: suez,
      isAnchor: false,
      wasCorrect: true,
      placedOrder: 1,
    }).nextTimeline

    expect(withSuez.map((c) => c.event.id)).toEqual(['ch1-02', 'ch1-05'])

    // Gomburza (Feb 17, 1872) goes after Cavite Mutiny (Jan 20, 1872)
    expect(isPlacementCorrect(withSuez, gomburza, 2)).toBe(true)
    expect(isPlacementCorrect(withSuez, gomburza, 1)).toBe(false)

    const withGomburza = insertEventChronologically(withSuez, {
      event: gomburza,
      isAnchor: false,
      wasCorrect: true,
      placedOrder: 2,
    }).nextTimeline

    // Retaking Fort San Felipe (Jan 22, 1872) must go strictly between Jan 20 and Feb 17 (index 2)
    expect(isPlacementCorrect(withGomburza, retake, 2)).toBe(true)
    expect(isPlacementCorrect(withGomburza, retake, 1)).toBe(false)
    expect(isPlacementCorrect(withGomburza, retake, 3)).toBe(false)

    // Wrong placement still inserts into its canonical position
    const corrected = insertEventChronologically(withGomburza, {
      event: retake,
      isAnchor: false,
      wasCorrect: false,
      placedOrder: 3,
    })
    expect(corrected.insertedIndex).toBe(2)
    expect(corrected.nextTimeline.map((c) => c.event.id)).toEqual([
      'ch1-02',
      'ch1-05',
      'ch1-06',
      'ch1-10',
    ])
  })
})

describe('Daily stats, sharing, and research telemetry', () => {
  it('computes local date keys, yesterday keys, and streak progression', () => {
    expect(getLocalDateKey(new Date(2026, 10, 28, 23, 59))).toBe('2026-11-28')
    expect(getYesterdayDateKey('2026-03-01')).toBe('2026-02-28')

    let stats = recordDailyOutcome(DEFAULT_DAILY_STATS, '2026-11-27', true)
    expect(stats.currentStreak).toBe(1)
    expect(stats.gamesWon).toBe(1)

    stats = recordDailyOutcome(stats, '2026-11-28', true)
    expect(stats.currentStreak).toBe(2)
    expect(stats.maxStreak).toBe(2)
    expect(getWinRate(stats)).toBe(100)

    // Re-recording same date is a no-op
    const sameDay = recordDailyOutcome(stats, '2026-11-28', false)
    expect(sameDay.gamesPlayed).toBe(2)
    expect(sameDay.currentStreak).toBe(2)

    // Losing next day resets currentStreak while keeping maxStreak
    const lost = recordDailyOutcome(stats, '2026-11-29', false)
    expect(lost.currentStreak).toBe(0)
    expect(lost.maxStreak).toBe(2)
    expect(getWinRate(lost)).toBe(67)
  })

  it('formats short dates, emoji grid, share text, and research code', () => {
    expect(formatShortDate('January 20, 1872')).toBe('Jan 20, 1872')
    expect(formatShortDate('September 18, 1891')).toBe('Sep 18, 1891')
    expect(buildEmojiGrid([true, true, false, true])).toBe('🟩🟩🟥🟩')

    const code = buildResearchCode({
      mode: 'chapter',
      chapter: 1,
      dateKey: '2026-11-28',
      score: 10,
      totalCards: 11,
      livesRemaining: 2,
      elapsedSeconds: 108,
    })
    expect(code).toBe(
      'SQ-RESULT | Mode:CH1 | Score:10/11 | Accuracy:91% | Lives:2/3 | Time:01:48'
    )

    const share = buildShareText({
      mode: 'daily',
      chapter: 1,
      dateKey: '2026-11-28',
      score: 7,
      totalCards: 8,
      livesRemaining: 2,
      elapsedSeconds: 84,
      guessHistory: [true, true, false, true, true, true, true, true],
    })
    expect(share).toContain('SocioQuest Daily (2026-11-28)')
    expect(share).toContain('🟩🟩🟥🟩🟩🟩🟩🟩')
  })
})
