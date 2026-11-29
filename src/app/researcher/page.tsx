'use client'

import React, { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Activity,
  Award,
  Calendar,
  CheckCircle2,
  CloudOff,
  Compass,
  Download,
  FileSpreadsheet,
  FlaskConical,
  GraduationCap,
  KeyRound,
  Lock,
  Moon,
  RefreshCw,
  ShieldCheck,
  Sun,
  Swords,
  Trash2,
  Users,
} from 'lucide-react'
import {
  buildGradebookRows,
  computeAggregateMetrics,
  downloadCsvFile,
  generateGradebookCsv,
  generateMovesCsv,
  generateSurveysCsv,
  generateTestsCsv,
} from '../../research/export'
import { getSusAcceptabilityTier } from '../../research/instruments'
import {
  clearResearchQueue,
  fetchCombinedResearchDataset,
  getQueueStats,
  type CombinedResearchDataset,
} from '../../research/logger'
import { loadLocalLeaderboard } from '../../state/leaderboardStore'
import { useResearchStore } from '../../state/researchStore'
import { useThemeStore } from '../../state/themeStore'
import { ArchivalBackdrop } from '../../ui/components/ArchivalBackdrop'
import { BrandLogo } from '../../ui/components/BrandLogo'

export default function ResearcherPage() {
  const router = useRouter()
  const { theme, hydrateTheme, toggleTheme } = useThemeStore()
  const {
    researcherUnlocked,
    queueStats,
    unlockResearcher,
    lockResearcher,
    flushQueue,
    refreshQueueStats,
    resetParticipantSession,
    hydrateSession,
  } = useResearchStore()

  const [passcodeInput, setPasscodeInput] = useState('')
  const [authError, setAuthError] = useState<string | null>(null)
  const [loadingData, setLoadingData] = useState(false)
  const [includeDemoInGradebook, setIncludeDemoInGradebook] = useState(false)
  const [confirmClear, setConfirmClear] = useState(false)
  const [activeTab, setActiveTab] = useState<
    'gradebook' | 'tests' | 'surveys' | 'moves'
  >('gradebook')
  const [dataset, setDataset] = useState<CombinedResearchDataset>({
    participants: [],
    moves: [],
    tests: [],
    surveys: [],
    leaderboard: [],
    source: 'local',
  })

  const refreshAllData = useCallback(async () => {
    setLoadingData(true)
    const localLb = loadLocalLeaderboard()
    const combined = await fetchCombinedResearchDataset(localLb)
    setDataset(combined)
    refreshQueueStats()
    setLoadingData(false)
  }, [refreshQueueStats])

  useEffect(() => {
    hydrateTheme()
    hydrateSession()
  }, [hydrateSession, hydrateTheme])

  useEffect(() => {
    if (!researcherUnlocked) return
    let cancelled = false
    void fetchCombinedResearchDataset(loadLocalLeaderboard()).then((combined) => {
      if (!cancelled) {
        setDataset(combined)
        refreshQueueStats()
      }
    })
    return () => {
      cancelled = true
    }
  }, [refreshQueueStats, researcherUnlocked])

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault()
    if (unlockResearcher(passcodeInput)) {
      setAuthError(null)
      setPasscodeInput('')
    } else {
      setAuthError(
        'Incorrect passcode. Check NEXT_PUBLIC_RESEARCHER_PASSCODE (default fallback in .env.example).'
      )
    }
  }

  const handleLock = () => {
    lockResearcher()
  }

  const handleSyncAndRefresh = async () => {
    setLoadingData(true)
    await flushQueue()
    await refreshAllData()
  }

  const handleLaunchFreshStudy = () => {
    resetParticipantSession()
    router.push('/study')
  }

  const handleClearQueue = () => {
    if (!confirmClear) {
      setConfirmClear(true)
      window.setTimeout(() => setConfirmClear(false), 4500)
      return
    }
    clearResearchQueue()
    setConfirmClear(false)
    void refreshAllData()
  }

  const metrics = computeAggregateMetrics(dataset)
  const gradebookRows = buildGradebookRows(dataset.leaderboard, {
    includeDemo: includeDemoInGradebook,
  })
  const stats = getQueueStats()

  return (
    <div className="relative min-h-dvh w-full max-w-full overflow-x-clip">
      <ArchivalBackdrop />

      <div className="relative z-10 flex min-h-dvh flex-col">
        {/* Header */}
        <header className="relative sm:sticky sm:top-0 z-30 border-b border-[var(--sq-border-subtle)] bg-[var(--sq-bg-canvas)]/92 backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-3 py-2 sm:px-6">
            <div className="flex flex-wrap items-center gap-2 sm:gap-3.5">
              <BrandLogo subtitle="Researcher & Gradebook" />

              <nav
                aria-label="Play Modes"
                className="inline-flex flex-wrap items-center rounded-full border border-[var(--sq-border-strong)] bg-[var(--sq-bg-elevated)] p-0.5 shadow-2xs"
              >
                <Link
                  href="/"
                  className="min-h-[38px] inline-flex items-center gap-1 rounded-full px-2.5 sm:px-3 py-1 text-xs font-semibold text-[var(--sq-ink-secondary)] hover:text-[var(--sq-ink-primary)]"
                >
                  <Calendar className="h-3.5 w-3.5 text-[var(--sq-accent-gold)]" />
                  <span>Solo</span>
                </Link>
                <Link
                  href="/vs-ai"
                  className="min-h-[38px] inline-flex items-center gap-1 rounded-full px-2.5 sm:px-3 py-1 text-xs font-semibold text-[var(--sq-ink-secondary)] hover:text-[var(--sq-ink-primary)]"
                >
                  <Swords className="h-3.5 w-3.5 text-[var(--sq-accent-crimson)]" />
                  <span>Vs AI</span>
                </Link>
                <Link
                  href="/multiplayer"
                  className="min-h-[38px] inline-flex items-center gap-1 rounded-full px-2.5 sm:px-3 py-1 text-xs font-semibold text-[var(--sq-ink-secondary)] hover:text-[var(--sq-ink-primary)]"
                >
                  <Users className="h-3.5 w-3.5 text-[var(--sq-accent-gold)]" />
                  <span>Race</span>
                </Link>
                <Link
                  href="/study"
                  className="min-h-[38px] inline-flex items-center gap-1 rounded-full px-2.5 sm:px-3 py-1 text-xs font-semibold text-[var(--sq-ink-secondary)] hover:text-[var(--sq-ink-primary)]"
                >
                  <FlaskConical className="h-3.5 w-3.5 text-[var(--sq-accent-crimson)]" />
                  <span>Study</span>
                </Link>
                <span className="min-h-[38px] inline-flex items-center gap-1 rounded-full bg-[var(--sq-ink-primary)] px-2.5 sm:px-3 py-1 text-xs font-semibold text-[var(--sq-bg-canvas)] shadow-xs">
                  <ShieldCheck className="h-3.5 w-3.5 text-[var(--sq-accent-gold)]" />
                  <span>Researcher</span>
                </span>
              </nav>
            </div>

            <div className="flex items-center gap-1.5">
              {researcherUnlocked && (
                <button
                  type="button"
                  onClick={handleLock}
                  className="min-h-[44px] inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] px-3 py-1 text-xs font-semibold text-[var(--sq-ink-secondary)] hover:border-[var(--sq-accent-crimson)] hover:text-[var(--sq-accent-crimson)]"
                >
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Lock</span>
                </button>
              )}

              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle theme"
                className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] text-[var(--sq-ink-secondary)] shadow-2xs hover:border-[var(--sq-accent-gold)]"
              >
                {theme === 'dark' ? (
                  <Sun className="h-4 w-4 text-[var(--sq-accent-gold)]" />
                ) : (
                  <Moon className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-5 px-3 py-6 sm:px-6">
          {!researcherUnlocked ? (
            /* Passcode Gate */
            <section
              aria-labelledby="researcher-lock-title"
              className="mx-auto my-auto w-full max-w-md rounded-2xl border border-[var(--sq-border-strong)] bg-[var(--sq-bg-surface)] p-6 shadow-[var(--sq-shadow-mystery)]"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--sq-accent-gold)]/15 text-[var(--sq-accent-gold)]">
                  <KeyRound className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.15em] text-[var(--sq-accent-gold)]">
                    URDO-RF-2026-001 Protected Area
                  </p>
                  <h1
                    id="researcher-lock-title"
                    className="font-archival-serif text-lg font-bold text-[var(--sq-ink-primary)]"
                  >
                    Researcher & Instructor Access
                  </h1>
                </div>
              </div>

              <p className="mt-3 text-xs leading-relaxed text-[var(--sq-ink-secondary)]">
                Enter the researcher passcode (`NEXT_PUBLIC_RESEARCHER_PASSCODE`) to view
                aggregate capstone metrics, launch guided study sessions, or export
                anonymous telemetry & gradebook CSVs.
              </p>

              <form onSubmit={handleUnlock} className="mt-4 space-y-3">
                <div>
                  <label
                    htmlFor="researcher-passcode-input"
                    className="block text-[11px] font-bold uppercase tracking-wider text-[var(--sq-ink-muted)]"
                  >
                    Passcode
                  </label>
                  <input
                    id="researcher-passcode-input"
                    type="password"
                    value={passcodeInput}
                    onChange={(e) => {
                      setPasscodeInput(e.target.value)
                      if (authError) setAuthError(null)
                    }}
                    placeholder="Enter researcher passcode"
                    autoComplete="current-password"
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--sq-border-strong)] bg-[var(--sq-bg-canvas)] px-3 py-2 font-mono text-sm text-[var(--sq-ink-primary)] focus:border-[var(--sq-accent-gold)] focus:outline-none"
                  />
                </div>

                {authError && (
                  <p role="alert" className="text-xs font-medium text-[var(--sq-accent-crimson)]">
                    {authError}
                  </p>
                )}

                <button
                  type="submit"
                  className="min-h-[46px] flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--sq-ink-primary)] px-4 py-2.5 text-sm font-semibold text-[var(--sq-bg-canvas)] hover:opacity-90"
                >
                  <ShieldCheck className="h-4 w-4 text-[var(--sq-accent-gold)]" />
                  <span>Unlock Dashboard</span>
                </button>
              </form>
            </section>
          ) : (
            /* Unlocked Dashboard */
            <>
              {/* Guided Full Study Launcher */}
              <section className="rounded-2xl border border-[var(--sq-border-strong)] bg-[var(--sq-bg-surface)] p-5 shadow-[var(--sq-shadow-card)]">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="max-w-2xl">
                    <p className="text-[11px] font-bold uppercase tracking-[0.15em] text-[var(--sq-accent-crimson)]">
                      Guided Study Protocol · RA 10173 Anonymous
                    </p>
                    <h1 className="mt-0.5 font-archival-serif text-lg sm:text-xl font-bold text-[var(--sq-ink-primary)]">
                      Full Study Flow Launcher (Consent → Pre-Test → Play → Post-Test → Survey)
                    </h1>
                    <p className="mt-1 text-xs text-[var(--sq-ink-secondary)]">
                      Launches the end-to-end classroom protocol using only anonymous Participant
                      and Section codes. Zero names, emails, or student IDs are collected.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href="/study"
                      className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-[var(--sq-border-strong)] bg-[var(--sq-bg-canvas)] px-4 py-2 text-xs font-semibold text-[var(--sq-ink-primary)] hover:border-[var(--sq-accent-gold)]"
                    >
                      <Compass className="h-4 w-4 text-[var(--sq-accent-gold)]" />
                      <span>Open /study</span>
                    </Link>
                    <button
                      type="button"
                      onClick={handleLaunchFreshStudy}
                      className="min-h-[44px] inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--sq-accent-crimson)] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:opacity-90"
                    >
                      <FlaskConical className="h-4 w-4" />
                      <span>Start Fresh Participant Flow</span>
                    </button>
                  </div>
                </div>
              </section>

              {/* Aggregate Metrics + Offline Queue Status */}
              <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <div className="rounded-2xl border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] p-4">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--sq-ink-muted)]">
                    Participants
                  </p>
                  <p className="mt-1 text-2xl font-bold text-[var(--sq-ink-primary)]">
                    {metrics.totalParticipants}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[var(--sq-ink-secondary)]">
                    {metrics.totalMoves} total moves (
                    {metrics.overallMoveAccuracyPct !== null
                      ? `${metrics.overallMoveAccuracyPct}% acc`
                      : 'no moves'}
                    )
                  </p>
                </div>

                <div className="rounded-2xl border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] p-4">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--sq-ink-muted)]">
                    Pre vs. Post Mean
                  </p>
                  <p className="mt-1 text-2xl font-bold text-[var(--sq-ink-primary)]">
                    {metrics.preMeanScore !== null ? metrics.preMeanScore.toFixed(1) : '—'}{' '}
                    <span className="text-sm font-normal text-[var(--sq-ink-muted)]">→</span>{' '}
                    <span className="text-[var(--sq-accent-emerald)]">
                      {metrics.postMeanScore !== null ? metrics.postMeanScore.toFixed(1) : '—'}
                    </span>
                  </p>
                  <p className="mt-0.5 text-[11px] text-[var(--sq-ink-secondary)]">
                    Mean Gain:{' '}
                    <strong>
                      {metrics.meanScoreGain !== null
                        ? `${metrics.meanScoreGain >= 0 ? '+' : ''}${metrics.meanScoreGain} pts`
                        : 'pending paired'}
                    </strong>{' '}
                    ({metrics.pairedTestCount} paired)
                  </p>
                </div>

                <div className="rounded-2xl border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] p-4">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--sq-ink-muted)]">
                    Mean SUS Score
                  </p>
                  <p className="mt-1 text-2xl font-bold text-[var(--sq-ink-primary)]">
                    {metrics.meanSusScore !== null ? metrics.meanSusScore.toFixed(1) : '—'}
                    <span className="text-xs font-normal text-[var(--sq-ink-muted)]"> /100</span>
                  </p>
                  <p className="mt-0.5 text-[11px] text-[var(--sq-accent-gold)] font-semibold">
                    {metrics.meanSusScore !== null
                      ? getSusAcceptabilityTier(metrics.meanSusScore)
                      : `${metrics.surveyCount} surveys`}
                  </p>
                </div>

                <div className="rounded-2xl border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] p-4">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--sq-ink-muted)]">
                    Mean Continuance (CUI)
                  </p>
                  <p className="mt-1 text-2xl font-bold text-[var(--sq-ink-primary)]">
                    {metrics.meanCuiScore !== null ? metrics.meanCuiScore.toFixed(2) : '—'}
                    <span className="text-xs font-normal text-[var(--sq-ink-muted)]"> /5.00</span>
                  </p>
                  <p className="mt-0.5 text-[11px] text-[var(--sq-ink-secondary)]">
                    {metrics.surveyCount} completed responses
                  </p>
                </div>

                <div className="rounded-2xl border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] p-4">
                  <div className="flex items-center justify-between gap-1">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--sq-ink-muted)]">
                      Offline Sync Queue
                    </p>
                    {stats.pendingCount > 0 ? (
                      <CloudOff className="h-4 w-4 text-[var(--sq-accent-gold)]" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4 text-[var(--sq-accent-emerald)]" />
                    )}
                  </div>
                  <p className="mt-1 text-2xl font-bold text-[var(--sq-ink-primary)]">
                    {queueStats.pendingCount}{' '}
                    <span className="text-xs font-medium text-[var(--sq-ink-muted)]">
                      pending
                    </span>
                  </p>
                  <button
                    type="button"
                    onClick={() => void handleSyncAndRefresh()}
                    disabled={loadingData}
                    className="mt-1 inline-flex cursor-pointer items-center gap-1 text-[11px] font-bold text-[var(--sq-accent-crimson)] hover:underline disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`h-3 w-3 ${loadingData ? 'animate-spin' : ''}`}
                    />
                    <span>
                      {dataset.source === 'hybrid-supabase'
                        ? 'Sync Supabase & Refresh'
                        : 'Refresh Local Queue'}
                    </span>
                  </button>
                </div>
              </section>

              {/* CSV Exports Section */}
              <section className="rounded-2xl border border-[var(--sq-border-strong)] bg-[var(--sq-bg-surface)] p-5 shadow-[var(--sq-shadow-card)] space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-archival-serif text-base font-bold text-[var(--sq-ink-primary)]">
                      CSV Research & Gradebook Exports
                    </h2>
                    <p className="text-xs text-[var(--sq-ink-secondary)]">
                      Gradebook formula: <strong>70% Score Ratio (score / maxScore) + 30% Placement Accuracy</strong>, ranked per mode & chapter cohort.
                    </p>
                  </div>

                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--sq-ink-primary)]">
                    <input
                      type="checkbox"
                      checked={includeDemoInGradebook}
                      onChange={(e) => setIncludeDemoInGradebook(e.target.checked)}
                      className="h-4 w-4 accent-[var(--sq-accent-crimson)]"
                    />
                    <span>Include Practice / Demo runs in Gradebook</span>
                  </label>
                </div>

                <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                  <button
                    type="button"
                    onClick={() =>
                      downloadCsvFile('moves.csv', generateMovesCsv(dataset.moves))
                    }
                    className="min-h-[54px] flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-[var(--sq-border-strong)] bg-[var(--sq-bg-canvas)] px-4 py-3 text-left transition-colors hover:border-[var(--sq-accent-gold)]"
                  >
                    <div>
                      <p className="text-xs font-bold text-[var(--sq-ink-primary)]">
                        Export moves.csv
                      </p>
                      <p className="text-[11px] text-[var(--sq-ink-muted)]">
                        {dataset.moves.length} placement events
                      </p>
                    </div>
                    <Download className="h-4 w-4 shrink-0 text-[var(--sq-accent-gold)]" />
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      downloadCsvFile('tests.csv', generateTestsCsv(dataset.tests))
                    }
                    className="min-h-[54px] flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-[var(--sq-border-strong)] bg-[var(--sq-bg-canvas)] px-4 py-3 text-left transition-colors hover:border-[var(--sq-accent-gold)]"
                  >
                    <div>
                      <p className="text-xs font-bold text-[var(--sq-ink-primary)]">
                        Export tests.csv
                      </p>
                      <p className="text-[11px] text-[var(--sq-ink-muted)]">
                        {dataset.tests.length} test submissions
                      </p>
                    </div>
                    <FileSpreadsheet className="h-4 w-4 shrink-0 text-[var(--sq-accent-gold)]" />
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      downloadCsvFile('surveys.csv', generateSurveysCsv(dataset.surveys))
                    }
                    className="min-h-[54px] flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-[var(--sq-border-strong)] bg-[var(--sq-bg-canvas)] px-4 py-3 text-left transition-colors hover:border-[var(--sq-accent-gold)]"
                  >
                    <div>
                      <p className="text-xs font-bold text-[var(--sq-ink-primary)]">
                        Export surveys.csv
                      </p>
                      <p className="text-[11px] text-[var(--sq-ink-muted)]">
                        {dataset.surveys.length} SUS + CUI sets
                      </p>
                    </div>
                    <Activity className="h-4 w-4 shrink-0 text-[var(--sq-accent-gold)]" />
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      downloadCsvFile(
                        'gradebook.csv',
                        generateGradebookCsv(dataset.leaderboard, {
                          includeDemo: includeDemoInGradebook,
                        })
                      )
                    }
                    className="min-h-[54px] flex cursor-pointer items-center justify-between gap-2 rounded-xl bg-[var(--sq-accent-crimson)] px-4 py-3 text-left text-white shadow-xs transition-opacity hover:opacity-90"
                  >
                    <div>
                      <p className="text-xs font-bold">Export Gradebook CSV</p>
                      <p className="text-[11px] text-white/85">
                        {gradebookRows.length} graded sessions
                      </p>
                    </div>
                    <GraduationCap className="h-4 w-4 shrink-0" />
                  </button>
                </div>
              </section>

              {/* Live Data Preview Table */}
              <section className="rounded-2xl border border-[var(--sq-border-strong)] bg-[var(--sq-bg-surface)] p-5 shadow-[var(--sq-shadow-card)] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div
                    role="tablist"
                    aria-label="Research Data Preview"
                    className="inline-flex flex-wrap rounded-full border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-elevated)] p-0.5"
                  >
                    {(
                      [
                        { id: 'gradebook', label: `Gradebook (${gradebookRows.length})` },
                        { id: 'tests', label: `Tests (${dataset.tests.length})` },
                        { id: 'surveys', label: `Surveys (${dataset.surveys.length})` },
                        { id: 'moves', label: `Moves (${dataset.moves.length})` },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={activeTab === tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`min-h-[36px] cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                          activeTab === tab.id
                            ? 'bg-[var(--sq-ink-primary)] text-[var(--sq-bg-canvas)]'
                            : 'text-[var(--sq-ink-secondary)] hover:text-[var(--sq-ink-primary)]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={handleClearQueue}
                    className="min-h-[38px] inline-flex cursor-pointer items-center gap-1 rounded-xl border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-canvas)] px-3 py-1 text-[11px] font-semibold text-[var(--sq-ink-muted)] hover:border-[var(--sq-accent-crimson)] hover:text-[var(--sq-accent-crimson)]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>
                      {confirmClear ? 'Confirm Clear Local Queue?' : 'Clear Local Queue'}
                    </span>
                  </button>
                </div>

                <div className="overflow-x-auto rounded-xl border border-[var(--sq-border-subtle)]">
                  {activeTab === 'gradebook' && (
                    <table className="w-full min-w-[640px] border-collapse text-left text-xs">
                      <thead className="bg-[var(--sq-bg-elevated)] text-[11px] uppercase text-[var(--sq-ink-muted)]">
                        <tr>
                          <th className="px-3 py-2.5">Code</th>
                          <th className="px-3 py-2.5">Section</th>
                          <th className="px-3 py-2.5">Mode</th>
                          <th className="px-3 py-2.5">Chapter</th>
                          <th className="px-3 py-2.5">Score</th>
                          <th className="px-3 py-2.5">Accuracy</th>
                          <th className="px-3 py-2.5">Time</th>
                          <th className="px-3 py-2.5">Rank</th>
                          <th className="px-3 py-2.5">Grade (%)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--sq-border-subtle)]">
                        {gradebookRows.length === 0 ? (
                          <tr>
                            <td colSpan={9} className="px-4 py-6 text-center text-[var(--sq-ink-muted)]">
                              No participant-coded sessions yet. Start a study session or toggle
                              Practice runs above.
                            </td>
                          </tr>
                        ) : (
                          gradebookRows.map((row, idx) => (
                            <tr key={`${row.participantCode}-${idx}`} className="hover:bg-[var(--sq-bg-elevated)]/40">
                              <td className="px-3 py-2 font-mono font-bold">{row.participantCode}</td>
                              <td className="px-3 py-2">{row.sectionCode || '—'}</td>
                              <td className="px-3 py-2">{row.mode}</td>
                              <td className="px-3 py-2">{row.chapter}</td>
                              <td className="px-3 py-2 tabular-nums">
                                {row.score}/{row.maxScore}
                              </td>
                              <td className="px-3 py-2 tabular-nums">{row.accuracyPct}%</td>
                              <td className="px-3 py-2 tabular-nums">{row.completionTimeSec}s</td>
                              <td className="px-3 py-2 font-bold text-[var(--sq-accent-gold)]">
                                <Award className="mr-1 inline h-3 w-3" />#{row.leaderboardRank}
                              </td>
                              <td className="px-3 py-2 font-bold text-[var(--sq-accent-emerald)] tabular-nums">
                                {row.computedPercentageGrade.toFixed(2)}%
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  )}

                  {activeTab === 'tests' && (
                    <table className="w-full min-w-[540px] border-collapse text-left text-xs">
                      <thead className="bg-[var(--sq-bg-elevated)] text-[11px] uppercase text-[var(--sq-ink-muted)]">
                        <tr>
                          <th className="px-3 py-2.5">Participant</th>
                          <th className="px-3 py-2.5">Section</th>
                          <th className="px-3 py-2.5">Type</th>
                          <th className="px-3 py-2.5">Score</th>
                          <th className="px-3 py-2.5">Duration</th>
                          <th className="px-3 py-2.5">Timestamp</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--sq-border-subtle)]">
                        {dataset.tests.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="px-4 py-6 text-center text-[var(--sq-ink-muted)]">
                              No Pre-Test or Post-Test submissions recorded yet.
                            </td>
                          </tr>
                        ) : (
                          dataset.tests.map((t) => (
                            <tr key={t.id}>
                              <td className="px-3 py-2 font-mono font-bold">{t.participantCode}</td>
                              <td className="px-3 py-2">{t.sectionCode || '—'}</td>
                              <td className="px-3 py-2 uppercase font-bold text-[var(--sq-accent-gold)]">
                                {t.testType}
                              </td>
                              <td className="px-3 py-2 tabular-nums font-semibold">
                                {t.score}/{t.totalItems} ({t.percentagePct}%)
                              </td>
                              <td className="px-3 py-2 tabular-nums">{t.durationSec}s</td>
                              <td className="px-3 py-2 text-[var(--sq-ink-muted)]">{t.timestamp}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  )}

                  {activeTab === 'surveys' && (
                    <table className="w-full min-w-[540px] border-collapse text-left text-xs">
                      <thead className="bg-[var(--sq-bg-elevated)] text-[11px] uppercase text-[var(--sq-ink-muted)]">
                        <tr>
                          <th className="px-3 py-2.5">Participant</th>
                          <th className="px-3 py-2.5">Section</th>
                          <th className="px-3 py-2.5">SUS Score</th>
                          <th className="px-3 py-2.5">SUS Rating</th>
                          <th className="px-3 py-2.5">CUI Mean</th>
                          <th className="px-3 py-2.5">Timestamp</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--sq-border-subtle)]">
                        {dataset.surveys.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="px-4 py-6 text-center text-[var(--sq-ink-muted)]">
                              No SUS / CUI survey responses recorded yet.
                            </td>
                          </tr>
                        ) : (
                          dataset.surveys.map((s) => (
                            <tr key={s.id}>
                              <td className="px-3 py-2 font-mono font-bold">{s.participantCode}</td>
                              <td className="px-3 py-2">{s.sectionCode || '—'}</td>
                              <td className="px-3 py-2 font-bold tabular-nums">{s.susScore.toFixed(1)}</td>
                              <td className="px-3 py-2 text-[var(--sq-accent-gold)] font-semibold">
                                {getSusAcceptabilityTier(s.susScore)}
                              </td>
                              <td className="px-3 py-2 font-bold tabular-nums">{s.cuiMean.toFixed(2)} / 5</td>
                              <td className="px-3 py-2 text-[var(--sq-ink-muted)]">{s.timestamp}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  )}

                  {activeTab === 'moves' && (
                    <table className="w-full min-w-[600px] border-collapse text-left text-xs">
                      <thead className="bg-[var(--sq-bg-elevated)] text-[11px] uppercase text-[var(--sq-ink-muted)]">
                        <tr>
                          <th className="px-3 py-2.5">Participant</th>
                          <th className="px-3 py-2.5">Mode</th>
                          <th className="px-3 py-2.5">Card</th>
                          <th className="px-3 py-2.5">Chosen → True</th>
                          <th className="px-3 py-2.5">Outcome</th>
                          <th className="px-3 py-2.5">Latency</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--sq-border-subtle)]">
                        {dataset.moves.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="px-4 py-6 text-center text-[var(--sq-ink-muted)]">
                              No per-move placement telemetry logged yet.
                            </td>
                          </tr>
                        ) : (
                          [...dataset.moves].reverse().slice(0, 40).map((m) => (
                            <tr key={m.id}>
                              <td className="px-3 py-2 font-mono font-bold">{m.participantCode}</td>
                              <td className="px-3 py-2">
                                {m.mode} {m.chapter ? `Ch.${m.chapter}` : ''}
                              </td>
                              <td className="px-3 py-2 font-mono">{m.cardId}</td>
                              <td className="px-3 py-2 tabular-nums">
                                {m.chosenSlot} → {m.trueSlot}
                              </td>
                              <td className="px-3 py-2 font-bold">
                                <span
                                  className={
                                    m.isCorrect
                                      ? 'text-[var(--sq-accent-emerald)]'
                                      : 'text-[var(--sq-accent-crimson)]'
                                  }
                                >
                                  {m.isCorrect ? 'Correct' : 'Missed'}
                                </span>
                              </td>
                              <td className="px-3 py-2 tabular-nums">{m.responseTimeMs}ms</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  )}
                </div>
              </section>
            </>
          )}
        </main>
      </div>
    </div>
  )
}
