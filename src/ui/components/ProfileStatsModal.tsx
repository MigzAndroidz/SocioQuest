'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  BadgeCheck,
  BookOpen,
  Check,
  CheckCircle2,
  Flame,
  Play,
  Target,
  Trophy,
  X,
} from 'lucide-react'
import { CHAPTERS, type ChapterId } from '../../data/cards.schema'
import { useAuthStore } from '../../state/authStore'
import { Modal } from './Modal'

interface ProfileStatsModalProps {
  onSelectChapter?: (chapter: ChapterId) => void
}

export const ProfileStatsModal: React.FC<ProfileStatsModalProps> = ({
  onSelectChapter,
}) => {
  const router = useRouter()
  const {
    user,
    profileModalOpen,
    progress,
    closeProfileModal,
    updateProfileDetails,
  } = useAuthStore()

  const [sectionDraft, setSectionDraft] = useState<string | null>(null)
  const [savedFlag, setSavedFlag] = useState(false)

  if (!user) return null

  const sectionValue = sectionDraft ?? (user.sectionCode || '')
  const overallAccuracy =
    progress.overallAttempted > 0
      ? Math.round((progress.overallCorrect / progress.overallAttempted) * 100)
      : 0

  const handleSaveSection = async (e: React.FormEvent) => {
    e.preventDefault()
    await updateProfileDetails({ sectionCode: sectionValue })
    setSavedFlag(true)
    window.setTimeout(() => setSavedFlag(false), 1800)
  }

  const handleJumpChapter = (chapter: ChapterId) => {
    closeProfileModal()
    if (onSelectChapter) {
      onSelectChapter(chapter)
    } else {
      router.push(`/play?chapter=${chapter}`)
    }
  }

  return (
    <Modal
      open={profileModalOpen}
      labelledBy="profile-stats-modal-title"
      maxWidthClass="max-w-xl"
      onClose={closeProfileModal}
    >
      <div className="flex max-h-[90dvh] flex-col">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--sq-ink-primary)] text-sm font-bold text-[var(--sq-bg-canvas)] ring-2 ring-[var(--sq-accent-gold)]/70">
              {user.initials}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2
                  id="profile-stats-modal-title"
                  className="truncate font-archival-serif text-lg sm:text-xl font-bold text-[var(--sq-ink-primary)]"
                >
                  {user.displayName}
                </h2>
                {user.isVerified && (
                  <span
                    title="Verified Student Account"
                    className="inline-flex shrink-0 items-center text-[var(--sq-accent-emerald)]"
                  >
                    <BadgeCheck className="h-4 w-4" />
                  </span>
                )}
              </div>
              <p className="truncate text-xs text-[var(--sq-ink-muted)]">
                {user.email}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeProfileModal}
            aria-label="Close profile and stats"
            className="min-h-[44px] min-w-[44px] inline-flex cursor-pointer items-center justify-center rounded-full text-[var(--sq-ink-muted)] hover:bg-[var(--sq-bg-elevated)] hover:text-[var(--sq-ink-primary)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4 sm:px-6">
          {/* Class Section Assignment */}
          <form
            onSubmit={handleSaveSection}
            className="flex flex-wrap items-end justify-between gap-2 rounded-xl border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] p-3.5 text-xs"
          >
            <div className="flex-1 min-w-[180px]">
              <label
                htmlFor="profile-section-input"
                className="block text-[10.5px] font-bold uppercase tracking-wider text-[var(--sq-ink-muted)]"
              >
                Class Section (Class Leagues &amp; Gradebook)
              </label>
              <input
                id="profile-section-input"
                type="text"
                maxLength={20}
                value={sectionValue}
                onChange={(e) => setSectionDraft(e.target.value)}
                placeholder="e.g., BSED-1A"
                className="mt-1 min-h-[38px] w-full rounded-lg border border-[var(--sq-border-strong)] bg-[var(--sq-bg-canvas)] px-3 py-1.5 text-sm text-[var(--sq-ink-primary)] focus:border-[var(--sq-accent-gold)] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="min-h-[38px] inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--sq-ink-primary)] px-3.5 py-1.5 text-xs font-semibold text-[var(--sq-bg-canvas)] hover:opacity-90"
            >
              {savedFlag ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[var(--sq-accent-emerald)]" />
                  <span>Saved</span>
                </>
              ) : (
                <span>Update Section</span>
              )}
            </button>
          </form>

          {/* 4 Key Stats Grid */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-xl border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] p-3 text-center">
              <p className="inline-flex items-center gap-1 text-[10.5px] font-bold uppercase tracking-wider text-[var(--sq-ink-muted)]">
                <Flame className="h-3.5 w-3.5 text-[var(--sq-accent-gold)]" />
                Daily Streak
              </p>
              <p className="mt-1 text-xl font-extrabold text-[var(--sq-ink-primary)] tabular-nums">
                {progress.dailyStats.currentStreak}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] p-3 text-center">
              <p className="inline-flex items-center gap-1 text-[10.5px] font-bold uppercase tracking-wider text-[var(--sq-ink-muted)]">
                <Trophy className="h-3.5 w-3.5 text-[var(--sq-accent-crimson)]" />
                Best Streak
              </p>
              <p className="mt-1 text-xl font-extrabold text-[var(--sq-ink-primary)] tabular-nums">
                {progress.dailyStats.maxStreak}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] p-3 text-center">
              <p className="text-[10.5px] font-bold uppercase tracking-wider text-[var(--sq-ink-muted)]">
                Daily Played
              </p>
              <p className="mt-1 text-xl font-extrabold text-[var(--sq-ink-primary)] tabular-nums">
                {progress.dailyStats.gamesPlayed}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] p-3 text-center">
              <p className="inline-flex items-center gap-1 text-[10.5px] font-bold uppercase tracking-wider text-[var(--sq-ink-muted)]">
                <Target className="h-3.5 w-3.5 text-[var(--sq-accent-emerald)]" />
                Accuracy
              </p>
              <p className="mt-1 text-xl font-extrabold text-[var(--sq-accent-emerald)] tabular-nums">
                {overallAccuracy}%
              </p>
            </div>
          </div>

          {/* Per-Chapter Mastery */}
          <div>
            <h3 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--sq-ink-muted)]">
              <BookOpen className="h-3.5 w-3.5 text-[var(--sq-accent-gold)]" />
              <span>Chapter Mastery (1869–1901)</span>
            </h3>
            <div className="space-y-2">
              {CHAPTERS.map((ch) => {
                const mastery = progress.chapterMastery[ch.chapter as ChapterId]
                const completed = Boolean(mastery?.completed)
                return (
                  <div
                    key={ch.chapter}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] px-3.5 py-2.5 text-xs"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span
                        className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                          completed
                            ? 'bg-[var(--sq-accent-emerald)]/15 text-[var(--sq-accent-emerald)]'
                            : 'bg-[var(--sq-bg-elevated)] text-[var(--sq-ink-muted)]'
                        }`}
                      >
                        {completed ? (
                          <CheckCircle2 className="h-4 w-4" />
                        ) : (
                          ch.chapter
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="font-bold text-[var(--sq-ink-primary)] truncate">
                          Ch. {ch.chapter}: {ch.title}
                        </p>
                        <p className="text-[11px] text-[var(--sq-ink-muted)]">
                          {ch.eraSpan} ·{' '}
                          {mastery
                            ? `Best ${mastery.bestScore}/${mastery.maxScore} (${mastery.bestAccuracyPct}%) · ${mastery.attempts} ${
                                mastery.attempts === 1 ? 'run' : 'runs'
                              }`
                            : 'Not yet attempted'}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleJumpChapter(ch.chapter as ChapterId)}
                      className="min-h-[34px] inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[var(--sq-border-strong)] bg-[var(--sq-bg-canvas)] px-2.5 py-1 text-[11px] font-semibold text-[var(--sq-ink-primary)] hover:border-[var(--sq-accent-gold)]"
                    >
                      <Play className="h-3 w-3 text-[var(--sq-accent-crimson)]" />
                      <span>{completed ? 'Replay' : 'Study'}</span>
                    </button>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end border-t border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] px-5 py-3 sm:px-6">
          <button
            type="button"
            onClick={closeProfileModal}
            className="min-h-[40px] cursor-pointer rounded-xl bg-[var(--sq-ink-primary)] px-4 py-1.5 text-xs font-semibold text-[var(--sq-bg-canvas)]"
          >
            Done
          </button>
        </div>
      </div>
    </Modal>
  )
}
