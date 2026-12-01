'use client'

import type { User } from '@supabase/supabase-js'
import { create } from 'zustand'
import {
  buildProfileFromProgress,
  computeInitials,
  deriveDisplayNameFromUser,
  fetchUserProfile,
  getAuthSession,
  isAuthCloudConfigured,
  loadOfflineProfile,
  saveOfflineProfile,
  signInWithEmail as sbSignInWithEmail,
  signInWithGoogle as sbSignInWithGoogle,
  signOutCloud,
  signUpWithEmail as sbSignUpWithEmail,
  subscribeAuthStateChange,
  upsertUserProfile,
  type UserProfile,
} from '../lib/supabaseAuth'
import {
  clearUnsyncedGuestDeltas,
  DEFAULT_DAILY_STATS,
  getUnsyncedGuestDeltas,
  loadPlayerProgress,
  mergePlayerProgress,
  savePlayerProgress,
  type PlayerProgressStats,
} from './soloPersistence'

export interface AuthenticatedUserSummary {
  id: string
  displayName: string
  email: string
  initials: string
  sectionCode: string | null
  isVerified: boolean
  isOfflineProfile: boolean
}

interface AuthStore {
  initialized: boolean
  loading: boolean
  cloudConfigured: boolean
  user: AuthenticatedUserSummary | null
  profile: UserProfile | null
  progress: PlayerProgressStats
  authModalOpen: boolean
  authIntent: 'signin' | 'signup'
  profileModalOpen: boolean
  authError: string | null
  authNotice: string | null

  initAuth: () => Promise<void>
  openAuthModal: (intent?: 'signin' | 'signup') => void
  closeAuthModal: () => void
  openProfileModal: () => void
  closeProfileModal: () => void
  clearAuthMessages: () => void

  loginWithGoogle: () => Promise<void>
  loginWithEmail: (email: string, password: string) => Promise<boolean>
  registerWithEmail: (params: {
    email: string
    password: string
    displayName: string
    sectionCode?: string
  }) => Promise<boolean>
  loginOfflineStudent: (params: {
    displayName: string
    email?: string
    sectionCode?: string
  }) => Promise<boolean>
  logout: () => Promise<void>

  updateProfileDetails: (params: {
    displayName?: string
    sectionCode?: string | null
  }) => Promise<void>
  refreshProgressFromLocal: () => void
  syncProgressToAccount: (nextProgress: PlayerProgressStats) => Promise<void>
}

const DEFAULT_PROGRESS: PlayerProgressStats = {
  dailyStats: DEFAULT_DAILY_STATS,
  chapterMastery: {},
  overallCorrect: 0,
  overallAttempted: 0,
}

let authUnsubscribe: (() => void) | null = null

function withTimeout<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(fallback), ms)
    promise.then(
      (value) => {
        clearTimeout(timer)
        resolve(value)
      },
      () => {
        clearTimeout(timer)
        resolve(fallback)
      }
    )
  })
}

function toSummary(profile: UserProfile): AuthenticatedUserSummary {
  return {
    id: profile.id,
    displayName: profile.displayName,
    email: profile.email,
    initials: computeInitials(profile.displayName, profile.email),
    sectionCode: profile.sectionCode,
    isVerified: true,
    isOfflineProfile: Boolean(profile.isOfflineProfile),
  }
}

async function mergeCloudSessionUser(
  sbUser: User
): Promise<{ profile: UserProfile; mergedProgress: PlayerProgressStats }> {
  const local = loadPlayerProgress()
  const unsynced = getUnsyncedGuestDeltas()

  const existingCloud = await fetchUserProfile(sbUser)
  const fallbackName = deriveDisplayNameFromUser(sbUser)
  const metaSection =
    typeof sbUser.user_metadata?.section_code === 'string'
      ? sbUser.user_metadata.section_code.trim() || null
      : null

  const cloudProgress: PlayerProgressStats = existingCloud
    ? {
        dailyStats: existingCloud.dailyStats,
        chapterMastery: existingCloud.chapterMastery,
        overallCorrect: existingCloud.overallCorrect,
        overallAttempted: existingCloud.overallAttempted,
      }
    : DEFAULT_PROGRESS

  const mergedProgress = mergePlayerProgress(local, cloudProgress, unsynced)

  const unifiedProfile: UserProfile = {
    id: sbUser.id,
    displayName: existingCloud?.displayName || fallbackName,
    email: existingCloud?.email || sbUser.email || '',
    sectionCode: existingCloud?.sectionCode ?? metaSection,
    dailyStats: mergedProgress.dailyStats,
    chapterMastery: mergedProgress.chapterMastery,
    overallCorrect: mergedProgress.overallCorrect,
    overallAttempted: mergedProgress.overallAttempted,
    isOfflineProfile: false,
  }

  savePlayerProgress(mergedProgress)
  clearUnsyncedGuestDeltas()
  await upsertUserProfile(unifiedProfile)

  return { profile: unifiedProfile, mergedProgress }
}

export const useAuthStore = create<AuthStore>((set, get) => ({
  initialized: false,
  loading: false,
  cloudConfigured: isAuthCloudConfigured(),
  user: null,
  profile: null,
  progress: DEFAULT_PROGRESS,
  authModalOpen: false,
  authIntent: 'signin',
  profileModalOpen: false,
  authError: null,
  authNotice: null,

  initAuth: async () => {
    const localProgress = loadPlayerProgress()
    const cloudConfigured = isAuthCloudConfigured()

    if (get().initialized) {
      set({ progress: localProgress, cloudConfigured })
      return
    }

    set({
      initialized: true,
      cloudConfigured,
      progress: localProgress,
    })

    if (!cloudConfigured) {
      const offline = loadOfflineProfile()
      if (offline) {
        const merged = mergePlayerProgress(
          localProgress,
          {
            dailyStats: offline.dailyStats,
            chapterMastery: offline.chapterMastery,
            overallCorrect: offline.overallCorrect,
            overallAttempted: offline.overallAttempted,
          },
          getUnsyncedGuestDeltas()
        )
        const updatedProfile = buildProfileFromProgress(offline, merged)
        savePlayerProgress(merged)
        saveOfflineProfile(updatedProfile)
        set({
          user: toSummary(updatedProfile),
          profile: updatedProfile,
          progress: merged,
        })
      }
      return
    }

    // Hydrate existing Supabase session if available
    const session = await withTimeout(getAuthSession(), 3000, null)
    if (session?.user) {
      const { profile, mergedProgress } = await mergeCloudSessionUser(session.user)
      set({
        user: toSummary(profile),
        profile,
        progress: mergedProgress,
      })
    }

    if (!authUnsubscribe) {
      authUnsubscribe = subscribeAuthStateChange((event, nextSession) => {
        if (event === 'SIGNED_OUT' || !nextSession?.user) {
          set({
            user: null,
            profile: null,
            progress: loadPlayerProgress(),
          })
          return
        }

        if (
          event === 'SIGNED_IN' ||
          event === 'TOKEN_REFRESHED' ||
          event === 'USER_UPDATED'
        ) {
          void mergeCloudSessionUser(nextSession.user).then(
            ({ profile, mergedProgress }) => {
              set({
                user: toSummary(profile),
                profile,
                progress: mergedProgress,
                authModalOpen: false,
                authError: null,
              })
            }
          )
        }
      })
    }
  },

  openAuthModal: (intent) =>
    set({
      authModalOpen: true,
      authIntent: intent === 'signup' ? 'signup' : 'signin',
      authError: null,
      authNotice: null,
    }),

  closeAuthModal: () =>
    set({
      authModalOpen: false,
      authError: null,
      authNotice: null,
    }),

  openProfileModal: () =>
    set({
      profileModalOpen: true,
      progress: loadPlayerProgress(),
    }),

  closeProfileModal: () => set({ profileModalOpen: false }),

  clearAuthMessages: () => set({ authError: null, authNotice: null }),

  loginWithGoogle: async () => {
    set({ loading: true, authError: null, authNotice: null })
    const { error } = await sbSignInWithGoogle()
    if (error) {
      set({ loading: false, authError: error })
    } else {
      set({
        loading: false,
        authNotice: 'Redirecting to Google Sign-In…',
      })
    }
  },

  loginWithEmail: async (email, password) => {
    if (!email.trim() || !password) {
      set({ authError: 'Please enter both your email and password.' })
      return false
    }
    set({ loading: true, authError: null, authNotice: null })
    const res = await sbSignInWithEmail(email, password)
    if (res.error) {
      set({ loading: false, authError: res.error })
      return false
    }
    if (res.user) {
      const { profile, mergedProgress } = await mergeCloudSessionUser(res.user)
      set({
        loading: false,
        user: toSummary(profile),
        profile,
        progress: mergedProgress,
        authModalOpen: false,
        authError: null,
      })
      return true
    }
    set({ loading: false })
    return false
  },

  registerWithEmail: async ({ email, password, displayName, sectionCode }) => {
    if (!displayName.trim()) {
      set({ authError: 'Please enter your display name.' })
      return false
    }
    if (!email.trim() || password.length < 6) {
      set({
        authError: 'Enter a valid email and a password of at least 6 characters.',
      })
      return false
    }

    set({ loading: true, authError: null, authNotice: null })
    const res = await sbSignUpWithEmail({
      email,
      password,
      displayName,
      sectionCode,
    })

    if (res.error) {
      set({ loading: false, authError: res.error })
      return false
    }

    if (res.needsEmailConfirmation) {
      set({
        loading: false,
        authNotice:
          'Account created! Please check your email inbox to confirm your address before signing in.',
      })
      return true
    }

    if (res.user) {
      const { profile, mergedProgress } = await mergeCloudSessionUser(res.user)
      const enriched: UserProfile = {
        ...profile,
        displayName: displayName.trim().slice(0, 60),
        sectionCode: sectionCode?.trim() || profile.sectionCode,
      }
      await upsertUserProfile(enriched)
      set({
        loading: false,
        user: toSummary(enriched),
        profile: enriched,
        progress: mergedProgress,
        authModalOpen: false,
      })
      return true
    }

    set({ loading: false })
    return false
  },

  loginOfflineStudent: async ({ displayName, email, sectionCode }) => {
    const cleanName = displayName.trim()
    if (!cleanName) {
      set({ authError: 'Please enter your student name.' })
      return false
    }

    const local = loadPlayerProgress()
    const existingOffline = loadOfflineProfile()
    const baseProgress = existingOffline
      ? mergePlayerProgress(
          local,
          {
            dailyStats: existingOffline.dailyStats,
            chapterMastery: existingOffline.chapterMastery,
            overallCorrect: existingOffline.overallCorrect,
            overallAttempted: existingOffline.overallAttempted,
          },
          getUnsyncedGuestDeltas()
        )
      : local

    const offlineProfile: UserProfile = {
      id: existingOffline?.id || `local-${Date.now()}`,
      displayName: cleanName.slice(0, 60),
      email: email?.trim() || `${cleanName.toLowerCase().replace(/\s+/g, '.')}@local.student`,
      sectionCode: sectionCode?.trim() || existingOffline?.sectionCode || null,
      dailyStats: baseProgress.dailyStats,
      chapterMastery: baseProgress.chapterMastery,
      overallCorrect: baseProgress.overallCorrect,
      overallAttempted: baseProgress.overallAttempted,
      isOfflineProfile: true,
    }

    savePlayerProgress(baseProgress)
    clearUnsyncedGuestDeltas()
    saveOfflineProfile(offlineProfile)

    set({
      user: toSummary(offlineProfile),
      profile: offlineProfile,
      progress: baseProgress,
      authModalOpen: false,
      authError: null,
      authNotice: null,
    })
    return true
  },

  logout: async () => {
    const current = get().user
    if (current?.isOfflineProfile) {
      saveOfflineProfile(null)
    } else {
      await signOutCloud()
    }
    set({
      user: null,
      profile: null,
      profileModalOpen: false,
      progress: loadPlayerProgress(),
    })
  },

  updateProfileDetails: async ({ displayName, sectionCode }) => {
    const { profile, user } = get()
    if (!profile || !user) return

    const updated: UserProfile = {
      ...profile,
      displayName:
        displayName !== undefined && displayName.trim()
          ? displayName.trim().slice(0, 60)
          : profile.displayName,
      sectionCode:
        sectionCode !== undefined
          ? sectionCode?.trim() || null
          : profile.sectionCode,
    }

    set({
      profile: updated,
      user: toSummary(updated),
    })

    if (updated.isOfflineProfile) {
      saveOfflineProfile(updated)
    } else {
      await upsertUserProfile(updated)
    }
  },

  refreshProgressFromLocal: () => {
    set({ progress: loadPlayerProgress() })
  },

  syncProgressToAccount: async (nextProgress) => {
    const { profile } = get()
    set({ progress: nextProgress })
    if (!profile) return

    const updatedProfile = buildProfileFromProgress(profile, nextProgress)
    set({ profile: updatedProfile })

    if (updatedProfile.isOfflineProfile) {
      saveOfflineProfile(updatedProfile)
    } else {
      await upsertUserProfile(updatedProfile)
    }
  },
}))
