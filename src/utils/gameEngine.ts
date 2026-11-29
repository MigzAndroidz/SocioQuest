import {
  CHAPTER_METADATA,
  HISTORICAL_EVENTS,
  type TimelineEvent,
} from '../data/events'

export type GameMode = 'daily' | 'chapter'
export type ChapterNumber = 1 | 2 | 3 | 4

export const MAX_LIVES = 3

export interface PlacedCard {
  event: TimelineEvent
  isAnchor: boolean
  wasCorrect: boolean
  placedOrder: number
}

export interface DailyStats {
  gamesPlayed: number
  gamesWon: number
  currentStreak: number
  maxStreak: number
  lastCompletedDate: string | null
  lastWonDate: string | null
}

export interface SavedTimelineItem {
  id: string
  isAnchor: boolean
  wasCorrect: boolean
  placedOrder: number
}

export interface SavedDailyProgress {
  dateKey: string
  timeline: SavedTimelineItem[]
  guessHistory: boolean[]
  deckIds: string[]
  activeId: string | null
  lives: number
  elapsedSeconds: number
  status: 'playing' | 'won' | 'lost'
}

export interface PreparedPuzzle {
  anchor: TimelineEvent
  deck: TimelineEvent[]
}

const DAILY_STATS_KEY = 'socioquest_daily_stats_v1'
const DAILY_PROGRESS_KEY = 'socioquest_daily_progress_v1'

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
  const year = prev.getUTCFullYear()
  const month = String(prev.getUTCMonth() + 1).padStart(2, '0')
  const day = String(prev.getUTCDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function hashString(input: string): number {
  let hash = 2166136261
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

export function createSeededRng(seedString: string): () => number {
  let state = hashString(seedString) || 1
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function shuffleDeterministic<T>(
  items: readonly T[],
  rng: () => number = Math.random
): T[] {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

/**
 * Deals a deterministic 9-card Daily Quest (1 pinned Anchor + 8 mystery cards)
 * seeded by the local YYYY-MM-DD date string. Draws 2 cards from each of the
 * 4 chapters plus 1 bonus card so every daily puzzle spans the full Revolution.
 */
export function dealDailyPuzzle(
  dateKey: string,
  events: readonly TimelineEvent[] = HISTORICAL_EVENTS
): PreparedPuzzle {
  const chosen: TimelineEvent[] = []
  const chosenIds = new Set<string>()

  for (const ch of [1, 2, 3, 4] as const) {
    const pool = events.filter((e) => e.chapter === ch)
    const picked = shuffleDeterministic(
      pool,
      createSeededRng(`socioquest-daily-${dateKey}-ch${ch}`)
    ).slice(0, 2)
    for (const ev of picked) {
      chosen.push(ev)
      chosenIds.add(ev.id)
    }
  }

  const remaining = events.filter((e) => !chosenIds.has(e.id))
  const bonus = shuffleDeterministic(
    remaining,
    createSeededRng(`socioquest-daily-${dateKey}-bonus`)
  )[0]
  if (bonus) {
    chosen.push(bonus)
  }

  const sortedNine = [...chosen].sort((a, b) => a.sortKey - b.sortKey)
  const medianIndex = Math.floor(sortedNine.length / 2)
  const anchor = sortedNine[medianIndex]
  const mystery = sortedNine.filter((e) => e.id !== anchor.id)

  const deck = shuffleDeterministic(
    mystery,
    createSeededRng(`socioquest-daily-${dateKey}-order`)
  )

  return { anchor, deck }
}

/**
 * Deals a 12-card Chapter Study round (1 Anchor + 11 mystery cards).
 */
export function dealChapterPuzzle(
  chapter: ChapterNumber,
  events: readonly TimelineEvent[] = HISTORICAL_EVENTS,
  rng: () => number = Math.random
): PreparedPuzzle {
  const chapterEvents = events.filter((e) => e.chapter === chapter)
  const meta = CHAPTER_METADATA.find((m) => m.chapter === chapter)
  const sorted = [...chapterEvents].sort((a, b) => a.sortKey - b.sortKey)
  const anchor =
    chapterEvents.find((e) => e.id === meta?.anchorId) ??
    sorted[Math.floor(sorted.length / 2)]

  if (!anchor) {
    throw new Error(`Chapter ${chapter} has no events available.`)
  }

  const mystery = chapterEvents.filter((e) => e.id !== anchor.id)
  return {
    anchor,
    deck: shuffleDeterministic(mystery, rng),
  }
}

export function getCanonicalInsertIndex(
  timeline: readonly PlacedCard[],
  candidate: TimelineEvent
): number {
  const idx = timeline.findIndex((entry) => entry.event.sortKey > candidate.sortKey)
  return idx === -1 ? timeline.length : idx
}

export function isPlacementCorrect(
  timeline: readonly PlacedCard[],
  candidate: TimelineEvent,
  chosenIndex: number
): boolean {
  if (chosenIndex < 0 || chosenIndex > timeline.length) {
    return false
  }
  const left = chosenIndex > 0 ? timeline[chosenIndex - 1].event : null
  const right = chosenIndex < timeline.length ? timeline[chosenIndex].event : null

  if (left && left.sortKey > candidate.sortKey) {
    return false
  }
  if (right && right.sortKey < candidate.sortKey) {
    return false
  }
  return true
}

export function insertEventChronologically(
  timeline: readonly PlacedCard[],
  entry: PlacedCard
): { nextTimeline: PlacedCard[]; insertedIndex: number } {
  const insertedIndex = getCanonicalInsertIndex(timeline, entry.event)
  const nextTimeline = [
    ...timeline.slice(0, insertedIndex),
    entry,
    ...timeline.slice(insertedIndex),
  ]
  return { nextTimeline, insertedIndex }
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

export function formatDuration(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds))
  const mins = String(Math.floor(clamped / 60)).padStart(2, '0')
  const secs = String(clamped % 60).padStart(2, '0')
  return `${mins}:${secs}`
}

export function buildEmojiGrid(guessHistory: readonly boolean[]): string {
  return guessHistory.map((ok) => (ok ? '🟩' : '🟥')).join('')
}

export function buildShareText(params: {
  mode: GameMode
  chapter: ChapterNumber
  dateKey: string
  score: number
  totalCards: number
  livesRemaining: number
  elapsedSeconds: number
  guessHistory: readonly boolean[]
}): string {
  const {
    mode,
    chapter,
    dateKey,
    score,
    totalCards,
    livesRemaining,
    elapsedSeconds,
    guessHistory,
  } = params

  const chapterMeta = CHAPTER_METADATA.find((c) => c.chapter === chapter)
  const header =
    mode === 'daily'
      ? `SocioQuest Daily (${dateKey})`
      : `SocioQuest Ch.${chapter}: ${chapterMeta?.title ?? ''}`

  const hearts = `${'♥'.repeat(Math.max(0, livesRemaining))}${'♡'.repeat(
    Math.max(0, MAX_LIVES - livesRemaining)
  )}`

  return [
    header,
    `Score: ${score}/${totalCards} | ${hearts} | ${formatDuration(elapsedSeconds)}`,
    buildEmojiGrid(guessHistory),
    'Philippine Revolution Timeline (1869–1899)',
  ].join('\n')
}

export function buildResearchCode(params: {
  mode: GameMode
  chapter: ChapterNumber
  dateKey: string
  score: number
  totalCards: number
  livesRemaining: number
  elapsedSeconds: number
}): string {
  const {
    mode,
    chapter,
    dateKey,
    score,
    totalCards,
    livesRemaining,
    elapsedSeconds,
  } = params

  const modeTag = mode === 'daily' ? `DAILY-${dateKey}` : `CH${chapter}`
  const accuracy =
    totalCards > 0 ? Math.round((score / totalCards) * 100) : 0

  return `SQ-RESULT | Mode:${modeTag} | Score:${score}/${totalCards} | Accuracy:${accuracy}% | Lives:${livesRemaining}/${MAX_LIVES} | Time:${formatDuration(elapsedSeconds)}`
}

export function getWinRate(stats: DailyStats): number {
  if (stats.gamesPlayed <= 0) return 0
  return Math.round((stats.gamesWon / stats.gamesPlayed) * 100)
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
      currentStreak: typeof parsed.currentStreak === 'number' ? parsed.currentStreak : 0,
      maxStreak: typeof parsed.maxStreak === 'number' ? parsed.maxStreak : 0,
      lastCompletedDate:
        typeof parsed.lastCompletedDate === 'string' ? parsed.lastCompletedDate : null,
      lastWonDate: typeof parsed.lastWonDate === 'string' ? parsed.lastWonDate : null,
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
      // Ignore quota / storage errors
    }
  }

  return next
}

export function loadDailyProgress(dateKey: string): SavedDailyProgress | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(DAILY_PROGRESS_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as SavedDailyProgress
    if (!parsed || parsed.dateKey !== dateKey) return null
    return parsed
  } catch {
    return null
  }
}

export function saveDailyProgress(progress: SavedDailyProgress): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(DAILY_PROGRESS_KEY, JSON.stringify(progress))
  } catch {
    // Ignore quota / storage errors
  }
}
