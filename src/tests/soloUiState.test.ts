import { beforeEach, describe, expect, it } from 'vitest'
import { createGame } from '../engine'
import { useGameStore } from '../state/gameStore'
import {
  buildResearchCode,
  buildShareText,
  DEFAULT_DAILY_STATS,
  formatDuration,
  formatShortDate,
  getLocalDateKey,
  getWinRate,
  getYesterdayDateKey,
  recordDailyOutcome,
} from '../state/soloPersistence'

describe('Phase 2 — Chapter difficulty filter & gameStore integration', () => {
  beforeEach(() => {
    useGameStore.setState({
      initialized: true,
      uiMode: 'daily',
      chapter: 1,
      difficultyFilter: null,
      roundFinished: false,
      pendingNote: null,
      correctToastCard: null,
      inspectedCard: null,
      showHowToPlay: false,
      showResults: false,
      elapsedSeconds: 0,
    })
  })

  it('filters Chapter Study decks cleanly across difficulty tiers 1–3', () => {
    const core = createGame({
      mode: 'solo-chapter',
      chapter: 1,
      difficultyFilter: 1,
      seed: 'tier1',
    })
    const std = createGame({
      mode: 'solo-chapter',
      chapter: 1,
      difficultyFilter: 2,
      seed: 'tier2',
    })
    const all = createGame({
      mode: 'solo-chapter',
      chapter: 1,
      difficultyFilter: null,
      seed: 'all',
    })

    expect(core.totalMysteryCards).toBe(3) // 4 tier-1 cards (1 seed + 3 mystery)
    expect(std.totalMysteryCards).toBe(7) // 8 tier<=2 cards (1 seed + 7 mystery)
    expect(all.totalMysteryCards).toBe(11) // 12 total cards in Ch1
  })

  it('plays through Zustand store actions using pure engine rules', () => {
    const store = useGameStore.getState()
    store.selectChapterMode(1, 1)

    const started = useGameStore.getState()
    expect(started.uiMode).toBe('chapter')
    expect(started.game.totalMysteryCards).toBe(3)
    expect(started.game.lives).toBe(3)
    expect(started.game.activeCard).not.toBeNull()

    // Deliberately make a wrong placement
    const currentCard = started.game.activeCard!
    const seedCard = started.game.timeline[0].card
    const wrongSlot = currentCard.sortKey < seedCard.sortKey ? 1 : 0
    store.placeCardAtSlot(wrongSlot)

    const afterWrong = useGameStore.getState()
    expect(afterWrong.game.lives).toBe(2)
    expect(afterWrong.pendingNote?.card.id).toBe(currentCard.id)
    expect(afterWrong.announcement).toContain('Incorrect placement')

    store.dismissPendingNote()
    expect(useGameStore.getState().pendingNote).toBeNull()
  })
})

describe('Phase 2 — Persistence, daily streaks, and telemetry formatting', () => {
  it('computes local date keys, yesterday keys, and streak stats', () => {
    expect(getLocalDateKey(new Date(2026, 10, 29, 8, 15))).toBe('2026-11-29')
    expect(getYesterdayDateKey('2026-03-01')).toBe('2026-02-28')

    let stats = recordDailyOutcome(DEFAULT_DAILY_STATS, '2026-11-28', true)
    expect(stats.currentStreak).toBe(1)

    stats = recordDailyOutcome(stats, '2026-11-29', true)
    expect(stats.currentStreak).toBe(2)
    expect(stats.maxStreak).toBe(2)
    expect(getWinRate(stats)).toBe(100)

    const lost = recordDailyOutcome(stats, '2026-11-30', false)
    expect(lost.currentStreak).toBe(0)
    expect(lost.maxStreak).toBe(2)
  })

  it('formats short dates, duration, share summary, and research code', () => {
    expect(formatShortDate('January 20, 1872')).toBe('Jan 20, 1872')
    expect(formatDuration(108)).toBe('01:48')

    const code = buildResearchCode({
      uiMode: 'chapter',
      chapter: 1,
      dateKey: '2026-11-29',
      score: 10,
      totalCards: 11,
      livesRemaining: 2,
      elapsedSeconds: 108,
    })
    expect(code).toBe(
      'SQ-RESULT | Mode:CH1 | Score:10/11 | Accuracy:91% | Lives:2/3 | Time:01:48'
    )

    const share = buildShareText({
      uiMode: 'daily',
      chapter: 1,
      dateKey: '2026-11-29',
      score: 7,
      totalCards: 8,
      livesRemaining: 2,
      elapsedSeconds: 84,
      guessHistory: [true, true, false, true, true, true, true, true],
    })
    expect(share).toContain('SocioQuest Daily (2026-11-29)')
    expect(share).toContain('🟩🟩🟥🟩🟩🟩🟩🟩')
  })
})
