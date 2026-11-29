import { sortLeaderboardEntries, type ChapterId } from '../engine'
import type { LeaderboardEntry, LeaderboardMode } from '../state/leaderboardStore'
import { CUI_INSTRUMENT, SUS_INSTRUMENT, type SurveyItem } from './instruments'
import type {
  ResearchMoveRecord,
  ResearchParticipantRecord,
  ResearchSurveyRecord,
  ResearchTestRecord,
} from './logger'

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

function serializeCsv(
  headers: readonly string[],
  rows: ReadonlyArray<ReadonlyArray<string | number | boolean | null | undefined>>
): string {
  const headerLine = headers.map((h) => escapeCsvCell(h)).join(',')
  const bodyLines = rows.map((row) => row.map((cell) => escapeCsvCell(cell)).join(','))
  return [headerLine, ...bodyLines].join('\n')
}

/**
 * Generates moves.csv for granular per-move telemetry across all game modes.
 */
export function generateMovesCsv(moves: readonly ResearchMoveRecord[]): string {
  const headers = [
    'participantCode',
    'sectionCode',
    'sessionId',
    'mode',
    'chapter',
    'cardId',
    'chosenSlot',
    'trueSlot',
    'isCorrect',
    'responseTimeMs',
    'timestamp',
  ] as const

  const sorted = [...moves].sort((a, b) => a.timestamp.localeCompare(b.timestamp))
  const rows = sorted.map((m) => [
    m.participantCode,
    m.sectionCode ?? '',
    m.sessionId,
    m.mode,
    m.chapter ?? 'ALL',
    m.cardId,
    m.chosenSlot,
    m.trueSlot,
    m.isCorrect,
    m.responseTimeMs,
    m.timestamp,
  ])

  return serializeCsv(headers, rows)
}

/**
 * Generates tests.csv with paired Pre-Test, Post-Test, and learning gain metrics per participant.
 */
export function generateTestsCsv(tests: readonly ResearchTestRecord[]): string {
  const headers = [
    'participantCode',
    'sectionCode',
    'preScore',
    'preTotal',
    'prePct',
    'preDurationSec',
    'preTimestamp',
    'postScore',
    'postTotal',
    'postPct',
    'postDurationSec',
    'postTimestamp',
    'scoreGain',
    'pctGain',
  ] as const

  const byParticipant = new Map<
    string,
    {
      participantCode: string
      sectionCode: string | null
      pre?: ResearchTestRecord
      post?: ResearchTestRecord
    }
  >()

  for (const test of tests) {
    const existing = byParticipant.get(test.participantCode) ?? {
      participantCode: test.participantCode,
      sectionCode: test.sectionCode,
    }
    if (!existing.sectionCode && test.sectionCode) {
      existing.sectionCode = test.sectionCode
    }
    if (test.testType === 'pre') existing.pre = test
    else existing.post = test
    byParticipant.set(test.participantCode, existing)
  }

  const ordered = Array.from(byParticipant.values()).sort((a, b) =>
    a.participantCode.localeCompare(b.participantCode)
  )

  const rows = ordered.map((entry) => {
    const pre = entry.pre
    const post = entry.post
    const scoreGain =
      pre !== undefined && post !== undefined ? post.score - pre.score : ''
    const pctGain =
      pre !== undefined && post !== undefined
        ? post.percentagePct - pre.percentagePct
        : ''

    return [
      entry.participantCode,
      entry.sectionCode ?? '',
      pre ? pre.score : '',
      pre ? pre.totalItems : '',
      pre ? pre.percentagePct : '',
      pre ? pre.durationSec : '',
      pre ? pre.timestamp : '',
      post ? post.score : '',
      post ? post.totalItems : '',
      post ? post.percentagePct : '',
      post ? post.durationSec : '',
      post ? post.timestamp : '',
      scoreGain,
      pctGain,
    ]
  })

  return serializeCsv(headers, rows)
}

/**
 * Generates surveys.csv with itemized Likert responses + computed SUS and CUI scores.
 */
export function generateSurveysCsv(
  surveys: readonly ResearchSurveyRecord[],
  items: readonly SurveyItem[] = [...SUS_INSTRUMENT.items, ...CUI_INSTRUMENT.items]
): string {
  const itemIds = items.map((i) => i.id)
  const headers = [
    'participantCode',
    'sectionCode',
    ...itemIds,
    'susScore',
    'cuiMean',
    'timestamp',
  ]

  const sorted = [...surveys].sort((a, b) =>
    a.participantCode.localeCompare(b.participantCode)
  )

  const rows = sorted.map((s) => [
    s.participantCode,
    s.sectionCode ?? '',
    ...itemIds.map((id) => s.responses[id] ?? ''),
    s.susScore.toFixed(2),
    s.cuiMean.toFixed(2),
    s.timestamp,
  ])

  return serializeCsv(headers, rows)
}

export interface GradebookRow {
  participantCode: string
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
 * By default exports strictly anonymous participant-coded entries (RA 10173 compliant);
 * set `includeDemo: true` to include uncoded Practice/Demo runs labeled as DEMO.
 */
export function buildGradebookRows(
  entries: readonly LeaderboardEntry[],
  options: { includeDemo?: boolean } = {}
): GradebookRow[] {
  const includeDemo = options.includeDemo ?? false

  const eligible = entries.filter(
    (e) => includeDemo || Boolean(e.participantCode && e.participantCode.trim().length > 0)
  )

  // Group eligible entries by (mode, chapter) cohort to assign contiguous leaderboardRank (1..N)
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
      participantCode: entry.participantCode?.trim() || `DEMO-${entry.nickname}`,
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
    return a.participantCode.localeCompare(b.participantCode)
  })
}

/**
 * Generates gradebook.csv per faculty & RA 10173 specifications.
 */
export function generateGradebookCsv(
  entries: readonly LeaderboardEntry[],
  options: { includeDemo?: boolean } = {}
): string {
  const headers = [
    'participantCode',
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
    r.participantCode,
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

export interface AggregateResearchMetrics {
  totalParticipants: number
  preTestCount: number
  postTestCount: number
  pairedTestCount: number
  preMeanScore: number | null
  postMeanScore: number | null
  meanScoreGain: number | null
  surveyCount: number
  meanSusScore: number | null
  meanCuiScore: number | null
  totalMoves: number
  overallMoveAccuracyPct: number | null
  codedSessionsCount: number
}

/**
 * Computes live aggregate statistics for the /researcher capstone dashboard.
 */
export function computeAggregateMetrics(params: {
  participants: readonly ResearchParticipantRecord[]
  moves: readonly ResearchMoveRecord[]
  tests: readonly ResearchTestRecord[]
  surveys: readonly ResearchSurveyRecord[]
  leaderboard: readonly LeaderboardEntry[]
}): AggregateResearchMetrics {
  const participantSet = new Set<string>(
    params.participants.map((p) => p.participantCode)
  )
  params.tests.forEach((t) => participantSet.add(t.participantCode))
  params.surveys.forEach((s) => participantSet.add(s.participantCode))
  params.moves.forEach((m) => participantSet.add(m.participantCode))

  const preTests = params.tests.filter((t) => t.testType === 'pre')
  const postTests = params.tests.filter((t) => t.testType === 'post')

  const preMeanScore =
    preTests.length > 0
      ? Number(
          (
            preTests.reduce((acc, t) => acc + t.score, 0) / preTests.length
          ).toFixed(2)
        )
      : null

  const postMeanScore =
    postTests.length > 0
      ? Number(
          (
            postTests.reduce((acc, t) => acc + t.score, 0) / postTests.length
          ).toFixed(2)
        )
      : null

  const preByCode = new Map(preTests.map((t) => [t.participantCode, t.score]))
  const pairedGains: number[] = []
  for (const post of postTests) {
    const preScore = preByCode.get(post.participantCode)
    if (preScore !== undefined) {
      pairedGains.push(post.score - preScore)
    }
  }

  const meanScoreGain =
    pairedGains.length > 0
      ? Number(
          (
            pairedGains.reduce((acc, g) => acc + g, 0) / pairedGains.length
          ).toFixed(2)
        )
      : null

  const meanSusScore =
    params.surveys.length > 0
      ? Number(
          (
            params.surveys.reduce((acc, s) => acc + s.susScore, 0) /
            params.surveys.length
          ).toFixed(2)
        )
      : null

  const meanCuiScore =
    params.surveys.length > 0
      ? Number(
          (
            params.surveys.reduce((acc, s) => acc + s.cuiMean, 0) /
            params.surveys.length
          ).toFixed(2)
        )
      : null

  const totalMoves = params.moves.length
  const correctMoves = params.moves.filter((m) => m.isCorrect).length
  const overallMoveAccuracyPct =
    totalMoves > 0 ? Math.round((correctMoves / totalMoves) * 100) : null

  const codedSessionsCount = params.leaderboard.filter(
    (l) => Boolean(l.participantCode)
  ).length

  return {
    totalParticipants: participantSet.size,
    preTestCount: preTests.length,
    postTestCount: postTests.length,
    pairedTestCount: pairedGains.length,
    preMeanScore,
    postMeanScore,
    meanScoreGain,
    surveyCount: params.surveys.length,
    meanSusScore,
    meanCuiScore,
    totalMoves,
    overallMoveAccuracyPct,
    codedSessionsCount,
  }
}

/**
 * Triggers browser CSV download with UTF-8 BOM so accented Filipino names render cleanly in Excel.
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

export type ChapterTag = ChapterId | null
