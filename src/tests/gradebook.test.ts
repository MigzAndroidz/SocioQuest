import { describe, expect, it } from 'vitest'
import {
  buildGradebookRows,
  computePercentageGrade,
  DEFAULT_GRADEBOOK_PASSCODE,
  generateGradebookCsv,
  verifyGradebookPasscode,
} from '../gradebook/export'
import type { LeaderboardEntry } from '../state/leaderboardStore'

describe('Gradebook — CSV Export & Scoring', () => {
  it('computes 70% score + 30% accuracy formula correctly', () => {
    // 100% completion & 100% accuracy = 100
    expect(computePercentageGrade({ score: 10, maxScore: 10, accuracyPct: 100 })).toBe(100)

    // 50% completion & 50% accuracy = 50
    expect(computePercentageGrade({ score: 5, maxScore: 10, accuracyPct: 50 })).toBe(50)

    // 9/11 (81.82%) * 0.7 + 82% * 0.3 = 57.27 + 24.6 = 81.87
    expect(computePercentageGrade({ score: 9, maxScore: 11, accuracyPct: 82 })).toBe(81.87)

    // Passcode validation
    expect(verifyGradebookPasscode(DEFAULT_GRADEBOOK_PASSCODE)).toBe(true)
    expect(verifyGradebookPasscode('wrong')).toBe(false)
  })

  it('builds ranked rows and formats gradebook.csv cleanly with verified accounts', () => {
    const entries: LeaderboardEntry[] = [
      {
        id: '1',
        nickname: 'Maria Clara',
        userEmail: 'maria@univ.edu.ph',
        isVerified: true,
        sectionCode: 'BSED-1A',
        mode: 'chapter',
        chapter: 1,
        score: 11,
        maxScore: 11,
        accuracyPct: 100,
        totalTimeMs: 40_000,
        createdAt: '2026-11-29T08:00:00.000Z',
        source: 'local',
      },
      {
        id: '2',
        nickname: 'Jose',
        sectionCode: 'BSED-1A',
        mode: 'chapter',
        chapter: 1,
        score: 9,
        maxScore: 11,
        accuracyPct: 82,
        totalTimeMs: 55_000,
        createdAt: '2026-11-29T08:05:00.000Z',
        source: 'local',
      },
    ]

    const rows = buildGradebookRows(entries)
    expect(rows).toHaveLength(2)
    expect(rows[0].leaderboardRank).toBe(1)
    expect(rows[0].verifiedAccount).toBe(true)
    expect(rows[0].computedPercentageGrade).toBe(100)
    expect(rows[1].leaderboardRank).toBe(2)
    expect(rows[1].verifiedAccount).toBe(false)
    expect(rows[1].computedPercentageGrade).toBe(81.87)

    const csv = generateGradebookCsv(entries)
    const lines = csv.split('\n')
    expect(lines[0]).toBe(
      'studentIdentifier,userEmail,verifiedAccount,sectionCode,chapter,mode,score,maxScore,accuracyPct,completionTimeSec,leaderboardRank,computedPercentageGrade'
    )
    expect(lines[1]).toBe('Maria Clara,maria@univ.edu.ph,Yes,BSED-1A,Ch.1,chapter,11,11,100,40,1,100')
    expect(lines[2]).toBe('Jose,,No,BSED-1A,Ch.1,chapter,9,11,82,55,2,81.87')
  })
})
