'use client'

import React, { useEffect, useState } from 'react'
import {
  Award,
  BadgeCheck,
  Download,
  GraduationCap,
  KeyRound,
  Lock,
  Moon,
  RefreshCw,
  Sun,
} from 'lucide-react'
import {
  buildGradebookRows,
  downloadCsvFile,
  generateGradebookCsv,
  verifyGradebookPasscode,
} from '../../gradebook/export'
import { useLeaderboardStore } from '../../state/leaderboardStore'
import { useThemeStore } from '../../state/themeStore'
import { ArchivalBackdrop } from '../../ui/components/ArchivalBackdrop'
import { BrandLogo } from '../../ui/components/BrandLogo'

const GRADEBOOK_UNLOCK_KEY = 'socioquest_gradebook_unlocked_v1'

export default function GradebookPage() {
  const { theme, hydrateTheme, toggleTheme } = useThemeStore()
  const { entries, loading, refreshLeaderboard, hydrateLocal } =
    useLeaderboardStore()

  const [unlocked, setUnlocked] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false
    try {
      return window.sessionStorage.getItem(GRADEBOOK_UNLOCK_KEY) === '1'
    } catch {
      return false
    }
  })
  const [passcodeInput, setPasscodeInput] = useState('')
  const [authError, setAuthError] = useState<string | null>(null)
  const [includeAllEntries, setIncludeAllEntries] = useState(true)

  useEffect(() => {
    hydrateTheme()
    hydrateLocal()
  }, [hydrateLocal, hydrateTheme])

  useEffect(() => {
    if (unlocked) {
      void refreshLeaderboard()
    }
  }, [refreshLeaderboard, unlocked])

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault()
    if (verifyGradebookPasscode(passcodeInput)) {
      setUnlocked(true)
      setAuthError(null)
      setPasscodeInput('')
      if (typeof window !== 'undefined') {
        try {
          window.sessionStorage.setItem(GRADEBOOK_UNLOCK_KEY, '1')
        } catch {
          // Ignore storage restrictions
        }
      }
    } else {
      setAuthError(
        'Incorrect passcode. Please check your instructor credentials.'
      )
    }
  }

  const handleLock = () => {
    setUnlocked(false)
    if (typeof window !== 'undefined') {
      try {
        window.sessionStorage.removeItem(GRADEBOOK_UNLOCK_KEY)
      } catch {
        // Ignore storage restrictions
      }
    }
  }

  const rows = buildGradebookRows(entries, { includeAll: includeAllEntries })

  return (
    <div className="relative box-border min-h-dvh w-full max-w-full overflow-x-clip pt-[env(safe-area-inset-top)]">
      <ArchivalBackdrop />

      <div className="sq-board-column relative z-10 flex min-h-dvh flex-col">
        {/* Minimal Unlinked Header */}
        <header className="relative sm:sticky sm:top-0 z-30 border-b border-[var(--sq-border-subtle)] bg-[var(--sq-bg-canvas)]/92 backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 sq-page-x py-2">
            <BrandLogo subtitle="Instructor Gradebook" />

            <div className="flex items-center gap-2">
              {unlocked && (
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

        <main className="mx-auto flex w-full min-w-0 max-w-6xl flex-1 flex-col justify-center sq-page-x pt-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:pt-8">
          {!unlocked ? (
            /* Passcode Unlock Screen */
            <section
              aria-labelledby="gradebook-lock-title"
              className="mx-auto my-auto w-full max-w-md rounded-2xl border border-[var(--sq-border-strong)] bg-[var(--sq-bg-surface)] p-5 sm:p-6 shadow-[var(--sq-shadow-mystery)]"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--sq-accent-gold)]/15 text-[var(--sq-accent-gold)]">
                  <KeyRound className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.15em] text-[var(--sq-accent-gold)]">
                    Protected Instructor View
                  </p>
                  <h1
                    id="gradebook-lock-title"
                    className="font-archival-serif text-lg font-bold text-[var(--sq-ink-primary)]"
                  >
                    Instructor Gradebook
                  </h1>
                </div>
              </div>

              <p className="mt-3 text-xs leading-relaxed text-[var(--sq-ink-secondary)]">
                Enter the instructor passcode to access class timeline scores, completion times, accuracy metrics, and export `gradebook.csv`.
              </p>

              <form onSubmit={handleUnlock} className="mt-4 space-y-3">
                <div>
                  <label
                    htmlFor="gradebook-passcode"
                    className="block text-[11px] font-bold uppercase tracking-wider text-[var(--sq-ink-muted)]"
                  >
                    Instructor Passcode
                  </label>
                  <input
                    id="gradebook-passcode"
                    type="password"
                    value={passcodeInput}
                    onChange={(e) => {
                      setPasscodeInput(e.target.value)
                      if (authError) setAuthError(null)
                    }}
                    placeholder="Enter passcode"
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
                  <GraduationCap className="h-4 w-4 text-[var(--sq-accent-gold)]" />
                  <span>Unlock Gradebook</span>
                </button>
              </form>
            </section>
          ) : (
            /* Unlocked Gradebook Dashboard */
            <div className="space-y-5">
              <section className="rounded-2xl border border-[var(--sq-border-strong)] bg-[var(--sq-bg-surface)] p-5 shadow-[var(--sq-shadow-card)]">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.15em] text-[var(--sq-accent-crimson)]">
                      Class Performance
                    </p>
                    <h1 className="mt-0.5 font-archival-serif text-lg sm:text-xl font-bold text-[var(--sq-ink-primary)]">
                      Instructor Gradebook & Score Export
                    </h1>
                    <p className="mt-1 text-xs text-[var(--sq-ink-secondary)]">
                      Formula: <strong>70% Score Ratio (score / maxScore) + 30% Placement Accuracy</strong>, ranked per mode & chapter cohort.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => void refreshLeaderboard()}
                      disabled={loading}
                      className="min-h-[44px] inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--sq-border-strong)] bg-[var(--sq-bg-canvas)] px-3.5 py-2 text-xs font-semibold text-[var(--sq-ink-primary)] hover:border-[var(--sq-accent-gold)] disabled:opacity-50"
                    >
                      <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                      <span>Refresh</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        downloadCsvFile(
                          'gradebook.csv',
                          generateGradebookCsv(entries, { includeAll: includeAllEntries })
                        )
                      }
                      className="min-h-[44px] inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[var(--sq-accent-crimson)] px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-xs transition-opacity hover:opacity-90"
                    >
                      <Download className="h-4 w-4" />
                      <span>Export Gradebook CSV ({rows.length})</span>
                    </button>
                  </div>
                </div>
              </section>

              {/* Data Table */}
              <section className="rounded-2xl border border-[var(--sq-border-strong)] bg-[var(--sq-bg-surface)] p-5 shadow-[var(--sq-shadow-card)] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[var(--sq-ink-muted)]">
                    Showing {rows.length} recorded game sessions
                  </p>

                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-canvas)] px-3 py-1.5 text-xs text-[var(--sq-ink-primary)]">
                    <input
                      type="checkbox"
                      checked={includeAllEntries}
                      onChange={(e) => setIncludeAllEntries(e.target.checked)}
                      className="h-4 w-4 accent-[var(--sq-accent-crimson)]"
                    />
                    <span>Include entries without Section Code</span>
                  </label>
                </div>

                <div className="max-w-full overflow-x-auto rounded-xl border border-[var(--sq-border-subtle)]">
                  <table className="w-full min-w-[640px] border-collapse text-left text-xs">
                    <thead className="bg-[var(--sq-bg-elevated)] text-[11px] uppercase text-[var(--sq-ink-muted)]">
                      <tr>
                        <th className="px-3 py-2.5">Student / Player</th>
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
                      {rows.length === 0 ? (
                        <tr>
                          <td colSpan={9} className="px-4 py-8 text-center text-[var(--sq-ink-muted)]">
                            No game sessions recorded yet. Play a round in Solo, Vs AI, or Multiplayer to generate grades.
                          </td>
                        </tr>
                      ) : (
                        rows.map((row, idx) => (
                          <tr key={`${row.studentIdentifier}-${idx}`} className="hover:bg-[var(--sq-bg-elevated)]/40">
                            <td className="px-3 py-2">
                              <div className="flex items-center gap-1.5 font-semibold text-[var(--sq-ink-primary)]">
                                <span>{row.studentIdentifier}</span>
                                {row.verifiedAccount && (
                                  <span
                                    title="Verified Student Account"
                                    aria-label="Verified Student Account"
                                    className="inline-flex items-center text-[var(--sq-accent-emerald)]"
                                  >
                                    <BadgeCheck className="h-3.5 w-3.5" />
                                  </span>
                                )}
                              </div>
                              {row.userEmail && (
                                <p className="text-[10.5px] text-[var(--sq-ink-muted)]">
                                  {row.userEmail}
                                </p>
                              )}
                            </td>
                            <td className="px-3 py-2">{row.sectionCode || '—'}</td>
                            <td className="px-3 py-2 capitalize">{row.mode}</td>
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
                </div>
              </section>
            </div>
          )}
        </main>
      </div>
    </div>
  )
}
