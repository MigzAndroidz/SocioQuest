import { beforeEach, describe, expect, it } from 'vitest'
import testsPayload from '../data/tests.json'
import {
  computePercentageGrade,
  generateGradebookCsv,
  generateMovesCsv,
  generateSurveysCsv,
  generateTestsCsv,
  computeAggregateMetrics,
} from '../research/export'
import {
  computeCuiMean,
  computeSusScore,
  CUI_INSTRUMENT,
  evaluateTestItems,
  isValidAnonymousParticipantCode,
  SUS_INSTRUMENT,
  type AssessmentItem,
  type LikertScore,
} from '../research/instruments'
import {
  clearResearchQueue,
  flushResearchQueue,
  getQueueStats,
  loadResearchQueue,
  logMoveTelemetry,
  logParticipantConsent,
  logSurveySubmission,
  logTestSubmission,
  type StorageLike,
} from '../research/logger'
import type { LeaderboardEntry } from '../state/leaderboardStore'
import {
  DEFAULT_LOCAL_PASSCODE,
  verifyResearcherPasscode,
} from '../state/researchStore'

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>()
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v)
    },
    removeItem: (k) => {
      map.delete(k)
    },
  }
}

describe('Phase 5 — SUS, CUI, Pre/Post Scoring & RA 10173 Code Validation', () => {
  it('computes Brooke 0–100 SUS score accurately across edge and mixed cases', () => {
    const worstSus = Object.fromEntries(
      SUS_INSTRUMENT.items.map((item) => [item.id, item.reverseScored ? 5 : 1])
    ) as Record<string, LikertScore>
    expect(computeSusScore(worstSus)).toBe(0)

    const neutralSus = Object.fromEntries(
      SUS_INSTRUMENT.items.map((item) => [item.id, 3])
    ) as Record<string, LikertScore>
    expect(computeSusScore(neutralSus)).toBe(50)

    // Odd items = 4 (+3), Even items = 2 (+3) => sum = 30 * 2.5 = 75
    const goodSus = Object.fromEntries(
      SUS_INSTRUMENT.items.map((item) => [item.id, item.reverseScored ? 2 : 4])
    ) as Record<string, LikertScore>
    expect(computeSusScore(goodSus)).toBe(75)

    // Incomplete responses return null
    const incomplete = { ...goodSus }
    delete incomplete['sus-10']
    expect(computeSusScore(incomplete)).toBeNull()
  })

  it('evaluates 10-item Pre-Test & validates strictly anonymous Participant Codes', () => {
    const preItems = testsPayload.preTest as readonly AssessmentItem[]
    const allCorrect = Object.fromEntries(
      preItems.map((item) => [item.id, item.correctIndex])
    )
    expect(evaluateTestItems(preItems, allCorrect)).toEqual({
      score: 10,
      totalItems: 10,
      percentagePct: 100,
    })

    expect(isValidAnonymousParticipantCode('BSED1A-01')).toBe(true)
    expect(isValidAnonymousParticipantCode('student@school.edu.ph')).toBe(false)
    expect(isValidAnonymousParticipantCode('A')).toBe(false)
    expect(verifyResearcherPasscode(DEFAULT_LOCAL_PASSCODE)).toBe(true)
  })
})

describe('Phase 5 — Offline Telemetry Queue Persistence & Flush', () => {
  let memoryStorage: StorageLike

  beforeEach(() => {
    memoryStorage = createMemoryStorage()
    clearResearchQueue(memoryStorage)
  })

  it('persists participants, moves, tests, and surveys in localStorage and marks synced on flush', async () => {
    logParticipantConsent(
      {
        participantCode: 'BSED1A-01',
        sectionCode: 'BSED-SS-1A',
        consentedAt: '2026-11-29T08:00:00.000Z',
      },
      memoryStorage
    )

    logMoveTelemetry(
      {
        participantCode: 'BSED1A-01',
        sectionCode: 'BSED-SS-1A',
        sessionId: 'sess-1',
        mode: 'chapter',
        chapter: 1,
        cardId: 'ch1-02',
        chosenSlot: 1,
        trueSlot: 1,
        isCorrect: true,
        responseTimeMs: 2450,
        timestamp: '2026-11-29T08:01:00.000Z',
      },
      memoryStorage
    )

    logTestSubmission(
      {
        participantCode: 'BSED1A-01',
        sectionCode: 'BSED-SS-1A',
        testType: 'pre',
        score: 6,
        totalItems: 10,
        answers: { 'pre-01': 1 },
        durationSec: 185,
        timestamp: '2026-11-29T07:55:00.000Z',
      },
      memoryStorage
    )

    const surveyResponses = {
      ...Object.fromEntries(
        SUS_INSTRUMENT.items.map((item) => [item.id, item.reverseScored ? 2 : 4])
      ),
      ...Object.fromEntries(CUI_INSTRUMENT.items.map((item) => [item.id, 5])),
    } as Record<string, LikertScore>

    logSurveySubmission(
      {
        participantCode: 'BSED1A-01',
        sectionCode: 'BSED-SS-1A',
        susScore: computeSusScore(surveyResponses)!,
        cuiMean: computeCuiMean(surveyResponses)!,
        responses: surveyResponses,
        timestamp: '2026-11-29T08:20:00.000Z',
      },
      memoryStorage
    )

    const beforeStats = getQueueStats(loadResearchQueue(memoryStorage))
    expect(beforeStats.totalParticipants).toBe(1)
    expect(beforeStats.totalMoves).toBe(1)
    expect(beforeStats.totalTests).toBe(1)
    expect(beforeStats.totalSurveys).toBe(1)
    expect(beforeStats.pendingCount).toBe(4)

    // Mock online Supabase client
    const insertedTables: string[] = []
    const mockClient = {
      from: (table: string) => ({
        insert: async () => {
          insertedTables.push(table)
          return { error: null }
        },
      }),
    }

    const flushResult = await flushResearchQueue({
      clientOverride: mockClient as never,
      storageOverride: memoryStorage,
    })

    expect(flushResult.online).toBe(true)
    expect(flushResult.flushedCount).toBe(4)
    expect(flushResult.pendingCount).toBe(0)
    expect(insertedTables).toEqual([
      'research_participants',
      'research_moves',
      'research_tests',
      'research_surveys',
    ])

    const afterStats = getQueueStats(loadResearchQueue(memoryStorage))
    expect(afterStats.syncedCount).toBe(4)
  })
})

describe('Phase 5 — CSV Exporters (moves, tests, surveys, gradebook)', () => {
  it('generates valid moves.csv, paired tests.csv, itemized surveys.csv, and ranked gradebook.csv', () => {
    const movesCsv = generateMovesCsv([
      {
        id: 'mv-1',
        participantCode: 'BSED1A-01',
        sectionCode: 'BSED-SS-1A',
        sessionId: 'sess-1',
        mode: 'daily',
        chapter: null,
        cardId: 'ch1-01',
        chosenSlot: 0,
        trueSlot: 1,
        isCorrect: false,
        responseTimeMs: 3120,
        timestamp: '2026-11-29T08:05:00.000Z',
        synced: false,
      },
    ])
    const moveLines = movesCsv.split('\n')
    expect(moveLines[0]).toBe(
      'participantCode,sectionCode,sessionId,mode,chapter,cardId,chosenSlot,trueSlot,isCorrect,responseTimeMs,timestamp'
    )
    expect(moveLines[1]).toBe(
      'BSED1A-01,BSED-SS-1A,sess-1,daily,ALL,ch1-01,0,1,false,3120,2026-11-29T08:05:00.000Z'
    )

    const testsCsv = generateTestsCsv([
      {
        id: 't1',
        participantCode: 'BSED1A-01',
        sectionCode: 'BSED-SS-1A',
        testType: 'pre',
        score: 5,
        totalItems: 10,
        percentagePct: 50,
        answers: {},
        durationSec: 190,
        timestamp: '2026-11-29T08:00:00.000Z',
        synced: false,
      },
      {
        id: 't2',
        participantCode: 'BSED1A-01',
        sectionCode: 'BSED-SS-1A',
        testType: 'post',
        score: 9,
        totalItems: 10,
        percentagePct: 90,
        answers: {},
        durationSec: 155,
        timestamp: '2026-11-29T08:25:00.000Z',
        synced: false,
      },
    ])
    const testLines = testsCsv.split('\n')
    expect(testLines[0]).toContain('scoreGain,pctGain')
    expect(testLines[1]).toContain('BSED1A-01,BSED-SS-1A,5,10,50,190,')
    expect(testLines[1].endsWith(',4,40')).toBe(true)

    const surveyResponses = {
      ...Object.fromEntries(SUS_INSTRUMENT.items.map((item) => [item.id, 4])),
      ...Object.fromEntries(CUI_INSTRUMENT.items.map((item) => [item.id, 5])),
    } as Record<string, LikertScore>

    const surveysCsv = generateSurveysCsv([
      {
        id: 's1',
        participantCode: 'BSED1A-01',
        sectionCode: 'BSED-SS-1A',
        susScore: 60,
        cuiMean: 5,
        responses: surveyResponses,
        timestamp: '2026-11-29T08:30:00.000Z',
        synced: false,
      },
    ])
    const surveyLines = surveysCsv.split('\n')
    expect(surveyLines[0]).toBe(
      'participantCode,sectionCode,sus-01,sus-02,sus-03,sus-04,sus-05,sus-06,sus-07,sus-08,sus-09,sus-10,cui-01,cui-02,cui-03,cui-04,susScore,cuiMean,timestamp'
    )
    expect(surveyLines[1]).toBe(
      'BSED1A-01,BSED-SS-1A,4,4,4,4,4,4,4,4,4,4,5,5,5,5,60.00,5.00,2026-11-29T08:30:00.000Z'
    )

    const leaderboard: LeaderboardEntry[] = [
      {
        id: 'e1',
        participantCode: 'BSED1A-02',
        sectionCode: 'BSED-SS-1A',
        nickname: 'BSED1A-02',
        mode: 'chapter',
        chapter: 1,
        score: 11,
        maxScore: 11,
        accuracyPct: 100,
        totalTimeMs: 42_000,
        createdAt: '2026-11-29T08:15:00.000Z',
        source: 'local',
      },
      {
        id: 'e2',
        participantCode: 'BSED1A-01',
        sectionCode: 'BSED-SS-1A',
        nickname: 'BSED1A-01',
        mode: 'chapter',
        chapter: 1,
        score: 9,
        maxScore: 11,
        accuracyPct: 82,
        totalTimeMs: 55_000,
        createdAt: '2026-11-29T08:12:00.000Z',
        source: 'local',
      },
      {
        id: 'e-demo',
        nickname: 'PanelistDemo',
        mode: 'chapter',
        chapter: 1,
        score: 11,
        maxScore: 11,
        accuracyPct: 100,
        totalTimeMs: 60_000,
        createdAt: '2026-11-29T08:10:00.000Z',
        source: 'local',
      },
    ]

    const gradebookOfficial = generateGradebookCsv(leaderboard)
    const gbLines = gradebookOfficial.split('\n')
    expect(gbLines[0]).toBe(
      'participantCode,sectionCode,chapter,mode,score,maxScore,accuracyPct,completionTimeSec,leaderboardRank,computedPercentageGrade'
    )
    // Demo entry excluded cleanly so cohort ranks are contiguous (#1, #2)
    expect(gbLines).toHaveLength(3)
    expect(gbLines[1]).toBe('BSED1A-02,BSED-SS-1A,Ch.1,chapter,11,11,100,42,1,100')
    expect(gbLines[2]).toBe('BSED1A-01,BSED-SS-1A,Ch.1,chapter,9,11,82,55,2,81.87')
    expect(computePercentageGrade({ score: 9, maxScore: 11, accuracyPct: 82 })).toBe(
      81.87
    )

    const gradebookWithDemo = generateGradebookCsv(leaderboard, { includeDemo: true })
    expect(gradebookWithDemo.split('\n')).toHaveLength(4)

    const agg = computeAggregateMetrics({
      participants: [
        {
          participantCode: 'BSED1A-01',
          sectionCode: 'BSED-SS-1A',
          consentedAt: '2026-11-29T08:00:00.000Z',
          synced: true,
        },
      ],
      moves: [],
      tests: [
        {
          id: 't1',
          participantCode: 'BSED1A-01',
          sectionCode: 'BSED-SS-1A',
          testType: 'pre',
          score: 5,
          totalItems: 10,
          percentagePct: 50,
          answers: {},
          durationSec: 190,
          timestamp: '2026-11-29T08:00:00.000Z',
          synced: false,
        },
        {
          id: 't2',
          participantCode: 'BSED1A-01',
          sectionCode: 'BSED-SS-1A',
          testType: 'post',
          score: 9,
          totalItems: 10,
          percentagePct: 90,
          answers: {},
          durationSec: 155,
          timestamp: '2026-11-29T08:25:00.000Z',
          synced: false,
        },
      ],
      surveys: [
        {
          id: 's1',
          participantCode: 'BSED1A-01',
          sectionCode: 'BSED-SS-1A',
          susScore: 80,
          cuiMean: 4.5,
          responses: surveyResponses,
          timestamp: '2026-11-29T08:30:00.000Z',
          synced: false,
        },
      ],
      leaderboard,
    })

    expect(agg.meanScoreGain).toBe(4)
    expect(agg.meanSusScore).toBe(80)
    expect(agg.meanCuiScore).toBe(4.5)
  })
})
