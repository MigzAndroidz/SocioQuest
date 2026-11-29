import { CHAPTERS } from '../data/cards.schema'
import {
  buildEmojiGrid,
  SOLO_MAX_LIVES,
  type ChapterId,
  type GameState,
  type TimelineEntry,
} from '../engine'

export interface DailyStats {
  gamesPlayed: number
  gamesWon: number
  currentStreak: number
  maxStreak: number
  lastCompletedDate: string | null
  lastWonDate: string | null
}

export interface SavedTimelineSnapshot {
  cardId: string
  isSeed: boolean
  wasCorrect: boolean
  placedOrder: number
}

export interface SavedDailySnapshot {
  dateKey: string
  timeline: SavedTimelineSnapshot[]
  guessHistory: boolean[]
  drawPileIds: string[]
  activeCardId: string | null
  lives: number
  elapsedSeconds: number
  status: 'playing' | 'won' | 'lost'
}

const DAILY_STATS_KEY = 'socioquest_daily_stats_v2'
const DAILY_PROGRESS_KEY = 'socioquest_daily_progress_v2'

export const DEFAULT_DAILY_STATS: DailyStats = {
  gamesPlayed: 0,
  gamesWon: 0,
  currentStreak: 0,
  maxStreak: 0,
  lastCompletedDate: null,
  lastWonDate: null,
}

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function getYesterdayDateKey(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number)
  if (!y || !m || !d) return ''
  const prev = new Date(Date.UTC(y, m - 1, d - 1))
  return `${prev.getUTCFullYear()}-${String(prev.getUTCMonth() + 1).padStart(2, '0')}-${String(prev.getUTCDate()).padStart(2, '0')}`
}

const MONTH_ABBR: Record<string, string> = {
  January: 'Jan',
  February: 'Feb',
  March: 'Mar',
  April: 'Apr',
  May: 'May',
  June: 'Jun',
  July: 'Jul',
  August: 'Aug',
  September: 'Sep',
  October: 'Oct',
  November: 'Nov',
  December: 'Dec',
}

export function formatShortDate(displayDate: string): string {
  return displayDate.replace(
    /\b(January|February|March|April|May|June|July|August|September|October|November|December)\b/g,
    (month) => MONTH_ABBR[month] ?? month
  )
}

export function describeSlotPosition(
  timeline: readonly TimelineEntry[],
  slotIndex: number
): string {
  if (timeline.length === 0) return 'Place on timeline'
  if (slotIndex === 0) {
    return `Before ${formatShortDate(timeline[0].card.displayDate)}`
  }
  if (slotIndex >= timeline.length) {
    return `After ${formatShortDate(timeline[timeline.length - 1].card.displayDate)}`
  }
  return `Between ${formatShortDate(
    timeline[slotIndex - 1].card.displayDate
  )} and ${formatShortDate(timeline[slotIndex].card.displayDate)}`
}

export function formatDuration(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds))
  const mins = String(Math.floor(clamped / 60)).padStart(2, '0')
  const secs = String(clamped % 60).padStart(2, '0')
  return `${mins}:${secs}`
}

export function getWinRate(stats: DailyStats): number {
  if (stats.gamesPlayed <= 0) return 0
  return Math.round((stats.gamesWon / stats.gamesPlayed) * 100)
}

export function buildShareText(params: {
  uiMode: 'daily' | 'chapter'
  chapter: ChapterId
  dateKey: string
  score: number
  totalCards: number
  livesRemaining: number
  elapsedSeconds: number
  guessHistory: readonly boolean[]
}): string {
  const chapterMeta = CHAPTERS.find((c) => c.chapter === params.chapter)
  const header =
    params.uiMode === 'daily'
      ? `SocioQuest Daily (${params.dateKey})`
      : `SocioQuest Ch.${params.chapter}: ${chapterMeta?.title ?? ''}`

  const hearts = `${'♥'.repeat(Math.max(0, params.livesRemaining))}${'♡'.repeat(
    Math.max(0, SOLO_MAX_LIVES - params.livesRemaining)
  )}`

  return [
    header,
    `Score: ${params.score}/${params.totalCards} | ${hearts} | ${formatDuration(params.elapsedSeconds)}`,
    buildEmojiGrid(params.guessHistory),
    'Philippine Revolution Timeline (1869–1901)',
  ].join('\n')
}

export function buildResearchCode(params: {
  uiMode: 'daily' | 'chapter'
  chapter: ChapterId
  dateKey: string
  score: number
  totalCards: number
  livesRemaining: number
  elapsedSeconds: number
}): string {
  const modeTag =
    params.uiMode === 'daily' ? `DAILY-${params.dateKey}` : `CH${params.chapter}`
  const accuracy =
    params.totalCards > 0
      ? Math.round((params.score / params.totalCards) * 100)
      : 0

  return `SQ-RESULT | Mode:${modeTag} | Score:${params.score}/${params.totalCards} | Accuracy:${accuracy}% | Lives:${params.livesRemaining}/${SOLO_MAX_LIVES} | Time:${formatDuration(params.elapsedSeconds)}`
}

export function loadDailyStats(): DailyStats {
  if (typeof window === 'undefined') return DEFAULT_DAILY_STATS
  try {
    const raw = window.localStorage.getItem(DAILY_STATS_KEY)
    if (!raw) return DEFAULT_DAILY_STATS
    const parsed = JSON.parse(raw) as Partial<DailyStats>
    return {
      gamesPlayed: typeof parsed.gamesPlayed === 'number' ? parsed.gamesPlayed : 0,
      gamesWon: typeof parsed.gamesWon === 'number' ? parsed.gamesWon : 0,
      currentStreak:
        typeof parsed.currentStreak === 'number' ? parsed.currentStreak : 0,
      maxStreak: typeof parsed.maxStreak === 'number' ? parsed.maxStreak : 0,
      lastCompletedDate:
        typeof parsed.lastCompletedDate === 'string'
          ? parsed.lastCompletedDate
          : null,
      lastWonDate:
        typeof parsed.lastWonDate === 'string' ? parsed.lastWonDate : null,
    }
  } catch {
    return DEFAULT_DAILY_STATS
  }
}

export function recordDailyOutcome(
  current: DailyStats,
  dateKey: string,
  won: boolean
): DailyStats {
  if (current.lastCompletedDate === dateKey) {
    return current
  }

  const yesterday = getYesterdayDateKey(dateKey)
  const nextStreak = won
    ? current.lastWonDate === yesterday
      ? current.currentStreak + 1
      : 1
    : 0

  const next: DailyStats = {
    gamesPlayed: current.gamesPlayed + 1,
    gamesWon: current.gamesWon + (won ? 1 : 0),
    currentStreak: nextStreak,
    maxStreak: Math.max(current.maxStreak, nextStreak),
    lastCompletedDate: dateKey,
    lastWonDate: won ? dateKey : current.lastWonDate,
  }

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(DAILY_STATS_KEY, JSON.stringify(next))
    } catch {
      // Ignore quota errors
    }
  }

  return next
}

export function loadDailySnapshot(dateKey: string): SavedDailySnapshot | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(DAILY_PROGRESS_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as SavedDailySnapshot
    if (!parsed || parsed.dateKey !== dateKey) return null
    return parsed
  } catch {
    return null
  }
}

export function saveDailySnapshot(
  game: GameState,
  elapsedSeconds: number
): void {
  if (typeof window === 'undefined' || !game.dateKey) return
  const snapshot: SavedDailySnapshot = {
    dateKey: game.dateKey,
    timeline: game.timeline.map((entry) => ({
      cardId: entry.card.id,
      isSeed: entry.isSeed,
      wasCorrect: entry.wasCorrect,
      placedOrder: entry.placedOrder,
    })),
    guessHistory: game.guessHistory,
    drawPileIds: game.drawPile.map((c) => c.id),
    activeCardId: game.activeCard?.id ?? null,
    lives: game.lives ?? SOLO_MAX_LIVES,
    elapsedSeconds,
    status:
      game.status === 'won'
        ? 'won'
        : game.status === 'lost'
          ? 'lost'
          : 'playing',
  }

  try {
    window.localStorage.setItem(DAILY_PROGRESS_KEY, JSON.stringify(snapshot))
  } catch {
    // Ignore quota errors
  }
}
