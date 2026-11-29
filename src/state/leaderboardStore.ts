'use client'

import { create } from 'zustand'
import { sortLeaderboardEntries, type ChapterId } from '../engine'
import { getSupabaseClient, isSupabaseConfigured } from '../transport'

export type LeaderboardMode = 'daily' | 'chapter' | 'versus-ai' | 'multiplayer'

export interface LeaderboardEntry {
  id: string
  nickname: string
  sectionCode?: string
  participantCode?: string
  mode: LeaderboardMode
  chapter: ChapterId | null
  score: number
  maxScore: number
  accuracyPct: number
  totalTimeMs: number
  dateKey?: string
  createdAt: string
  source: 'local' | 'supabase'
}

const LEADERBOARD_STORAGE_KEY = 'socioquest_leaderboard_v1'
const MAX_LOCAL_ENTRIES = 120

export function loadLocalLeaderboard(): LeaderboardEntry[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(LEADERBOARD_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed as LeaderboardEntry[]
  } catch {
    return []
  }
}

export function saveLocalLeaderboard(entries: readonly LeaderboardEntry[]): void {
  if (typeof window === 'undefined') return
  try {
    const trimmed = sortLeaderboardEntries(entries).slice(0, MAX_LOCAL_ENTRIES)
    window.localStorage.setItem(LEADERBOARD_STORAGE_KEY, JSON.stringify(trimmed))
  } catch {
    // Ignore quota errors
  }
}

export function filterAndRankLeaderboard(
  entries: readonly LeaderboardEntry[],
  filters: {
    mode?: LeaderboardMode | 'all'
    chapter?: ChapterId | 'all'
  } = {}
): LeaderboardEntry[] {
  const mode = filters.mode ?? 'all'
  const chapter = filters.chapter ?? 'all'

  const filtered = entries.filter((entry) => {
    if (mode !== 'all' && entry.mode !== mode) return false
    if (chapter !== 'all' && entry.chapter !== chapter) return false
    return true
  })

  return sortLeaderboardEntries(filtered)
}

interface SupabaseLeaderboardRow {
  id: string
  participant_code: string | null
  section_code: string | null
  nickname: string
  mode: LeaderboardMode
  chapter: ChapterId | null
  score: number
  max_score: number
  accuracy_pct: number
  total_time_ms: number
  date_key: string | null
  created_at: string
}

interface LeaderboardStore {
  open: boolean
  loading: boolean
  backendKind: 'local' | 'supabase'
  entries: LeaderboardEntry[]
  modeFilter: LeaderboardMode | 'all'
  chapterFilter: ChapterId | 'all'

  openModal: (initialFilters?: {
    mode?: LeaderboardMode | 'all'
    chapter?: ChapterId | 'all'
  }) => void
  closeModal: () => void
  setModeFilter: (mode: LeaderboardMode | 'all') => void
  setChapterFilter: (chapter: ChapterId | 'all') => void
  hydrateLocal: () => void
  refreshLeaderboard: () => Promise<void>
  recordEntry: (
    entry: Omit<LeaderboardEntry, 'createdAt' | 'source'>
  ) => Promise<void>
}

export const useLeaderboardStore = create<LeaderboardStore>((set, get) => ({
  open: false,
  loading: false,
  backendKind: isSupabaseConfigured() ? 'supabase' : 'local',
  entries: [],
  modeFilter: 'all',
  chapterFilter: 'all',

  openModal: (initialFilters) => {
    set((prev) => ({
      open: true,
      modeFilter: initialFilters?.mode ?? prev.modeFilter,
      chapterFilter: initialFilters?.chapter ?? prev.chapterFilter,
    }))
    void get().refreshLeaderboard()
  },

  closeModal: () => set({ open: false }),
  setModeFilter: (modeFilter) => set({ modeFilter }),
  setChapterFilter: (chapterFilter) => set({ chapterFilter }),

  hydrateLocal: () => {
    const local = loadLocalLeaderboard()
    set({
      entries: sortLeaderboardEntries(local),
      backendKind: isSupabaseConfigured() ? 'supabase' : 'local',
    })
  },

  refreshLeaderboard: async () => {
    const local = loadLocalLeaderboard()
    const client = getSupabaseClient()

    if (!client) {
      set({
        entries: sortLeaderboardEntries(local),
        backendKind: 'local',
        loading: false,
      })
      return
    }

    set({ loading: true, backendKind: 'supabase' })
    try {
      const { data, error } = await client
        .from('leaderboard_entries')
        .select(
          'id, participant_code, section_code, nickname, mode, chapter, score, max_score, accuracy_pct, total_time_ms, date_key, created_at'
        )
        .order('score', { ascending: false })
        .order('accuracy_pct', { ascending: false })
        .order('total_time_ms', { ascending: true })
        .limit(80)

      if (error || !data) {
        set({ entries: sortLeaderboardEntries(local), loading: false })
        return
      }

      const remote: LeaderboardEntry[] = (
        data as SupabaseLeaderboardRow[]
      ).map((row) => ({
        id: row.id,
        participantCode: row.participant_code ?? undefined,
        sectionCode: row.section_code ?? undefined,
        nickname: row.nickname,
        mode: row.mode,
        chapter: row.chapter,
        score: row.score,
        maxScore: row.max_score,
        accuracyPct: row.accuracy_pct,
        totalTimeMs: Number(row.total_time_ms),
        dateKey: row.date_key ?? undefined,
        createdAt: row.created_at,
        source: 'supabase',
      }))

      // Merge local & remote entries cleanly without duplicates
      const seenIds = new Set(remote.map((r) => r.id))
      const merged = [...remote, ...local.filter((l) => !seenIds.has(l.id))]
      set({ entries: sortLeaderboardEntries(merged), loading: false })
    } catch {
      set({ entries: sortLeaderboardEntries(local), loading: false })
    }
  },

  recordEntry: async (input) => {
    const local = loadLocalLeaderboard()
    if (local.some((e) => e.id === input.id)) {
      return
    }

    const createdAt = new Date().toISOString()
    const newEntry: LeaderboardEntry = {
      ...input,
      createdAt,
      source: 'local',
    }

    const updatedLocal = sortLeaderboardEntries([...local, newEntry])
    saveLocalLeaderboard(updatedLocal)
    set({ entries: updatedLocal })

    const client = getSupabaseClient()
    if (!client) return

    try {
      await client.from('leaderboard_entries').insert({
        participant_code: input.participantCode ?? null,
        section_code: input.sectionCode ?? null,
        nickname: input.nickname,
        mode: input.mode,
        chapter: input.chapter,
        score: input.score,
        max_score: input.maxScore,
        accuracy_pct: input.accuracyPct,
        total_time_ms: Math.round(input.totalTimeMs),
        date_key: input.dateKey ?? null,
      })
      void get().refreshLeaderboard()
    } catch {
      // Keep local fallback cleanly on network failure
    }
  },
}))
