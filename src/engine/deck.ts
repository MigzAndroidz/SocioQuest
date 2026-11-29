import rawCards from '../data/cards.json'
import {
  assertValidCardsDataset,
  CHAPTERS,
  type CardDifficulty,
  type ChapterId,
  type HistoricalCard,
} from '../data/cards.schema'
import { createRng, randomInt, shuffle } from './rng'

export const NATIVE_CARDS: readonly HistoricalCard[] =
  assertValidCardsDataset(rawCards)

export interface PreparedDeck {
  seedCard: HistoricalCard
  cards: HistoricalCard[]
}

export function getDateSortKey(
  card: Pick<HistoricalCard, 'isoDate' | 'sortKey'>
): number {
  if (typeof card.isoDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(card.isoDate)) {
    return Number(card.isoDate.replace(/-/g, ''))
  }
  return card.sortKey
}

export function sortCardsChronologically(
  cards: readonly HistoricalCard[]
): HistoricalCard[] {
  return [...cards].sort((a, b) => {
    const diff = getDateSortKey(a) - getDateSortKey(b)
    if (diff !== 0) return diff
    return a.id.localeCompare(b.id)
  })
}

export interface AmbiguityReport {
  duplicateIsoDates: string[]
  digitLeaks: string[]
  hasAmbiguity: boolean
}

export function checkDeckAmbiguity(
  cards: readonly HistoricalCard[]
): AmbiguityReport {
  const seenDates = new Set<string>()
  const duplicateIsoDates: string[] = []
  const digitLeaks: string[] = []

  for (const card of cards) {
    if (seenDates.has(card.isoDate)) {
      duplicateIsoDates.push(card.isoDate)
    } else {
      seenDates.add(card.isoDate)
    }
    if (/\d/.test(card.blurb)) {
      digitLeaks.push(card.id)
    }
  }

  return {
    duplicateIsoDates,
    digitLeaks,
    hasAmbiguity: duplicateIsoDates.length > 0 || digitLeaks.length > 0,
  }
}

/**
 * Deterministic 9-card Daily Quest deck (1 median seed card + 8 mystery cards)
 * balanced across Chapters 1–4 using YYYY-MM-DD as seed.
 */
export function buildDailyDeck(
  dateKey: string,
  cards: readonly HistoricalCard[] = NATIVE_CARDS
): PreparedDeck {
  const chosen: HistoricalCard[] = []
  const chosenIds = new Set<string>()

  for (const ch of [1, 2, 3, 4] as const) {
    const pool = cards.filter((c) => c.chapter === ch)
    if (pool.length === 0) continue
    const picked = shuffle(
      pool,
      createRng(`socioquest-daily-${dateKey}-ch${ch}`)
    ).slice(0, 2)
    for (const card of picked) {
      chosen.push(card)
      chosenIds.add(card.id)
    }
  }

  const remaining = cards.filter((c) => !chosenIds.has(c.id))
  const extraNeeded = Math.max(0, 9 - chosen.length)
  if (extraNeeded > 0 && remaining.length > 0) {
    const extra = shuffle(
      remaining,
      createRng(`socioquest-daily-${dateKey}-bonus`)
    ).slice(0, extraNeeded)
    for (const card of extra) {
      chosen.push(card)
      chosenIds.add(card.id)
    }
  }

  if (chosen.length === 0) {
    throw new Error('Cannot build Daily Quest deck from an empty card pool.')
  }

  const sorted = sortCardsChronologically(chosen)
  const seedIndex = Math.floor(sorted.length / 2)
  const seedCard = sorted[seedIndex]
  const mystery = sorted.filter((c) => c.id !== seedCard.id)

  return {
    seedCard,
    cards: shuffle(mystery, createRng(`socioquest-daily-${dateKey}-order`)),
  }
}

/**
 * Chapter Study deck: all cards in a chapter (12–16), optionally filtered by
 * cumulative difficulty tier (1: Core, 2: Standard, 3: Deep/All), with
 * canonical middle seed card and remaining shuffled mystery cards.
 */
export function buildChapterDeck(
  chapter: ChapterId,
  rng: () => number,
  cards: readonly HistoricalCard[] = NATIVE_CARDS,
  difficultyFilter: CardDifficulty | null = null
): PreparedDeck {
  const chapterCards = cards.filter((c) => c.chapter === chapter)
  const pool =
    difficultyFilter === null
      ? chapterCards
      : chapterCards.filter((c) => (c.difficulty ?? 2) <= difficultyFilter)

  if (pool.length < 2) {
    throw new Error(`Chapter ${chapter} does not have enough cards.`)
  }

  const meta = CHAPTERS.find((c) => c.chapter === chapter)
  const sorted = sortCardsChronologically(pool)
  const seedCard =
    pool.find((c) => c.id === meta?.defaultSeedId) ??
    sorted[Math.floor(sorted.length / 2)]

  const mystery = pool.filter((c) => c.id !== seedCard.id)
  return {
    seedCard,
    cards: shuffle(mystery, rng),
  }
}

export const DEFAULT_MAX_RACE_DRAW_PILE = 5

/**
 * Race deck for Vs AI and Multiplayer modes. Scoped to a specific historical chapter
 * (1–4) or a fast-paced 12-card Quick Blitz mode across eras.
 * Automatically caps the draw pile so matches stay fast-paced ("paunahan" race)
 * and focused instead of piling 30+ cards onto an endless timeline.
 */
export function buildRaceDeck(
  rng: () => number,
  options: {
    chapter?: ChapterId | null
    cards?: readonly HistoricalCard[]
    playerCount?: number
    maxDrawPile?: number
  } = {}
): PreparedDeck {
  const source = options.cards ?? NATIVE_CARDS
  const playerCount = Math.max(2, options.playerCount ?? 2)
  const maxDrawPile = options.maxDrawPile ?? DEFAULT_MAX_RACE_DRAW_PILE
  const cardsNeeded = 1 + playerCount * 4

  let pool: HistoricalCard[] = []

  if (options.chapter) {
    const chCards = source.filter((c) => c.chapter === options.chapter)
    pool = [...chCards]

    // If 3 or 4 players need more cards than exist in a single 12-card chapter,
    // supplement with adjacent chapter events so every player gets a full 4-card hand
    if (pool.length < cardsNeeded + 2) {
      const adjacentChapter =
        options.chapter === 1
          ? 2
          : options.chapter === 4
            ? 3
            : ((options.chapter + 1) as ChapterId)
      const supplement = source.filter((c) => c.chapter === adjacentChapter)
      const shuffledSupplement = shuffle(supplement, rng)
      const needed = cardsNeeded + 2 - pool.length
      pool.push(...shuffledSupplement.slice(0, needed))
    }
  } else {
    // Quick Blitz (12 Cards mode): curated fast-paced 12-card cross-chapter deck
    // 3 cards balanced across each of Chapters 1–4
    const blitzCards: HistoricalCard[] = []
    for (const ch of [1, 2, 3, 4] as const) {
      const chPool = source.filter((c) => c.chapter === ch)
      const picked = shuffle(chPool, rng).slice(0, 3)
      blitzCards.push(...picked)
    }

    // For 3–4 players, sample extra cross-chapter cards to guarantee full hands
    if (blitzCards.length < cardsNeeded + 2) {
      const pickedIds = new Set(blitzCards.map((c) => c.id))
      const remaining = source.filter((c) => !pickedIds.has(c.id))
      const extra = shuffle(remaining, rng).slice(
        0,
        cardsNeeded + 2 - blitzCards.length
      )
      blitzCards.push(...extra)
    }
    pool = blitzCards
  }

  if (pool.length < 10) {
    throw new Error('Race deck requires at least 10 cards.')
  }

  const sorted = sortCardsChronologically(pool)
  const minIdx = Math.floor(sorted.length * 0.25)
  const maxIdx = Math.max(minIdx + 1, Math.ceil(sorted.length * 0.75))
  const seedCard = sorted[randomInt(rng, minIdx, maxIdx)]
  const rest = pool.filter((c) => c.id !== seedCard.id)
  const shuffledRest = shuffle(rest, rng)

  // Cap draw pile so matches stay fast-paced and timeline remains compact
  const totalPlayableCards = playerCount * 4 + maxDrawPile
  const cappedCards = shuffledRest.slice(0, totalPlayableCards)

  return {
    seedCard,
    cards: cappedCards,
  }
}
