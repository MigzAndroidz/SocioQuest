'use client'

import type { AuthChangeEvent, Session, User } from '@supabase/supabase-js'
import {
  DEFAULT_DAILY_STATS,
  type ChapterMasteryMap,
  type DailyStats,
  type PlayerProgressStats,
} from '../state/soloPersistence'
import { getSupabaseClient, isSupabaseConfigured } from '../transport/SupabaseTransport'

export interface UserProfile {
  id: string
  displayName: string
  email: string
  sectionCode: string | null
  dailyStats: DailyStats
  chapterMastery: ChapterMasteryMap
  overallCorrect: number
  overallAttempted: number
  isOfflineProfile?: boolean
}

interface SupabaseProfileRow {
  id: string
  display_name: string
  email: string | null
  section_code: string | null
  daily_stats: Partial<DailyStats> | null
  chapter_mastery: ChapterMasteryMap | null
  overall_correct: number | null
  overall_attempted: number | null
}

const OFFLINE_PROFILE_KEY = 'socioquest_offline_profile_v1'

export function isAuthCloudConfigured(): boolean {
  return isSupabaseConfigured()
}

export function isGoogleOAuthEnabled(): boolean {
  return process.env.NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH === 'true'
}

export function computeInitials(
  displayName?: string | null,
  email?: string | null
): string {
  const source = displayName?.trim() || email?.split('@')[0]?.trim() || 'ST'
  const words = source.split(/[\s._-]+/).filter(Boolean)
  if (words.length >= 2) {
    return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase()
  }
  return source.slice(0, 2).toUpperCase()
}

export function deriveDisplayNameFromUser(user: User): string {
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>
  const candidates = [
    meta.full_name,
    meta.name,
    meta.display_name,
    user.email?.split('@')[0],
  ]
  for (const item of candidates) {
    if (typeof item === 'string' && item.trim()) {
      return item.trim().slice(0, 60)
    }
  }
  return 'Student'
}

function sanitizeDailyStats(raw?: Partial<DailyStats> | null): DailyStats {
  if (!raw) return DEFAULT_DAILY_STATS
  return {
    gamesPlayed: typeof raw.gamesPlayed === 'number' ? raw.gamesPlayed : 0,
    gamesWon: typeof raw.gamesWon === 'number' ? raw.gamesWon : 0,
    currentStreak: typeof raw.currentStreak === 'number' ? raw.currentStreak : 0,
    maxStreak: typeof raw.maxStreak === 'number' ? raw.maxStreak : 0,
    lastCompletedDate:
      typeof raw.lastCompletedDate === 'string' ? raw.lastCompletedDate : null,
    lastWonDate: typeof raw.lastWonDate === 'string' ? raw.lastWonDate : null,
  }
}

export async function getAuthSession(): Promise<Session | null> {
  const client = getSupabaseClient()
  if (!client) return null
  const { data } = await client.auth.getSession()
  return data.session ?? null
}

export function subscribeAuthStateChange(
  callback: (event: AuthChangeEvent, session: Session | null) => void
): () => void {
  const client = getSupabaseClient()
  if (!client) return () => {}
  const { data } = client.auth.onAuthStateChange(callback)
  return () => {
    data.subscription.unsubscribe()
  }
}

export async function signInWithGoogle(): Promise<{ error: string | null }> {
  const client = getSupabaseClient()
  if (!client) {
    return {
      error:
        'Supabase cloud credentials are not configured in .env.local. Use Local Student Sign-In below for offline testing.',
    }
  }
  const redirectTo =
    typeof window !== 'undefined' ? window.location.origin : undefined
  const { error } = await client.auth.signInWithOAuth({
    provider: 'google',
    options: redirectTo ? { redirectTo } : undefined,
  })
  return { error: error ? error.message : null }
}

export async function signInWithEmail(
  email: string,
  password: string
): Promise<{ session: Session | null; user: User | null; error: string | null }> {
  const client = getSupabaseClient()
  if (!client) {
    return {
      session: null,
      user: null,
      error: 'Supabase cloud credentials are not configured.',
    }
  }
  const { data, error } = await client.auth.signInWithPassword({
    email: email.trim(),
    password,
  })
  return {
    session: data.session ?? null,
    user: data.user ?? null,
    error: error ? error.message : null,
  }
}

export async function signUpWithEmail(params: {
  email: string
  password: string
  displayName: string
  sectionCode?: string
}): Promise<{
  session: Session | null
  user: User | null
  needsEmailConfirmation: boolean
  error: string | null
}> {
  const client = getSupabaseClient()
  if (!client) {
    return {
      session: null,
      user: null,
      needsEmailConfirmation: false,
      error: 'Supabase cloud credentials are not configured.',
    }
  }
  const { data, error } = await client.auth.signUp({
    email: params.email.trim(),
    password: params.password,
    options: {
      data: {
        full_name: params.displayName.trim(),
        section_code: params.sectionCode?.trim() || null,
      },
    },
  })
  return {
    session: data.session ?? null,
    user: data.user ?? null,
    needsEmailConfirmation: Boolean(data.user && !data.session && !error),
    error: error ? error.message : null,
  }
}

export async function signOutCloud(): Promise<void> {
  const client = getSupabaseClient()
  if (!client) return
  try {
    await client.auth.signOut()
  } catch {
    // Ignore sign-out errors when offline
  }
}

export async function fetchUserProfile(
  user: User
): Promise<UserProfile | null> {
  const client = getSupabaseClient()
  if (!client) return null
  try {
    const { data, error } = await client
      .from('profiles')
      .select(
        'id, display_name, email, section_code, daily_stats, chapter_mastery, overall_correct, overall_attempted'
      )
      .eq('id', user.id)
      .maybeSingle()

    if (error || !data) return null
    const row = data as SupabaseProfileRow
    return {
      id: row.id,
      displayName: row.display_name,
      email: row.email ?? user.email ?? '',
      sectionCode: row.section_code,
      dailyStats: sanitizeDailyStats(row.daily_stats),
      chapterMastery: row.chapter_mastery ?? {},
      overallCorrect: row.overall_correct ?? 0,
      overallAttempted: row.overall_attempted ?? 0,
      isOfflineProfile: false,
    }
  } catch {
    return null
  }
}

export async function upsertUserProfile(
  profile: UserProfile
): Promise<UserProfile | null> {
  const client = getSupabaseClient()
  if (!client) return null
  try {
    const payload = {
      id: profile.id,
      display_name: profile.displayName.trim().slice(0, 60) || 'Student',
      email: profile.email || null,
      section_code: profile.sectionCode?.trim() || null,
      daily_stats: profile.dailyStats,
      chapter_mastery: profile.chapterMastery,
      overall_correct: Math.max(0, profile.overallCorrect),
      overall_attempted: Math.max(0, profile.overallAttempted),
      updated_at: new Date().toISOString(),
    }

    const { error } = await client
      .from('profiles')
      .upsert(payload, { onConflict: 'id' })

    if (error) return null
    return profile
  } catch {
    return null
  }
}

// ============================================================================
// OFFLINE / LOCAL PROFILE FALLBACK (when .env.local Supabase keys are missing)
// ============================================================================

export function loadOfflineProfile(): UserProfile | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(OFFLINE_PROFILE_KEY)
    if (!raw) return null
    return JSON.parse(raw) as UserProfile
  } catch {
    return null
  }
}

export function saveOfflineProfile(profile: UserProfile | null): void {
  if (typeof window === 'undefined') return
  try {
    if (!profile) {
      window.localStorage.removeItem(OFFLINE_PROFILE_KEY)
    } else {
      window.localStorage.setItem(OFFLINE_PROFILE_KEY, JSON.stringify(profile))
    }
  } catch {
    // Ignore quota errors
  }
}

export function buildProfileFromProgress(
  base: Pick<UserProfile, 'id' | 'displayName' | 'email' | 'sectionCode' | 'isOfflineProfile'>,
  progress: PlayerProgressStats
): UserProfile {
  return {
    ...base,
    dailyStats: progress.dailyStats,
    chapterMastery: progress.chapterMastery,
    overallCorrect: progress.overallCorrect,
    overallAttempted: progress.overallAttempted,
  }
}
