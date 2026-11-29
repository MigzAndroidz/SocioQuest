'use client'

import React, { useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ArrowRight,
  Award,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  FlaskConical,
  Moon,
  RefreshCw,
  ShieldCheck,
  Sun,
  Swords,
  Users,
} from 'lucide-react'
import { getSusAcceptabilityTier } from '../../research/instruments'
import { useResearchStore, type StudyStep } from '../../state/researchStore'
import { useThemeStore } from '../../state/themeStore'
import { ArchivalBackdrop } from '../../ui/components/ArchivalBackdrop'
import { BrandLogo } from '../../ui/components/BrandLogo'
import { ConsentScreen } from '../../ui/screens/ConsentScreen'
import { SurveyScreen } from '../../ui/screens/SurveyScreen'
import { TestScreen } from '../../ui/screens/TestScreen'

const STUDY_STEPS: ReadonlyArray<{ id: StudyStep; label: string }> = [
  { id: 'consent', label: '1. Consent' },
  { id: 'pre-test', label: '2. Pre-Test' },
  { id: 'play', label: '3. Play' },
  { id: 'post-test', label: '4. Post-Test' },
  { id: 'survey', label: '5. Survey' },
]

export default function StudyPage() {
  const router = useRouter()
  const { theme, hydrateTheme, toggleTheme } = useThemeStore()
  const {
    initialized,
    sessionMode,
    participantCode,
    sectionCode,
    studyStep,
    preTestRecord,
    postTestRecord,
    surveyRecord,
    participantMovesCount,
    roundsPlayed,
    queueStats,
    syncStatus,
    hydrateSession,
    setStudyStep,
    resetParticipantSession,
    flushQueue,
  } = useResearchStore()

  useEffect(() => {
    hydrateTheme()
    hydrateSession()
  }, [hydrateSession, hydrateTheme])

  const activeStep: StudyStep =
    sessionMode !== 'research' || !participantCode ? 'consent' : studyStep

  const activeStepIdx = STUDY_STEPS.findIndex((s) => s.id === activeStep)

  return (
    <div className="relative min-h-dvh w-full max-w-full overflow-x-clip">
      <ArchivalBackdrop />

      <div className="relative z-10 flex min-h-dvh flex-col">
        {/* Header */}
        <header className="relative sm:sticky sm:top-0 z-30 border-b border-[var(--sq-border-subtle)] bg-[var(--sq-bg-canvas)]/92 backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-3 py-2 sm:px-6">
            <div className="flex flex-wrap items-center gap-2 sm:gap-3.5">
              <BrandLogo subtitle="URDO-RF-2026-001 Study" />

              <nav
                aria-label="Primary Navigation"
                className="inline-flex flex-wrap items-center rounded-full border border-[var(--sq-border-strong)] bg-[var(--sq-bg-elevated)] p-0.5 shadow-2xs"
              >
                <Link
                  href="/"
                  className="min-h-[38px] inline-flex items-center gap-1 rounded-full px-2.5 sm:px-3 py-1 text-xs font-semibold text-[var(--sq-ink-secondary)] hover:text-[var(--sq-ink-primary)]"
                >
                  <Calendar className="h-3.5 w-3.5 text-[var(--sq-accent-gold)]" />
                  <span>Play</span>
                </Link>
                <span className="min-h-[38px] inline-flex items-center gap-1 rounded-full bg-[var(--sq-ink-primary)] px-2.5 sm:px-3 py-1 text-xs font-semibold text-[var(--sq-bg-canvas)] shadow-xs">
                  <FlaskConical className="h-3.5 w-3.5 text-[var(--sq-accent-gold)]" />
                  <span>Study Flow</span>
                </span>
                <Link
                  href="/researcher"
                  className="min-h-[38px] inline-flex items-center gap-1 rounded-full px-2.5 sm:px-3 py-1 text-xs font-semibold text-[var(--sq-ink-secondary)] hover:text-[var(--sq-ink-primary)]"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-[var(--sq-accent-crimson)]" />
                  <span>Researcher</span>
                </Link>
              </nav>
            </div>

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
        </header>

        <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-5 px-3 py-5 sm:px-6">
          {/* Guided Progress Stepper */}
          <div
            aria-label="Study Protocol Steps"
            className="grid grid-cols-2 gap-1.5 rounded-2xl border border-[var(--sq-border-strong)] bg-[var(--sq-bg-surface)] p-2 sm:grid-cols-5"
          >
            {STUDY_STEPS.map((step, idx) => {
              const isDone =
                activeStep === 'complete' ||
                (activeStepIdx > idx && sessionMode === 'research')
              const isCurrent = activeStep === step.id
              return (
                <div
                  key={step.id}
                  className={`flex min-h-[38px] items-center justify-center gap-1 rounded-xl px-2 py-1.5 text-[11px] font-bold transition-colors ${
                    isCurrent
                      ? 'bg-[var(--sq-accent-crimson)] text-white shadow-xs'
                      : isDone
                        ? 'bg-[var(--sq-accent-emerald)]/15 text-[var(--sq-accent-emerald)]'
                        : 'text-[var(--sq-ink-muted)]'
                  }`}
                >
                  {isDone && <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                  <span className="truncate">{step.label}</span>
                </div>
              )
            })}
          </div>

          {!initialized ? null : activeStep === 'consent' ? (
            <ConsentScreen
              variant="page"
              onEnterDemoMode={() => router.push('/')}
            />
          ) : activeStep === 'pre-test' && participantCode ? (
            <TestScreen
              key={`pre-${participantCode}`}
              testType="pre"
              participantCode={participantCode}
              sectionCode={sectionCode}
            />
          ) : activeStep === 'play' && participantCode ? (
            <section className="mx-auto w-full max-w-2xl rounded-2xl border border-[var(--sq-border-strong)] bg-[var(--sq-bg-surface)] p-5 sm:p-7 shadow-[var(--sq-shadow-mystery)] space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--sq-border-subtle)] pb-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.15em] text-[var(--sq-accent-gold)]">
                    Step 3 of 5 · Gameplay Session Active
                  </p>
                  <h2 className="mt-1 font-archival-serif text-lg sm:text-xl font-bold text-[var(--sq-ink-primary)]">
                    Play SocioQuest Timeline Modes
                  </h2>
                  <p className="mt-0.5 text-xs text-[var(--sq-ink-secondary)]">
                    Pre-Test recorded ({preTestRecord?.score ?? 0}/10). Play at least one
                    SocioQuest round, then return here for the Post-Test & Survey.
                  </p>
                </div>

                <div className="rounded-xl border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-elevated)] px-3 py-2 text-right text-xs">
                  <p className="font-mono font-bold text-[var(--sq-ink-primary)]">
                    {participantCode}
                  </p>
                  <p className="text-[11px] text-[var(--sq-ink-muted)]">
                    {participantMovesCount} moves · {roundsPlayed} rounds
                  </p>
                </div>
              </div>

              {/* Mode Launch Cards */}
              <div className="grid gap-3 sm:grid-cols-3">
                <Link
                  href="/"
                  className="flex flex-col justify-between rounded-xl border border-[var(--sq-border-strong)] bg-[var(--sq-bg-canvas)] p-4 transition-colors hover:border-[var(--sq-accent-gold)]"
                >
                  <div>
                    <Calendar className="h-5 w-5 text-[var(--sq-accent-gold)]" />
                    <h3 className="mt-2 font-archival-serif text-sm font-bold text-[var(--sq-ink-primary)]">
                      Daily & Chapter Study
                    </h3>
                    <p className="mt-1 text-xs text-[var(--sq-ink-secondary)]">
                      3-heart Solo timeline puzzles across Chapters 1–4.
                    </p>
                  </div>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[var(--sq-accent-crimson)]">
                    Launch Solo <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </Link>

                <Link
                  href="/vs-ai"
                  className="flex flex-col justify-between rounded-xl border border-[var(--sq-border-strong)] bg-[var(--sq-bg-canvas)] p-4 transition-colors hover:border-[var(--sq-accent-gold)]"
                >
                  <div>
                    <Swords className="h-5 w-5 text-[var(--sq-accent-crimson)]" />
                    <h3 className="mt-2 font-archival-serif text-sm font-bold text-[var(--sq-ink-primary)]">
                      Vs AI Race
                    </h3>
                    <p className="mt-1 text-xs text-[var(--sq-ink-secondary)]">
                      2-player 4-card hand race against Easy/Med/Hard AI.
                    </p>
                  </div>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[var(--sq-accent-crimson)]">
                    Launch Vs AI <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </Link>

                <Link
                  href="/multiplayer"
                  className="flex flex-col justify-between rounded-xl border border-[var(--sq-border-strong)] bg-[var(--sq-bg-canvas)] p-4 transition-colors hover:border-[var(--sq-accent-gold)]"
                >
                  <div>
                    <Users className="h-5 w-5 text-[var(--sq-accent-gold)]" />
                    <h3 className="mt-2 font-archival-serif text-sm font-bold text-[var(--sq-ink-primary)]">
                      Multiplayer Race
                    </h3>
                    <p className="mt-1 text-xs text-[var(--sq-ink-secondary)]">
                      2–4 classmate classroom race via 5-char room code.
                    </p>
                  </div>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[var(--sq-accent-crimson)]">
                    Open Lobby <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </Link>
              </div>

              {participantMovesCount === 0 && (
                <p className="rounded-xl border border-dashed border-[var(--sq-border-strong)] bg-[var(--sq-bg-elevated)] px-3.5 py-2.5 text-xs text-[var(--sq-ink-secondary)]">
                  <BookOpen className="mr-1.5 inline h-3.5 w-3.5 text-[var(--sq-accent-gold)]" />
                  All card placements in Solo, Vs AI, and Multiplayer are automatically
                  tagged under <span className="font-mono font-bold">{participantCode}</span>{' '}
                  even while offline.
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--sq-border-subtle)] pt-4">
                <button
                  type="button"
                  onClick={resetParticipantSession}
                  className="min-h-[44px] cursor-pointer rounded-xl border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-canvas)] px-3.5 py-2 text-xs font-semibold text-[var(--sq-ink-secondary)] hover:text-[var(--sq-ink-primary)]"
                >
                  Switch Participant
                </button>

                <button
                  type="button"
                  onClick={() => setStudyStep('post-test')}
                  className="min-h-[46px] inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[var(--sq-accent-emerald)] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:opacity-90"
                >
                  <span>Proceed to Post-Test</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </section>
          ) : activeStep === 'post-test' && participantCode ? (
            <TestScreen
              key={`post-${participantCode}`}
              testType="post"
              participantCode={participantCode}
              sectionCode={sectionCode}
              onBack={() => setStudyStep('play')}
            />
          ) : activeStep === 'survey' && participantCode ? (
            <SurveyScreen
              participantCode={participantCode}
              sectionCode={sectionCode}
              onBack={() => setStudyStep('play')}
            />
          ) : (
            /* Complete Summary */
            <section className="mx-auto w-full max-w-2xl rounded-2xl border border-[var(--sq-border-strong)] bg-[var(--sq-bg-surface)] p-5 sm:p-7 shadow-[var(--sq-shadow-mystery)] space-y-5">
              <div className="flex items-start gap-3 border-b border-[var(--sq-border-subtle)] pb-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--sq-accent-emerald)]/15 text-[var(--sq-accent-emerald)]">
                  <Award className="h-6 w-6" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.15em] text-[var(--sq-accent-emerald)]">
                    URDO-RF-2026-001 · Session Recorded
                  </p>
                  <h2 className="font-archival-serif text-lg sm:text-xl font-bold text-[var(--sq-ink-primary)]">
                    Thank You for Completing the SocioQuest Study!
                  </h2>
                  <p className="mt-0.5 text-xs text-[var(--sq-ink-muted)]">
                    Participant <span className="font-mono font-bold">{participantCode}</span>
                    {sectionCode ? ` · ${sectionCode}` : ''}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-canvas)] p-3 text-center">
                  <p className="text-[11px] font-semibold uppercase text-[var(--sq-ink-muted)]">
                    Pre-Test
                  </p>
                  <p className="mt-1 text-lg font-bold text-[var(--sq-ink-primary)]">
                    {preTestRecord ? `${preTestRecord.score}/${preTestRecord.totalItems}` : '—'}
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-canvas)] p-3 text-center">
                  <p className="text-[11px] font-semibold uppercase text-[var(--sq-ink-muted)]">
                    Post-Test
                  </p>
                  <p className="mt-1 text-lg font-bold text-[var(--sq-accent-emerald)]">
                    {postTestRecord ? `${postTestRecord.score}/${postTestRecord.totalItems}` : '—'}
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-canvas)] p-3 text-center">
                  <p className="text-[11px] font-semibold uppercase text-[var(--sq-ink-muted)]">
                    SUS Score
                  </p>
                  <p className="mt-1 text-lg font-bold text-[var(--sq-ink-primary)]">
                    {surveyRecord ? surveyRecord.susScore.toFixed(1) : '—'}
                  </p>
                  {surveyRecord && (
                    <p className="text-[10px] font-medium text-[var(--sq-accent-gold)]">
                      {getSusAcceptabilityTier(surveyRecord.susScore)}
                    </p>
                  )}
                </div>
                <div className="rounded-xl border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-canvas)] p-3 text-center">
                  <p className="text-[11px] font-semibold uppercase text-[var(--sq-ink-muted)]">
                    Continuance
                  </p>
                  <p className="mt-1 text-lg font-bold text-[var(--sq-ink-primary)]">
                    {surveyRecord ? `${surveyRecord.cuiMean.toFixed(2)}/5` : '—'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-elevated)] px-4 py-3 text-xs">
                <div className="flex items-center gap-2 text-[var(--sq-ink-primary)]">
                  <CheckCircle2 className="h-4 w-4 text-[var(--sq-accent-emerald)]" />
                  <span>
                    {participantMovesCount} placement moves captured · Queue:{' '}
                    <strong>{queueStats.pendingCount} pending</strong> ({syncStatus})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => void flushQueue()}
                  className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-lg border border-[var(--sq-border-strong)] bg-[var(--sq-bg-surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--sq-ink-primary)] hover:border-[var(--sq-accent-gold)]"
                >
                  <RefreshCw className="h-3 w-3" />
                  <span>Sync Now</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--sq-border-subtle)] pt-4">
                <button
                  type="button"
                  onClick={resetParticipantSession}
                  className="min-h-[44px] cursor-pointer rounded-xl border border-[var(--sq-border-strong)] bg-[var(--sq-bg-canvas)] px-4 py-2 text-xs sm:text-sm font-semibold text-[var(--sq-ink-primary)] hover:border-[var(--sq-accent-gold)]"
                >
                  Start Next Participant
                </button>

                <Link
                  href="/"
                  className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-[var(--sq-ink-primary)] px-4 py-2 text-xs sm:text-sm font-semibold text-[var(--sq-bg-canvas)] hover:opacity-90"
                >
                  <span>Back to Free Play</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  )
}
