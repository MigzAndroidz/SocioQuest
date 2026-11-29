import { sortLeaderboardEntries } from '../engine'
import type { LeaderboardEntry, LeaderboardMode } from '../state/leaderboardStore'

export const DEFAULT_GRADEBOOK_PASSCODE = 'URDO-RF-2026-001'

export function getGradebookPasscode(): string {
  return (
    process.env.NEXT_PUBLIC_RESEARCHER_PASSCODE?.trim() ||
    DEFAULT_GRADEBOOK_PASSCODE
  )
}

export function verifyGradebookPasscode(candidate: string): boolean {
  return candidate.trim() === getGradebookPasscode()
}

/**
 * Escapes a single cell according to RFC 4180 CSV rules.
 */
export function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) return ''
  const str = String(value)
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

export function serializeCsv(
  headers: readonly string[],
  rows: ReadonlyArray<ReadonlyArray<string | number | boolean | null | undefined>>
): string {
  const headerLine = headers.map((h) => escapeCsvCell(h)).join(',')
  const bodyLines = rows.map((row) => row.map((cell) => escapeCsvCell(cell)).join(','))
  return [headerLine, ...bodyLines].join('\n')
}

export interface GradebookRow {
  studentIdentifier: string
  userEmail: string
  verifiedAccount: boolean
  sectionCode: string
  chapter: string
  mode: LeaderboardMode
  score: number
  maxScore: number
  accuracyPct: number
  completionTimeSec: number
  leaderboardRank: number
  computedPercentageGrade: number
}

/**
 * Transparent class percentage grade formula (0–100):
 * 70% completion score ratio (score / maxScore) + 30% placement accuracyPct.
 */
export function computePercentageGrade(params: {
  score: number
  maxScore: number
  accuracyPct: number
}): number {
  const completionPct =
    params.maxScore > 0
      ? Math.min(100, Math.max(0, (params.score / params.maxScore) * 100))
      : Math.min(100, Math.max(0, params.accuracyPct))
  const clampedAccuracy = Math.min(100, Math.max(0, params.accuracyPct))
  const weighted = completionPct * 0.7 + clampedAccuracy * 0.3
  return Number(weighted.toFixed(2))
}

/**
 * Derives cohort-ranked Gradebook rows from recorded leaderboard runs.
 */
export function buildGradebookRows(
  entries: readonly LeaderboardEntry[],
  options: { includeAll?: boolean } = {}
): GradebookRow[] {
  const includeAll = options.includeAll ?? true

  const eligible = entries.filter((e) => {
    if (includeAll) return true
    return Boolean(e.participantCode || e.sectionCode)
  })

  // Group eligible entries by (mode, chapter) cohort to assign contiguous rank (1..N)
  const cohorts = new Map<string, LeaderboardEntry[]>()
  for (const entry of eligible) {
    const key = `${entry.mode}|${entry.chapter ?? 'ALL'}`
    const bucket = cohorts.get(key)
    if (bucket) bucket.push(entry)
    else cohorts.set(key, [entry])
  }

  const rankByEntryId = new Map<string, number>()
  for (const cohortEntries of cohorts.values()) {
    const sorted = sortLeaderboardEntries(cohortEntries)
    sorted.forEach((entry, idx) => {
      rankByEntryId.set(entry.id, idx + 1)
    })
  }

  const rows: GradebookRow[] = eligible.map((entry) => {
    const chapterLabel =
      entry.chapter !== null && entry.chapter !== undefined
        ? `Ch.${entry.chapter}`
        : 'ALL'

    return {
      studentIdentifier:
        entry.participantCode?.trim() || entry.nickname.trim() || 'Student',
      userEmail: entry.userEmail?.trim() || '',
      verifiedAccount: Boolean(entry.isVerified),
      sectionCode: entry.sectionCode?.trim() || '',
      chapter: chapterLabel,
      mode: entry.mode,
      score: entry.score,
      maxScore: entry.maxScore,
      accuracyPct: entry.accuracyPct,
      completionTimeSec: Number((entry.totalTimeMs / 1000).toFixed(1)),
      leaderboardRank: rankByEntryId.get(entry.id) ?? 1,
      computedPercentageGrade: computePercentageGrade({
        score: entry.score,
        maxScore: entry.maxScore,
        accuracyPct: entry.accuracyPct,
      }),
    }
  })

  return rows.sort((a, b) => {
    if (a.mode !== b.mode) return a.mode.localeCompare(b.mode)
    if (a.chapter !== b.chapter) return a.chapter.localeCompare(b.chapter)
    if (a.leaderboardRank !== b.leaderboardRank) {
      return a.leaderboardRank - b.leaderboardRank
    }
    return a.studentIdentifier.localeCompare(b.studentIdentifier)
  })
}

/**
 * Generates gradebook.csv.
 */
export function generateGradebookCsv(
  entries: readonly LeaderboardEntry[],
  options: { includeAll?: boolean } = {}
): string {
  const headers = [
    'studentIdentifier',
    'userEmail',
    'verifiedAccount',
    'sectionCode',
    'chapter',
    'mode',
    'score',
    'maxScore',
    'accuracyPct',
    'completionTimeSec',
    'leaderboardRank',
    'computedPercentageGrade',
  ] as const

  const rows = buildGradebookRows(entries, options).map((r) => [
    r.studentIdentifier,
    r.userEmail,
    r.verifiedAccount ? 'Yes' : 'No',
    r.sectionCode,
    r.chapter,
    r.mode,
    r.score,
    r.maxScore,
    r.accuracyPct,
    r.completionTimeSec,
    r.leaderboardRank,
    r.computedPercentageGrade,
  ])

  return serializeCsv(headers, rows)
}

/**
 * Triggers browser CSV download with UTF-8 BOM so accented names render cleanly in Excel.
 */
export function downloadCsvFile(filename: string, csvContent: string): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return
  const blob = new Blob([`\uFEFF${csvContent}`], {
    type: 'text/csv;charset=utf-8;',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.style.display = 'none'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
