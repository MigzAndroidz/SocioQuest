'use client'

import { create } from 'zustand'
import testsPayload from '../data/tests.json'
import type { ChapterId } from '../engine'
import {
  computeCuiMean,
  computeSusScore,
  evaluateTestItems,
  isValidAnonymousParticipantCode,
  normalizeResearchCode,
  type AssessmentItem,
  type LikertScore,
} from '../research/instruments'
import {
  flushResearchQueue,
  getQueueStats,
  loadResearchQueue,
  logMoveTelemetry,
  logParticipantConsent,
  logSurveySubmission,
  logTestSubmission,
  type QueueStats,
  type ResearchMode,
  type ResearchSurveyRecord,
  type ResearchTestRecord,
} from '../research/logger'

export type SessionMode = 'unset' | 'research' | 'demo'
export type StudyStep =
  | 'consent'
  | 'pre-test'
  | 'play'
  | 'post-test'
  | 'survey'
  | 'complete'

const SESSION_STORAGE_KEY = 'socioquest_research_session_v1'
const RESEARCHER_UNLOCK_KEY = 'socioquest_researcher_unlocked_v1'
export const DEFAULT_LOCAL_PASSCODE = 'URDO-RF-2026-001'

export function getResearcherPasscode(): string {
  return (
    process.env.NEXT_PUBLIC_RESEARCHER_PASSCODE?.trim() ||
    DEFAULT_LOCAL_PASSCODE
  )
}

export function verifyResearcherPasscode(candidate: string): boolean {
  return candidate.trim() === getResearcherPasscode()
}

interface PersistedResearchSession {
  sessionMode: SessionMode
  participantCode: string | null
  sectionCode: string | null
  consentedAt: string | null
  studyStep: StudyStep
  roundsPlayed: number
}

function createSessionId(): string {
  return `sess-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

function loadPersistedSession(): PersistedResearchSession {
  if (typeof window === 'undefined') {
    return {
      sessionMode: 'unset',
      participantCode: null,
      sectionCode: null,
      consentedAt: null,
      studyStep: 'consent',
      roundsPlayed: 0,
    }
  }
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY)
    if (!raw) {
      return {
        sessionMode: 'unset',
        participantCode: null,
        sectionCode: null,
        consentedAt: null,
        studyStep: 'consent',
        roundsPlayed: 0,
      }
    }
    const parsed = JSON.parse(raw) as Partial<PersistedResearchSession>
    return {
      sessionMode:
        parsed.sessionMode === 'research' || parsed.sessionMode === 'demo'
          ? parsed.sessionMode
          : 'unset',
      participantCode:
        typeof parsed.participantCode === 'string'
          ? parsed.participantCode
          : null,
      sectionCode:
        typeof parsed.sectionCode === 'string' ? parsed.sectionCode : null,
      consentedAt:
        typeof parsed.consentedAt === 'string' ? parsed.consentedAt : null,
      studyStep:
        parsed.studyStep === 'pre-test' ||
        parsed.studyStep === 'play' ||
        parsed.studyStep === 'post-test' ||
        parsed.studyStep === 'survey' ||
        parsed.studyStep === 'complete'
          ? parsed.studyStep
          : 'consent',
      roundsPlayed:
        typeof parsed.roundsPlayed === 'number' ? parsed.roundsPlayed : 0,
    }
  } catch {
    return {
      sessionMode: 'unset',
      participantCode: null,
      sectionCode: null,
      consentedAt: null,
      studyStep: 'consent',
      roundsPlayed: 0,
    }
  }
}

function savePersistedSession(session: PersistedResearchSession): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session))
  } catch {
    // Ignore storage errors
  }
}

function hydrateParticipantArtifacts(participantCode: string | null): {
  preTestRecord: ResearchTestRecord | null
  postTestRecord: ResearchTestRecord | null
  surveyRecord: ResearchSurveyRecord | null
  participantMovesCount: number
} {
  if (!participantCode) {
    return {
      preTestRecord: null,
      postTestRecord: null,
      surveyRecord: null,
      participantMovesCount: 0,
    }
  }
  const queue = loadResearchQueue()
  return {
    preTestRecord:
      queue.tests.find(
        (t) => t.participantCode === participantCode && t.testType === 'pre'
      ) ?? null,
    postTestRecord:
      queue.tests.find(
        (t) => t.participantCode === participantCode && t.testType === 'post'
      ) ?? null,
    surveyRecord:
      queue.surveys.find((s) => s.participantCode === participantCode) ?? null,
    participantMovesCount: queue.moves.filter(
      (m) => m.participantCode === participantCode
    ).length,
  }
}

interface ResearchStore {
  initialized: boolean
  sessionMode: SessionMode
  participantCode: string | null
  sectionCode: string | null
  consentedAt: string | null
  studyStep: StudyStep
  currentSessionId: string
  preTestRecord: ResearchTestRecord | null
  postTestRecord: ResearchTestRecord | null
  surveyRecord: ResearchSurveyRecord | null
  participantMovesCount: number
  roundsPlayed: number
  queueStats: QueueStats
  syncStatus: 'idle' | 'syncing' | 'synced' | 'offline'
  researcherUnlocked: boolean
  errorMessage: string | null

  hydrateSession: () => void
  unlockResearcher: (passcode: string) => boolean
  lockResearcher: () => void
  acceptConsent: (opts: {
    participantCode: string
    sectionCode?: string
    initialStep?: StudyStep
  }) => boolean
  enterDemoMode: () => void
  resetParticipantSession: () => void
  setStudyStep: (step: StudyStep) => void
  rotateGameSession: () => string
  recordMoveTelemetry: (opts: {
    mode: ResearchMode
    chapter: ChapterId | null
    cardId: string
    chosenSlot: number
    trueSlot: number
    isCorrect: boolean
    responseTimeMs: number
  }) => void
  incrementRoundsPlayed: () => void
  submitTest: (opts: {
    testType: 'pre' | 'post'
    answers: Record<string, number>
    durationSec: number
  }) => ResearchTestRecord | null
  submitSurvey: (opts: {
    responses: Record<string, LikertScore>
  }) => ResearchSurveyRecord | null
  flushQueue: () => Promise<void>
  refreshQueueStats: () => void
  clearError: () => void
}

const DEFAULT_QUEUE_STATS: QueueStats = {
  totalParticipants: 0,
  totalMoves: 0,
  totalTests: 0,
  totalSurveys: 0,
  pendingCount: 0,
  syncedCount: 0,
  lastSyncedAt: null,
}

let onlineListenerRegistered = false

export const useResearchStore = create<ResearchStore>((set, get) => ({
  initialized: false,
  sessionMode: 'unset',
  participantCode: null,
  sectionCode: null,
  consentedAt: null,
  studyStep: 'consent',
  currentSessionId: 'sess-init',
  preTestRecord: null,
  postTestRecord: null,
  surveyRecord: null,
  participantMovesCount: 0,
  roundsPlayed: 0,
  queueStats: DEFAULT_QUEUE_STATS,
  syncStatus: 'idle',
  researcherUnlocked: false,
  errorMessage: null,

  hydrateSession: () => {
    const persisted = loadPersistedSession()
    const artifacts = hydrateParticipantArtifacts(persisted.participantCode)
    const stats = getQueueStats()
    let unlocked = false
    if (typeof window !== 'undefined') {
      try {
        unlocked = window.sessionStorage.getItem(RESEARCHER_UNLOCK_KEY) === '1'
      } catch {
        unlocked = false
      }
    }

    let derivedStep: StudyStep = persisted.studyStep
    if (persisted.sessionMode === 'research' && persisted.participantCode) {
      if (artifacts.surveyRecord) derivedStep = 'complete'
      else if (artifacts.postTestRecord && derivedStep === 'consent') derivedStep = 'survey'
      else if (artifacts.preTestRecord && derivedStep === 'consent') derivedStep = 'play'
    }

    set({
      initialized: true,
      sessionMode: persisted.sessionMode,
      participantCode: persisted.participantCode,
      sectionCode: persisted.sectionCode,
      consentedAt: persisted.consentedAt,
      studyStep: derivedStep,
      currentSessionId: createSessionId(),
      roundsPlayed: persisted.roundsPlayed,
      queueStats: stats,
      researcherUnlocked: unlocked,
      ...artifacts,
    })

    if (typeof window !== 'undefined' && !onlineListenerRegistered) {
      onlineListenerRegistered = true
      window.addEventListener('online', () => {
        void get().flushQueue()
      })
    }

    void get().flushQueue()
  },

  unlockResearcher: (passcode) => {
    if (!verifyResearcherPasscode(passcode)) {
      return false
    }
    if (typeof window !== 'undefined') {
      try {
        window.sessionStorage.setItem(RESEARCHER_UNLOCK_KEY, '1')
      } catch {
        // Ignore storage error
      }
    }
    set({ researcherUnlocked: true })
    return true
  },

  lockResearcher: () => {
    if (typeof window !== 'undefined') {
      try {
        window.sessionStorage.removeItem(RESEARCHER_UNLOCK_KEY)
      } catch {
        // Ignore storage error
      }
    }
    set({ researcherUnlocked: false })
  },

  acceptConsent: ({ participantCode, sectionCode, initialStep }) => {
    const normalizedCode = normalizeResearchCode(participantCode)
    if (!isValidAnonymousParticipantCode(normalizedCode)) {
      set({
        errorMessage:
          'Enter a valid anonymous Participant Code (2–32 letters, numbers, dashes, or underscores; never an email or full name).',
      })
      return false
    }

    const normalizedSection = sectionCode?.trim()
      ? normalizeResearchCode(sectionCode)
      : null

    const participant = logParticipantConsent({
      participantCode: normalizedCode,
      sectionCode: normalizedSection,
    })
    const artifacts = hydrateParticipantArtifacts(normalizedCode)

    let nextStep: StudyStep = initialStep ?? 'pre-test'
    if (!initialStep) {
      if (artifacts.surveyRecord) nextStep = 'complete'
      else if (artifacts.postTestRecord) nextStep = 'survey'
      else if (artifacts.preTestRecord) nextStep = 'play'
    }

    savePersistedSession({
      sessionMode: 'research',
      participantCode: normalizedCode,
      sectionCode: participant.sectionCode,
      consentedAt: participant.consentedAt,
      studyStep: nextStep,
      roundsPlayed: 0,
    })

    set({
      initialized: true,
      sessionMode: 'research',
      participantCode: normalizedCode,
      sectionCode: participant.sectionCode,
      consentedAt: participant.consentedAt,
      studyStep: nextStep,
      currentSessionId: createSessionId(),
      roundsPlayed: 0,
      queueStats: getQueueStats(),
      errorMessage: null,
      ...artifacts,
    })

    void get().flushQueue()
    return true
  },

  enterDemoMode: () => {
    savePersistedSession({
      sessionMode: 'demo',
      participantCode: null,
      sectionCode: null,
      consentedAt: null,
      studyStep: 'play',
      roundsPlayed: 0,
    })
    set({
      initialized: true,
      sessionMode: 'demo',
      participantCode: null,
      sectionCode: null,
      consentedAt: null,
      studyStep: 'play',
      preTestRecord: null,
      postTestRecord: null,
      surveyRecord: null,
      participantMovesCount: 0,
      roundsPlayed: 0,
      errorMessage: null,
    })
  },

  resetParticipantSession: () => {
    savePersistedSession({
      sessionMode: 'unset',
      participantCode: null,
      sectionCode: null,
      consentedAt: null,
      studyStep: 'consent',
      roundsPlayed: 0,
    })
    set({
      sessionMode: 'unset',
      participantCode: null,
      sectionCode: null,
      consentedAt: null,
      studyStep: 'consent',
      preTestRecord: null,
      postTestRecord: null,
      surveyRecord: null,
      participantMovesCount: 0,
      roundsPlayed: 0,
      errorMessage: null,
    })
  },

  setStudyStep: (studyStep) => {
    const s = get()
    savePersistedSession({
      sessionMode: s.sessionMode,
      participantCode: s.participantCode,
      sectionCode: s.sectionCode,
      consentedAt: s.consentedAt,
      studyStep,
      roundsPlayed: s.roundsPlayed,
    })
    set({ studyStep })
  },

  rotateGameSession: () => {
    const nextId = createSessionId()
    set({ currentSessionId: nextId })
    return nextId
  },

  recordMoveTelemetry: ({
    mode,
    chapter,
    cardId,
    chosenSlot,
    trueSlot,
    isCorrect,
    responseTimeMs,
  }) => {
    const s = get()
    if (s.sessionMode !== 'research' || !s.participantCode) {
      return
    }

    logMoveTelemetry({
      participantCode: s.participantCode,
      sectionCode: s.sectionCode,
      sessionId: s.currentSessionId,
      mode,
      chapter,
      cardId,
      chosenSlot,
      trueSlot,
      isCorrect,
      responseTimeMs,
    })

    set((prev) => ({
      participantMovesCount: prev.participantMovesCount + 1,
      queueStats: getQueueStats(),
    }))

    void get().flushQueue()
  },

  incrementRoundsPlayed: () => {
    const s = get()
    if (s.sessionMode !== 'research') return
    const nextRounds = s.roundsPlayed + 1
    savePersistedSession({
      sessionMode: s.sessionMode,
      participantCode: s.participantCode,
      sectionCode: s.sectionCode,
      consentedAt: s.consentedAt,
      studyStep: s.studyStep,
      roundsPlayed: nextRounds,
    })
    set({ roundsPlayed: nextRounds })
  },

  submitTest: ({ testType, answers, durationSec }) => {
    const s = get()
    if (!s.participantCode) {
      set({ errorMessage: 'An active Participant Code is required to record test results.' })
      return null
    }

    const items = (
      testType === 'pre' ? testsPayload.preTest : testsPayload.postTest
    ) as readonly AssessmentItem[]

    const evaluation = evaluateTestItems(items, answers)
    const record = logTestSubmission({
      participantCode: s.participantCode,
      sectionCode: s.sectionCode,
      testType,
      score: evaluation.score,
      totalItems: evaluation.totalItems,
      answers,
      durationSec,
    })

    const nextStep: StudyStep = testType === 'pre' ? 'play' : 'survey'
    savePersistedSession({
      sessionMode: s.sessionMode,
      participantCode: s.participantCode,
      sectionCode: s.sectionCode,
      consentedAt: s.consentedAt,
      studyStep: nextStep,
      roundsPlayed: s.roundsPlayed,
    })

    set({
      preTestRecord: testType === 'pre' ? record : s.preTestRecord,
      postTestRecord: testType === 'post' ? record : s.postTestRecord,
      studyStep: nextStep,
      queueStats: getQueueStats(),
      errorMessage: null,
    })

    void get().flushQueue()
    return record
  },

  submitSurvey: ({ responses }) => {
    const s = get()
    if (!s.participantCode) {
      set({ errorMessage: 'An active Participant Code is required to submit the survey.' })
      return null
    }

    const susScore = computeSusScore(responses)
    const cuiMean = computeCuiMean(responses)
    if (susScore === null || cuiMean === null) {
      set({ errorMessage: 'Please answer every SUS and Continuance Intention item.' })
      return null
    }

    const record = logSurveySubmission({
      participantCode: s.participantCode,
      sectionCode: s.sectionCode,
      susScore,
      cuiMean,
      responses,
    })

    savePersistedSession({
      sessionMode: s.sessionMode,
      participantCode: s.participantCode,
      sectionCode: s.sectionCode,
      consentedAt: s.consentedAt,
      studyStep: 'complete',
      roundsPlayed: s.roundsPlayed,
    })

    set({
      surveyRecord: record,
      studyStep: 'complete',
      queueStats: getQueueStats(),
      errorMessage: null,
    })

    void get().flushQueue()
    return record
  },

  flushQueue: async () => {
    set({ syncStatus: 'syncing' })
    const result = await flushResearchQueue()
    set({
      queueStats: getQueueStats(),
      syncStatus: result.pendingCount === 0 && result.online ? 'synced' : result.online ? 'idle' : 'offline',
    })
  },

  refreshQueueStats: () => set({ queueStats: getQueueStats() }),
  clearError: () => set({ errorMessage: null }),
}))
