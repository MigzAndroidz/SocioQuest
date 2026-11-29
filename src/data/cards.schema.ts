export const CARD_CATEGORIES = [
  'Colonial Policy',
  'Uprising & Conflict',
  'Propaganda & Literature',
  'Katipunan & Republic',
] as const

export type CardCategory = (typeof CARD_CATEGORIES)[number]
export type ChapterId = 1 | 2 | 3 | 4
export type CardDifficulty = 1 | 2 | 3

export interface HistoricalCard {
  id: string
  chapter: ChapterId
  title: string
  blurb: string
  category: CardCategory
  isoDate: string
  sortKey: number
  year: number
  displayDate: string
  explanation: string
  verified: boolean
  difficulty?: CardDifficulty
}

export interface ChapterInfo {
  chapter: ChapterId
  code: string
  title: string
  subtitle: string
  eraSpan: string
  defaultSeedId: string
}

export const CHAPTERS: readonly ChapterInfo[] = [
  {
    chapter: 1,
    code: 'CH1',
    title: 'The Cavite Mutiny & Gomburza',
    subtitle: 'Liberal Reforms, Arsenal Uprising, and Bagumbayan Martyrdom',
    eraSpan: '1869–1891',
    defaultSeedId: 'ch1-05',
  },
  {
    chapter: 2,
    code: 'CH2',
    title: 'The Propaganda Movement & La Liga Filipina',
    subtitle: 'Expatriate Reform, Noli & Fili, and Rizal’s Deportation',
    eraSpan: '1882–1892',
    defaultSeedId: 'ch2-06',
  },
  {
    chapter: 3,
    code: 'CH3',
    title: 'The Katipunan & Cry of Pugad Lawin',
    subtitle: 'Secret Brotherhood, Kalayaan Press, and Armed Revolt',
    eraSpan: '1892–1896',
    defaultSeedId: 'ch3-06',
  },
  {
    chapter: 4,
    code: 'CH4',
    title: 'Biak-na-Bato, Malolos & Philippine-American War',
    subtitle: 'Tejeros, Kawit Independence, First Republic & Aftermath',
    eraSpan: '1897–1901',
    defaultSeedId: 'ch4-08',
  },
]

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
] as const

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/

export interface DatasetValidationResult {
  valid: boolean
  errors: string[]
  warnings: string[]
  stats: {
    total: number
    verifiedCount: number
    unverifiedCount: number
    perChapter: Record<ChapterId, number>
  }
}

function isValidIsoCalendarDate(isoDate: string): boolean {
  if (!ISO_DATE_RE.test(isoDate)) return false
  const [y, m, d] = isoDate.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d))
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  )
}

export function validateCardsDataset(raw: unknown): DatasetValidationResult {
  const errors: string[] = []
  const warnings: string[] = []
  const perChapter: Record<ChapterId, number> = { 1: 0, 2: 0, 3: 0, 4: 0 }

  if (!Array.isArray(raw)) {
    return {
      valid: false,
      errors: ['Dataset root must be a JSON array of cards.'],
      warnings,
      stats: { total: 0, verifiedCount: 0, unverifiedCount: 0, perChapter },
    }
  }

  const seenIds = new Set<string>()
  const seenIsoDates = new Set<string>()
  const seenSortKeys = new Set<number>()
  const seenTitles = new Set<string>()

  let verifiedCount = 0
  let unverifiedCount = 0

  raw.forEach((item, index) => {
    const label = `Card[${index}]`
    if (!item || typeof item !== 'object') {
      errors.push(`${label} must be an object.`)
      return
    }

    const c = item as Record<string, unknown>

    if (typeof c.id !== 'string' || c.id.trim().length === 0) {
      errors.push(`${label}: invalid id.`)
    } else if (seenIds.has(c.id)) {
      errors.push(`${label}: duplicate id "${c.id}".`)
    } else {
      seenIds.add(c.id)
    }

    const idTag = typeof c.id === 'string' ? c.id : label

    if (c.chapter !== 1 && c.chapter !== 2 && c.chapter !== 3 && c.chapter !== 4) {
      errors.push(`${idTag}: chapter must be 1, 2, 3, or 4.`)
    } else {
      perChapter[c.chapter] += 1
    }

    if (typeof c.title !== 'string' || c.title.trim().length === 0) {
      errors.push(`${idTag}: title must be a non-empty string.`)
    } else {
      if (c.title.length > 55) {
        errors.push(`${idTag}: title exceeds 55 chars (${c.title.length}).`)
      }
      const normTitle = c.title.trim().toLowerCase()
      if (seenTitles.has(normTitle)) {
        errors.push(`${idTag}: duplicate title "${c.title}".`)
      } else {
        seenTitles.add(normTitle)
      }
    }

    if (typeof c.blurb !== 'string' || c.blurb.trim().length < 20) {
      errors.push(`${idTag}: blurb must be at least 20 characters.`)
    } else {
      if (/\d/.test(c.blurb)) {
        errors.push(`${idTag}: blurb must contain zero digits.`)
      }
      for (const month of MONTH_NAMES) {
        if (new RegExp(`\\b${month}\\b`).test(c.blurb)) {
          errors.push(`${idTag}: blurb must not leak month name "${month}".`)
        }
      }
    }

    if (
      typeof c.category !== 'string' ||
      !(CARD_CATEGORIES as readonly string[]).includes(c.category)
    ) {
      errors.push(`${idTag}: invalid category "${String(c.category)}".`)
    }

    if (typeof c.isoDate !== 'string' || !isValidIsoCalendarDate(c.isoDate)) {
      errors.push(`${idTag}: invalid isoDate "${String(c.isoDate)}".`)
    } else {
      if (seenIsoDates.has(c.isoDate)) {
        errors.push(`${idTag}: ambiguous duplicate isoDate "${c.isoDate}".`)
      } else {
        seenIsoDates.add(c.isoDate)
      }

      const expectedSortKey = Number(c.isoDate.replace(/-/g, ''))
      const expectedYear = Number(c.isoDate.slice(0, 4))

      if (c.sortKey !== expectedSortKey) {
        errors.push(
          `${idTag}: sortKey (${String(c.sortKey)}) must match isoDate (${expectedSortKey}).`
        )
      }
      if (c.year !== expectedYear) {
        errors.push(
          `${idTag}: year (${String(c.year)}) must match isoDate year (${expectedYear}).`
        )
      }
    }

    if (typeof c.sortKey !== 'number' || !Number.isInteger(c.sortKey)) {
      errors.push(`${idTag}: sortKey must be an integer.`)
    } else if (seenSortKeys.has(c.sortKey)) {
      errors.push(`${idTag}: duplicate sortKey ${c.sortKey}.`)
    } else {
      seenSortKeys.add(c.sortKey)
    }

    if (typeof c.displayDate !== 'string' || c.displayDate.trim().length < 4) {
      errors.push(`${idTag}: displayDate must be a non-empty string.`)
    }

    if (typeof c.explanation !== 'string' || c.explanation.trim().length < 30) {
      errors.push(`${idTag}: explanation must be at least 30 characters.`)
    }

    if (typeof c.verified !== 'boolean') {
      errors.push(`${idTag}: verified must be a boolean.`)
    } else if (c.verified) {
      verifiedCount += 1
    } else {
      unverifiedCount += 1
      warnings.push(`${idTag}: marked verified: false (pending team review).`)
    }

    if (
      c.difficulty !== undefined &&
      c.difficulty !== 1 &&
      c.difficulty !== 2 &&
      c.difficulty !== 3
    ) {
      errors.push(`${idTag}: difficulty must be 1, 2, or 3 when provided.`)
    }
  })

  if (raw.length < 52) {
    errors.push(`Dataset must contain at least 52 cards (found ${raw.length}).`)
  }

  for (const ch of [1, 2, 3, 4] as const) {
    if (perChapter[ch] < 12) {
      errors.push(`Chapter ${ch} must have at least 12 cards (found ${perChapter[ch]}).`)
    }
  }

  for (const meta of CHAPTERS) {
    if (!seenIds.has(meta.defaultSeedId)) {
      errors.push(
        `Chapter ${meta.chapter} defaultSeedId "${meta.defaultSeedId}" does not exist in cards.`
      )
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    stats: {
      total: raw.length,
      verifiedCount,
      unverifiedCount,
      perChapter,
    },
  }
}

export function assertValidCardsDataset(raw: unknown): HistoricalCard[] {
  const result = validateCardsDataset(raw)
  if (!result.valid) {
    throw new Error(`Invalid cards dataset:\n- ${result.errors.join('\n- ')}`)
  }
  return raw as HistoricalCard[]
}
