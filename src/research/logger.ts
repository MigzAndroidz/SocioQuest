import type { SupabaseClient } from '@supabase/supabase-js'
import type { ChapterId } from '../engine'
import type { LeaderboardEntry, LeaderboardMode } from '../state/leaderboardStore'
import { getSupabaseClient, isSupabaseConfigured } from '../transport'
import type { LikertScore } from './instruments'

export type ResearchMode = LeaderboardMode

export interface StorageLike {
  getItem: (key: string) => string | null
  setItem: (key: string, value: string) => void
  removeItem?: (key: string) => void
}

export interface ResearchParticipantRecord {
  participantCode: string
  sectionCode: string | null
  consentedAt: string
  synced: boolean
}

export interface ResearchMoveRecord {
  id: string
  participantCode: string
  sectionCode: string | null
  sessionId: string
  mode: ResearchMode
  chapter: ChapterId | null
  cardId: string
  chosenSlot: number
  trueSlot: number
  isCorrect: boolean
  responseTimeMs: number
  timestamp: string
  synced: boolean
}

export interface ResearchTestRecord {
  id: string
  participantCode: string
  sectionCode: string | null
  testType: 'pre' | 'post'
  score: number
  totalItems: number
  percentagePct: number
  answers: Record<string, number>
  durationSec: number
  timestamp: string
  synced: boolean
}

export interface ResearchSurveyRecord {
  id: string
  participantCode: string
  sectionCode: string | null
  susScore: number
  cuiMean: number
  responses: Record<string, LikertScore>
  timestamp: string
  synced: boolean
}

export interface ResearchQueueState {
  participants: ResearchParticipantRecord[]
  moves: ResearchMoveRecord[]
  tests: ResearchTestRecord[]
  surveys: ResearchSurveyRecord[]
  lastSyncedAt: string | null
}

export interface QueueStats {
  totalParticipants: number
  totalMoves: number
  totalTests: number
  totalSurveys: number
  pendingCount: number
  syncedCount: number
  lastSyncedAt: string | null
}

export const RESEARCH_QUEUE_STORAGE_KEY = 'socioquest_research_queue_v1'

export function emptyResearchQueue(): ResearchQueueState {
  return {
    participants: [],
    moves: [],
    tests: [],
    surveys: [],
    lastSyncedAt: null,
  }
}

function resolveStorage(override?: StorageLike | null): StorageLike | null {
  if (override) return override
  if (typeof window !== 'undefined') {
    try {
      return window.localStorage
    } catch {
      return null
    }
  }
  if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis) {
    try {
      const candidate = (globalThis as { localStorage?: StorageLike }).localStorage
      if (candidate && typeof candidate.getItem === 'function') {
        return candidate
      }
    } catch {
      return null
    }
  }
  return null
}

function generateRecordId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

/**
 * Loads the persisted offline research telemetry queue from localStorage.
 */
export function loadResearchQueue(storageOverride?: StorageLike | null): ResearchQueueState {
  const storage = resolveStorage(storageOverride)
  if (!storage) return emptyResearchQueue()

  try {
    const raw = storage.getItem(RESEARCH_QUEUE_STORAGE_KEY)
    if (!raw) return emptyResearchQueue()
    const parsed = JSON.parse(raw) as Partial<ResearchQueueState>
    return {
      participants: Array.isArray(parsed.participants) ? parsed.participants : [],
      moves: Array.isArray(parsed.moves) ? parsed.moves : [],
      tests: Array.isArray(parsed.tests) ? parsed.tests : [],
      surveys: Array.isArray(parsed.surveys) ? parsed.surveys : [],
      lastSyncedAt: typeof parsed.lastSyncedAt === 'string' ? parsed.lastSyncedAt : null,
    }
  } catch {
    return emptyResearchQueue()
  }
}

/**
 * Persists the offline research queue to localStorage cleanly.
 */
export function saveResearchQueue(
  queue: ResearchQueueState,
  storageOverride?: StorageLike | null
): void {
  const storage = resolveStorage(storageOverride)
  if (!storage) return
  try {
    storage.setItem(RESEARCH_QUEUE_STORAGE_KEY, JSON.stringify(queue))
  } catch {
    // Ignore storage quota warnings on constrained devices
  }
}

/**
 * Computes offline pending/synced queue statistics for researcher visibility.
 */
export function getQueueStats(queue: ResearchQueueState = loadResearchQueue()): QueueStats {
  const pendingCount =
    queue.participants.filter((r) => !r.synced).length +
    queue.moves.filter((r) => !r.synced).length +
    queue.tests.filter((r) => !r.synced).length +
    queue.surveys.filter((r) => !r.synced).length

  const syncedCount =
    queue.participants.filter((r) => r.synced).length +
    queue.moves.filter((r) => r.synced).length +
    queue.tests.filter((r) => r.synced).length +
    queue.surveys.filter((r) => r.synced).length

  return {
    totalParticipants: queue.participants.length,
    totalMoves: queue.moves.length,
    totalTests: queue.tests.length,
    totalSurveys: queue.surveys.length,
    pendingCount,
    syncedCount,
    lastSyncedAt: queue.lastSyncedAt,
  }
}

export function clearResearchQueue(storageOverride?: StorageLike | null): void {
  saveResearchQueue(emptyResearchQueue(), storageOverride)
}

/**
 * Queues an anonymous participant consent record (zero PII).
 */
export function logParticipantConsent(
  input: {
    participantCode: string
    sectionCode?: string | null
    consentedAt?: string
  },
  storageOverride?: StorageLike | null
): ResearchParticipantRecord {
  const queue = loadResearchQueue(storageOverride)
  const existingIdx = queue.participants.findIndex(
    (p) => p.participantCode === input.participantCode
  )

  const record: ResearchParticipantRecord = {
    participantCode: input.participantCode,
    sectionCode: input.sectionCode?.trim() || null,
    consentedAt: input.consentedAt ?? new Date().toISOString(),
    synced: false,
  }

  const nextParticipants =
    existingIdx >= 0
      ? queue.participants.map((p, idx) =>
          idx === existingIdx
            ? { ...p, sectionCode: record.sectionCode ?? p.sectionCode }
            : p
        )
      : [...queue.participants, record]

  saveResearchQueue({ ...queue, participants: nextParticipants }, storageOverride)
  return existingIdx >= 0 ? nextParticipants[existingIdx] : record
}

/**
 * Queues a granular per-move telemetry placement event offline-first.
 */
export function logMoveTelemetry(
  input: {
    participantCode: string
    sectionCode?: string | null
    sessionId: string
    mode: ResearchMode
    chapter: ChapterId | null
    cardId: string
    chosenSlot: number
    trueSlot: number
    isCorrect: boolean
    responseTimeMs: number
    timestamp?: string
  },
  storageOverride?: StorageLike | null
): ResearchMoveRecord {
  const queue = loadResearchQueue(storageOverride)
  const record: ResearchMoveRecord = {
    id: generateRecordId('mv'),
    participantCode: input.participantCode,
    sectionCode: input.sectionCode?.trim() || null,
    sessionId: input.sessionId,
    mode: input.mode,
    chapter: input.chapter,
    cardId: input.cardId,
    chosenSlot: input.chosenSlot,
    trueSlot: input.trueSlot,
    isCorrect: input.isCorrect,
    responseTimeMs: Math.max(0, Math.round(input.responseTimeMs)),
    timestamp: input.timestamp ?? new Date().toISOString(),
    synced: false,
  }

  saveResearchQueue(
    { ...queue, moves: [...queue.moves, record] },
    storageOverride
  )
  return record
}

/**
 * Queues a completed 10-item Pre-Test or Post-Test record offline-first.
 */
export function logTestSubmission(
  input: {
    participantCode: string
    sectionCode?: string | null
    testType: 'pre' | 'post'
    score: number
    totalItems: number
    answers: Record<string, number>
    durationSec: number
    timestamp?: string
  },
  storageOverride?: StorageLike | null
): ResearchTestRecord {
  const queue = loadResearchQueue(storageOverride)
  const percentagePct =
    input.totalItems > 0 ? Math.round((input.score / input.totalItems) * 100) : 0

  const record: ResearchTestRecord = {
    id: generateRecordId(`tst-${input.testType}`),
    participantCode: input.participantCode,
    sectionCode: input.sectionCode?.trim() || null,
    testType: input.testType,
    score: input.score,
    totalItems: input.totalItems,
    percentagePct,
    answers: { ...input.answers },
    durationSec: Math.max(0, Math.round(input.durationSec)),
    timestamp: input.timestamp ?? new Date().toISOString(),
    synced: false,
  }

  const withoutDup = queue.tests.filter(
    (t) =>
      !(
        t.participantCode === input.participantCode &&
        t.testType === input.testType
      )
  )

  saveResearchQueue(
    { ...queue, tests: [...withoutDup, record] },
    storageOverride
  )
  return record
}

/**
 * Queues a completed SUS + Continuance Usage Intention survey record offline-first.
 */
export function logSurveySubmission(
  input: {
    participantCode: string
    sectionCode?: string | null
    susScore: number
    cuiMean: number
    responses: Record<string, LikertScore>
    timestamp?: string
  },
  storageOverride?: StorageLike | null
): ResearchSurveyRecord {
  const queue = loadResearchQueue(storageOverride)
  const record: ResearchSurveyRecord = {
    id: generateRecordId('srv'),
    participantCode: input.participantCode,
    sectionCode: input.sectionCode?.trim() || null,
    susScore: input.susScore,
    cuiMean: input.cuiMean,
    responses: { ...input.responses },
    timestamp: input.timestamp ?? new Date().toISOString(),
    synced: false,
  }

  const withoutDup = queue.surveys.filter(
    (s) => s.participantCode !== input.participantCode
  )

  saveResearchQueue(
    { ...queue, surveys: [...withoutDup, record] },
    storageOverride
  )
  return record
}

export interface FlushResult {
  online: boolean
  flushedCount: number
  pendingCount: number
  error: string | null
}

function isDuplicateOrConflictError(err: { code?: string; message?: string } | null): boolean {
  if (!err) return false
  return err.code === '23505' || err.message?.includes('duplicate key') === true
}

/**
 * Flushes unsynced local telemetry records to Supabase when configured and online.
 * Uses insert + ignoreDuplicates/23505 handling to comply with pilot INSERT RLS rules.
 */
export async function flushResearchQueue(options?: {
  clientOverride?: SupabaseClient | null
  storageOverride?: StorageLike | null
}): Promise<FlushResult> {
  const queue = loadResearchQueue(options?.storageOverride)
  const initialStats = getQueueStats(queue)

  if (initialStats.pendingCount === 0) {
    return {
      online: Boolean(options?.clientOverride ?? isSupabaseConfigured()),
      flushedCount: 0,
      pendingCount: 0,
      error: null,
    }
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      online: false,
      flushedCount: 0,
      pendingCount: initialStats.pendingCount,
      error: 'Browser is currently offline.',
    }
  }

  const client = options?.clientOverride ?? getSupabaseClient()
  if (!client) {
    return {
      online: false,
      flushedCount: 0,
      pendingCount: initialStats.pendingCount,
      error: null,
    }
  }

  let flushedCount = 0
  let lastError: string | null = null

  const nextParticipants = [...queue.participants]
  for (let i = 0; i < nextParticipants.length; i += 1) {
    const item = nextParticipants[i]
    if (item.synced) continue
    try {
      const { error } = await client.from('research_participants').insert({
        participant_code: item.participantCode,
        section_code: item.sectionCode,
        consented_at: item.consentedAt,
      })
      if (!error || isDuplicateOrConflictError(error)) {
        nextParticipants[i] = { ...item, synced: true }
        flushedCount += 1
      } else {
        lastError = error.message
      }
    } catch (err) {
      lastError = err instanceof Error ? err.message : 'Network error syncing participant.'
    }
  }

  const nextMoves = [...queue.moves]
  const unsyncedMoveIndices: number[] = []
  nextMoves.forEach((m, idx) => {
    if (!m.synced) unsyncedMoveIndices.push(idx)
  })
  if (unsyncedMoveIndices.length > 0) {
    try {
      const payload = unsyncedMoveIndices.map((idx) => {
        const m = nextMoves[idx]
        return {
          participant_code: m.participantCode,
          section_code: m.sectionCode,
          session_id: m.sessionId,
          mode: m.mode,
          chapter: m.chapter,
          card_id: m.cardId,
          chosen_slot: m.chosenSlot,
          inserted_slot: m.trueSlot,
          is_correct: m.isCorrect,
          response_time_ms: m.responseTimeMs,
          created_at: m.timestamp,
        }
      })
      const { error } = await client.from('research_moves').insert(payload)
      if (!error) {
        for (const idx of unsyncedMoveIndices) {
          nextMoves[idx] = { ...nextMoves[idx], synced: true }
          flushedCount += 1
        }
      } else {
        lastError = error.message
      }
    } catch (err) {
      lastError = err instanceof Error ? err.message : 'Network error syncing moves.'
    }
  }

  const nextTests = [...queue.tests]
  for (let i = 0; i < nextTests.length; i += 1) {
    const t = nextTests[i]
    if (t.synced) continue
    try {
      const { error } = await client.from('research_tests').insert({
        participant_code: t.participantCode,
        section_code: t.sectionCode,
        test_type: t.testType,
        score: t.score,
        total_items: t.totalItems,
        answers_json: t.answers,
        duration_sec: t.durationSec,
        created_at: t.timestamp,
      })
      if (!error || isDuplicateOrConflictError(error)) {
        nextTests[i] = { ...t, synced: true }
        flushedCount += 1
      } else {
        lastError = error.message
      }
    } catch (err) {
      lastError = err instanceof Error ? err.message : 'Network error syncing test.'
    }
  }

  const nextSurveys = [...queue.surveys]
  for (let i = 0; i < nextSurveys.length; i += 1) {
    const s = nextSurveys[i]
    if (s.synced) continue
    try {
      const { error } = await client.from('research_surveys').insert({
        participant_code: s.participantCode,
        section_code: s.sectionCode,
        sus_score: s.susScore,
        cui_mean: s.cuiMean,
        responses_json: s.responses,
        created_at: s.timestamp,
      })
      if (!error || isDuplicateOrConflictError(error)) {
        nextSurveys[i] = { ...s, synced: true }
        flushedCount += 1
      } else {
        lastError = error.message
      }
    } catch (err) {
      lastError = err instanceof Error ? err.message : 'Network error syncing survey.'
    }
  }

  const nextQueue: ResearchQueueState = {
    participants: nextParticipants,
    moves: nextMoves,
    tests: nextTests,
    surveys: nextSurveys,
    lastSyncedAt: flushedCount > 0 ? new Date().toISOString() : queue.lastSyncedAt,
  }
  saveResearchQueue(nextQueue, options?.storageOverride)

  return {
    online: true,
    flushedCount,
    pendingCount: getQueueStats(nextQueue).pendingCount,
    error: lastError,
  }
}

export interface CombinedResearchDataset {
  participants: ResearchParticipantRecord[]
  moves: ResearchMoveRecord[]
  tests: ResearchTestRecord[]
  surveys: ResearchSurveyRecord[]
  leaderboard: LeaderboardEntry[]
  source: 'local' | 'hybrid-supabase'
}

/**
 * Fetches and merges local offline records with remote Supabase tables for /researcher export.
 */
export async function fetchCombinedResearchDataset(
  localLeaderboard: readonly LeaderboardEntry[]
): Promise<CombinedResearchDataset> {
  const local = loadResearchQueue()
  const client = getSupabaseClient()

  if (!client || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
    return {
      participants: local.participants,
      moves: local.moves,
      tests: local.tests,
      surveys: local.surveys,
      leaderboard: [...localLeaderboard],
      source: 'local',
    }
  }

  try {
    const [pRes, mRes, tRes, sRes, lRes] = await Promise.all([
      client
        .from('research_participants')
        .select('participant_code, section_code, consented_at')
        .order('consented_at', { ascending: true }),
      client
        .from('research_moves')
        .select(
          'id, participant_code, section_code, session_id, mode, chapter, card_id, chosen_slot, inserted_slot, is_correct, response_time_ms, created_at'
        )
        .order('created_at', { ascending: true })
        .limit(5000),
      client
        .from('research_tests')
        .select(
          'id, participant_code, section_code, test_type, score, total_items, answers_json, duration_sec, created_at'
        )
        .order('created_at', { ascending: true }),
      client
        .from('research_surveys')
        .select(
          'id, participant_code, section_code, sus_score, cui_mean, responses_json, created_at'
        )
        .order('created_at', { ascending: true }),
      client
        .from('leaderboard_entries')
        .select(
          'id, participant_code, section_code, nickname, mode, chapter, score, max_score, accuracy_pct, total_time_ms, date_key, created_at'
        )
        .order('created_at', { ascending: true })
        .limit(1000),
    ])

    const participantsMap = new Map<string, ResearchParticipantRecord>()
    for (const p of local.participants) {
      participantsMap.set(p.participantCode, p)
    }
    if (!pRes.error && pRes.data) {
      for (const row of pRes.data as Array<{
        participant_code: string
        section_code: string | null
        consented_at: string
      }>) {
        if (!participantsMap.has(row.participant_code)) {
          participantsMap.set(row.participant_code, {
            participantCode: row.participant_code,
            sectionCode: row.section_code,
            consentedAt: row.consented_at,
            synced: true,
          })
        }
      }
    }

    const moveSeen = new Set<string>()
    const moves: ResearchMoveRecord[] = []
    const addMove = (m: ResearchMoveRecord) => {
      const key = `${m.participantCode}|${m.sessionId}|${m.cardId}|${m.timestamp}`
      if (moveSeen.has(key)) return
      moveSeen.add(key)
      moves.push(m)
    }
    if (!mRes.error && mRes.data) {
      for (const row of mRes.data as Array<{
        id: string
        participant_code: string
        section_code: string | null
        session_id: string
        mode: ResearchMode
        chapter: ChapterId | null
        card_id: string
        chosen_slot: number
        inserted_slot: number
        is_correct: boolean
        response_time_ms: number
        created_at: string
      }>) {
        addMove({
          id: row.id,
          participantCode: row.participant_code,
          sectionCode: row.section_code,
          sessionId: row.session_id,
          mode: row.mode,
          chapter: row.chapter,
          cardId: row.card_id,
          chosenSlot: row.chosen_slot,
          trueSlot: row.inserted_slot,
          isCorrect: row.is_correct,
          responseTimeMs: row.response_time_ms,
          timestamp: row.created_at,
          synced: true,
        })
      }
    }
    for (const m of local.moves) addMove(m)

    const testsMap = new Map<string, ResearchTestRecord>()
    for (const t of local.tests) {
      testsMap.set(`${t.participantCode}|${t.testType}`, t)
    }
    if (!tRes.error && tRes.data) {
      for (const row of tRes.data as Array<{
        id: string
        participant_code: string
        section_code: string | null
        test_type: 'pre' | 'post'
        score: number
        total_items: number
        answers_json: Record<string, number>
        duration_sec: number
        created_at: string
      }>) {
        const key = `${row.participant_code}|${row.test_type}`
        if (!testsMap.has(key)) {
          testsMap.set(key, {
            id: row.id,
            participantCode: row.participant_code,
            sectionCode: row.section_code,
            testType: row.test_type,
            score: row.score,
            totalItems: row.total_items,
            percentagePct:
              row.total_items > 0 ? Math.round((row.score / row.total_items) * 100) : 0,
            answers: row.answers_json ?? {},
            durationSec: row.duration_sec,
            timestamp: row.created_at,
            synced: true,
          })
        }
      }
    }

    const surveysMap = new Map<string, ResearchSurveyRecord>()
    for (const s of local.surveys) {
      surveysMap.set(s.participantCode, s)
    }
    if (!sRes.error && sRes.data) {
      for (const row of sRes.data as Array<{
        id: string
        participant_code: string
        section_code: string | null
        sus_score: number
        cui_mean: number
        responses_json: Record<string, LikertScore>
        created_at: string
      }>) {
        if (!surveysMap.has(row.participant_code)) {
          surveysMap.set(row.participant_code, {
            id: row.id,
            participantCode: row.participant_code,
            sectionCode: row.section_code,
            susScore: Number(row.sus_score),
            cuiMean: Number(row.cui_mean),
            responses: row.responses_json ?? {},
            timestamp: row.created_at,
            synced: true,
          })
        }
      }
    }

    const remoteLeaderboard: LeaderboardEntry[] =
      !lRes.error && lRes.data
        ? (
            lRes.data as Array<{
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
            }>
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
        : []

    const lbSeen = new Set(remoteLeaderboard.map((r) => r.id))
    const mergedLeaderboard = [
      ...remoteLeaderboard,
      ...localLeaderboard.filter((l) => !lbSeen.has(l.id)),
    ]

    return {
      participants: Array.from(participantsMap.values()),
      moves,
      tests: Array.from(testsMap.values()),
      surveys: Array.from(surveysMap.values()),
      leaderboard: mergedLeaderboard,
      source: 'hybrid-supabase',
    }
  } catch {
    return {
      participants: local.participants,
      moves: local.moves,
      tests: local.tests,
      surveys: local.surveys,
      leaderboard: [...localLeaderboard],
      source: 'local',
    }
  }
}
