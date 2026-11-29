import { beforeEach, describe, expect, it } from 'vitest'
import { computeInitials } from '../lib/supabaseAuth'
import { useAuthStore } from '../state/authStore'
import {
  filterAndRankLeaderboard,
  type LeaderboardEntry,
} from '../state/leaderboardStore'
import {
  mergeDailyStats,
  mergePlayerProgress,
  type PlayerProgressStats,
} from '../state/soloPersistence'

describe('Optional Auth, Initials & Guest-to-Account Merge', () => {
  beforeEach(() => {
    useAuthStore.setState({
      initialized: false,
      loading: false,
      user: null,
      profile: null,
      authModalOpen: false,
      profileModalOpen: false,
      authError: null,
      authNotice: null,
    })
  })

  it('computes 2-letter initials cleanly from display names and emails', () => {
    expect(computeInitials('Maria Clara')).toBe('MC')
    expect(computeInitials('Jose Protacio Rizal')).toBe('JR')
    expect(computeInitials('Andres')).toBe('AN')
    expect(computeInitials('', 'juan.luna@univ.edu.ph')).toBe('JL')
  })

  it('merges guest daily streak and chapter mastery into cloud profile without losing progress', () => {
    const cloudStats = {
      gamesPlayed: 4,
      gamesWon: 3,
      currentStreak: 2,
      maxStreak: 2,
      lastCompletedDate: '2026-11-28',
      lastWonDate: '2026-11-28',
    }

    const guestStats = {
      gamesPlayed: 1,
      gamesWon: 1,
      currentStreak: 1,
      maxStreak: 1,
      lastCompletedDate: '2026-11-29',
      lastWonDate: '2026-11-29',
    }

    const mergedDaily = mergeDailyStats(guestStats, cloudStats, {
      dailyGames: 1,
      dailyWins: 1,
    })

    // Streak continues cleanly from 2026-11-28 -> 2026-11-29 (2 + 1 = 3)
    expect(mergedDaily.currentStreak).toBe(3)
    expect(mergedDaily.maxStreak).toBe(3)
    expect(mergedDaily.gamesPlayed).toBe(5)
    expect(mergedDaily.gamesWon).toBe(4)
    expect(mergedDaily.lastCompletedDate).toBe('2026-11-29')

    const localProgress: PlayerProgressStats = {
      dailyStats: guestStats,
      chapterMastery: {
        2: {
          chapter: 2,
          completed: true,
          attempts: 1,
          bestScore: 10,
          maxScore: 11,
          bestAccuracyPct: 91,
          lastPlayedAt: '2026-11-29T08:00:00.000Z',
        },
      },
      overallCorrect: 10,
      overallAttempted: 11,
    }

    const cloudProgress: PlayerProgressStats = {
      dailyStats: cloudStats,
      chapterMastery: {
        1: {
          chapter: 1,
          completed: true,
          attempts: 2,
          bestScore: 11,
          maxScore: 11,
          bestAccuracyPct: 100,
          lastPlayedAt: '2026-11-27T10:00:00.000Z',
        },
      },
      overallCorrect: 30,
      overallAttempted: 36,
    }

    const merged = mergePlayerProgress(localProgress, cloudProgress, {
      correct: 10,
      attempted: 11,
      dailyGames: 1,
      dailyWins: 1,
    })

    expect(merged.chapterMastery[1]?.completed).toBe(true)
    expect(merged.chapterMastery[2]?.completed).toBe(true)
    expect(merged.overallCorrect).toBe(40)
    expect(merged.overallAttempted).toBe(47)
  })

  it('filters leaderboard by Class Section league and preserves verified badges', () => {
    const entries: LeaderboardEntry[] = [
      {
        id: 'a',
        nickname: 'Maria Clara',
        sectionCode: 'BSED-1A',
        isVerified: true,
        mode: 'daily',
        chapter: null,
        score: 8,
        maxScore: 8,
        accuracyPct: 100,
        totalTimeMs: 25_000,
        createdAt: '2026-11-29T08:00:00Z',
        source: 'supabase',
      },
      {
        id: 'b',
        nickname: 'Guest Racer',
        sectionCode: 'BSED-1B',
        isVerified: false,
        mode: 'daily',
        chapter: null,
        score: 7,
        maxScore: 8,
        accuracyPct: 88,
        totalTimeMs: 30_000,
        createdAt: '2026-11-29T08:01:00Z',
        source: 'local',
      },
    ]

    const sec1A = filterAndRankLeaderboard(entries, { section: 'BSED-1A' })
    expect(sec1A).toHaveLength(1)
    expect(sec1A[0].nickname).toBe('Maria Clara')
    expect(sec1A[0].isVerified).toBe(true)
  })

  it('supports graceful offline student profile login and logout when Supabase env is absent', async () => {
    const ok = await useAuthStore.getState().loginOfflineStudent({
      displayName: 'Melchora Aquino',
      email: 'melchora@univ.edu.ph',
      sectionCode: 'BSED-SS-1A',
    })

    expect(ok).toBe(true)
    const afterLogin = useAuthStore.getState()
    expect(afterLogin.user?.initials).toBe('MA')
    expect(afterLogin.user?.isVerified).toBe(true)
    expect(afterLogin.user?.sectionCode).toBe('BSED-SS-1A')

    await afterLogin.logout()
    expect(useAuthStore.getState().user).toBeNull()
  })
})
