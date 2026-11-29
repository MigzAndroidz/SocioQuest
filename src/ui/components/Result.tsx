'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import {
  Anchor,
  ArrowRight,
  Award,
  Check,
  ClipboardCheck,
  Copy,
  Flame,
  RotateCcw,
  Share2,
  Trophy,
  X,
} from 'lucide-react'
import { CHAPTERS } from '../../data/cards.schema'
import { buildEmojiGrid, SOLO_MAX_LIVES, type ChapterId, type TimelineEntry } from '../../engine'
import { useLeaderboardStore } from '../../state/leaderboardStore'
import { useResearchStore } from '../../state/researchStore'
import {
  buildResearchCode,
  buildShareText,
  formatDuration,
  formatShortDate,
  getWinRate,
  type DailyStats,
} from '../../state/soloPersistence'
import { Modal } from './Modal'

interface ResultModalProps {
  open: boolean
  uiMode: 'daily' | 'chapter'
  chapter: ChapterId
  dateKey: string
  timeline: readonly TimelineEntry[]
  guessHistory: readonly boolean[]
  livesRemaining: number
  elapsedSeconds: number
  totalMysteryCards: number
  dailyStats: DailyStats
  onClose: () => void
  onReplayChapter: () => void
}

export const Result: React.FC<ResultModalProps> = ({
  open,
  uiMode,
  chapter,
  dateKey,
  timeline,
  guessHistory,
  livesRemaining,
  elapsedSeconds,
  totalMysteryCards,
  dailyStats,
  onClose,
  onReplayChapter,
}) => {
  const [copiedShare, setCopiedShare] = useState(false)
  const [copiedCode, setCopiedCode] = useState(false)
  const [reviewTab, setReviewTab] = useState<'all' | 'missed'>('all')
  const openLeaderboard = useLeaderboardStore((s) => s.openModal)
  const sessionMode = useResearchStore((s) => s.sessionMode)

  const score = guessHistory.filter(Boolean).length
  const totalAttempted = guessHistory.length
  const accuracy =
    totalMysteryCards > 0 ? Math.round((score / totalMysteryCards) * 100) : 0
  const isVictory = livesRemaining > 0 && totalAttempted === totalMysteryCards
  const emojiGrid = buildEmojiGrid(guessHistory)
  const chapterMeta = CHAPTERS.find((c) => c.chapter === chapter)

  const missedEntries = timeline.filter((e) => !e.isSeed && !e.wasCorrect)
  const visibleEntries = reviewTab === 'missed' ? missedEntries : timeline

  const shareText = buildShareText({
    uiMode,
    chapter,
    dateKey,
    score,
    totalCards: totalMysteryCards,
    livesRemaining,
    elapsedSeconds,
    guessHistory,
  })

  const researchCode = buildResearchCode({
    uiMode,
    chapter,
    dateKey,
    score,
    totalCards: totalMysteryCards,
    livesRemaining,
    elapsedSeconds,
  })

  const handleCopyShare = async () => {
    try {
      await navigator.clipboard.writeText(shareText)
      setCopiedShare(true)
      window.setTimeout(() => setCopiedShare(false), 2000)
    } catch {
      setCopiedShare(false)
    }
  }

  const handleCopyResearchCode = async () => {
    try {
      await navigator.clipboard.writeText(researchCode)
      setCopiedCode(true)
      window.setTimeout(() => setCopiedCode(false), 2200)
    } catch {
      setCopiedCode(false)
    }
  }

  return (
    <Modal
      open={open}
      labelledBy="result-modal-title"
      maxWidthClass="max-w-2xl"
      onClose={onClose}
    >
      <div className="flex max-h-[90dvh] flex-col">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                isVictory
                  ? 'bg-[var(--sq-accent-emerald)]/15 text-[var(--sq-accent-emerald)]'
                  : 'bg-[var(--sq-accent-crimson)]/15 text-[var(--sq-accent-crimson)]'
              }`}
            >
              <Trophy className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sq-accent-gold)]">
                {uiMode === 'daily'
                  ? `Daily Quest · ${dateKey}`
                  : `Chapter ${chapter} · ${chapterMeta?.title ?? ''}`}
              </p>
              <h2
                id="result-modal-title"
                className="font-archival-serif text-lg sm:text-xl font-bold text-[var(--sq-ink-primary)]"
              >
                {isVictory
                  ? 'Timeline Mastered!'
                  : 'Out of Hearts — Archive Completed'}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close results"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center cursor-pointer rounded-full text-[var(--sq-ink-muted)] transition-colors hover:bg-[var(--sq-bg-elevated)] hover:text-[var(--sq-ink-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-accent-gold)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4 sm:px-6">
          {/* Metrics Row */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-xl border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] p-3 text-center">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--sq-ink-muted)]">
                Score
              </p>
              <p className="mt-0.5 text-xl font-bold text-[var(--sq-ink-primary)]">
                {score}/{totalMysteryCards}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] p-3 text-center">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--sq-ink-muted)]">
                Accuracy
              </p>
              <p className="mt-0.5 text-xl font-bold text-[var(--sq-accent-emerald)]">
                {accuracy}%
              </p>
            </div>
            <div className="rounded-xl border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] p-3 text-center">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--sq-ink-muted)]">
                Time
              </p>
              <p className="mt-0.5 text-xl font-bold tabular-nums text-[var(--sq-ink-primary)]">
                {formatDuration(elapsedSeconds)}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] p-3 text-center">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--sq-ink-muted)]">
                Hearts
              </p>
              <p className="mt-0.5 text-xl font-bold text-[var(--sq-accent-crimson)]">
                {livesRemaining}/{SOLO_MAX_LIVES}
              </p>
            </div>
          </div>

          {/* Emoji Grid + Daily Stats */}
          <div className="flex flex-col gap-3 rounded-xl border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--sq-ink-muted)]">
                Placement Sequence
              </p>
              <p
                className="mt-1 text-xl tracking-[0.14em]"
                aria-label={`Sequence: ${emojiGrid}`}
              >
                {emojiGrid || '—'}
              </p>
            </div>

            {uiMode === 'daily' && (
              <div className="flex items-center gap-4 border-t border-[var(--sq-border-subtle)] pt-3 sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
                <div className="text-center">
                  <p className="text-base font-bold text-[var(--sq-ink-primary)]">
                    {dailyStats.gamesPlayed}
                  </p>
                  <p className="text-[10.5px] font-medium text-[var(--sq-ink-muted)]">
                    Played
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-base font-bold text-[var(--sq-ink-primary)]">
                    {getWinRate(dailyStats)}%
                  </p>
                  <p className="text-[10.5px] font-medium text-[var(--sq-ink-muted)]">
                    Win Rate
                  </p>
                </div>
                <div className="text-center">
                  <p className="inline-flex items-center gap-0.5 text-base font-bold text-[var(--sq-accent-gold)]">
                    <Flame className="h-4 w-4" aria-hidden="true" />
                    {dailyStats.currentStreak}
                  </p>
                  <p className="text-[10.5px] font-medium text-[var(--sq-ink-muted)]">
                    Streak
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-base font-bold text-[var(--sq-ink-primary)]">
                    {dailyStats.maxStreak}
                  </p>
                  <p className="text-[10.5px] font-medium text-[var(--sq-ink-muted)]">
                    Best
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Share & Research Telemetry */}
          <div className="space-y-2">
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={handleCopyShare}
                className="min-h-[44px] flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--sq-ink-primary)] px-4 py-2.5 text-sm font-semibold text-[var(--sq-bg-canvas)] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-accent-gold)]"
              >
                {copiedShare ? (
                  <>
                    <Check
                      className="h-4 w-4 text-[var(--sq-accent-emerald)]"
                      aria-hidden="true"
                    />
                    <span>Copied Share Summary!</span>
                  </>
                ) : (
                  <>
                    <Share2
                      className="h-4 w-4 text-[var(--sq-accent-gold)]"
                      aria-hidden="true"
                    />
                    <span>Share Result</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleCopyResearchCode}
                className="min-h-[44px] flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--sq-accent-gold)] bg-[var(--sq-accent-gold)]/15 px-4 py-2.5 text-sm font-semibold text-[var(--sq-ink-primary)] transition-colors hover:bg-[var(--sq-accent-gold)]/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-accent-gold)]"
              >
                {copiedCode ? (
                  <>
                    <ClipboardCheck
                      className="h-4 w-4 text-[var(--sq-accent-emerald)]"
                      aria-hidden="true"
                    />
                    <span>Copied Research Code!</span>
                  </>
                ) : (
                  <>
                    <Copy
                      className="h-4 w-4 text-[var(--sq-accent-gold)]"
                      aria-hidden="true"
                    />
                    <span>Copy Research Code</span>
                  </>
                )}
              </button>
            </div>

            <div className="rounded-lg border border-dashed border-[var(--sq-border-strong)] bg-[var(--sq-bg-elevated)] px-3 py-2 text-center">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--sq-ink-muted)]">
                URDO-RF-2026-001 Survey Telemetry
              </p>
              <code className="mt-0.5 block select-all break-all font-mono text-[11.5px] font-medium text-[var(--sq-ink-primary)]">
                {researchCode}
              </code>
            </div>
          </div>

          {/* Review Tabs: Chronological Timeline vs Missed Cards */}
          <div>
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <div
                className="inline-flex rounded-full border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-elevated)] p-0.5"
                role="tablist"
                aria-label="Review lists"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={reviewTab === 'all'}
                  onClick={() => setReviewTab('all')}
                  className={`min-h-[36px] cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                    reviewTab === 'all'
                      ? 'bg-[var(--sq-ink-primary)] text-[var(--sq-bg-canvas)]'
                      : 'text-[var(--sq-ink-secondary)] hover:text-[var(--sq-ink-primary)]'
                  }`}
                >
                  Timeline Review ({timeline.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={reviewTab === 'missed'}
                  onClick={() => setReviewTab('missed')}
                  className={`min-h-[36px] cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                    reviewTab === 'missed'
                      ? 'bg-[var(--sq-accent-crimson)] text-white'
                      : 'text-[var(--sq-ink-secondary)] hover:text-[var(--sq-ink-primary)]'
                  }`}
                >
                  Missed Cards ({missedEntries.length})
                </button>
              </div>
            </div>

            {reviewTab === 'missed' && missedEntries.length === 0 ? (
              <div className="rounded-xl border border-[var(--sq-accent-emerald)]/35 bg-[var(--sq-bg-surface)] p-4 text-center text-xs font-medium text-[var(--sq-accent-emerald)]">
                Perfect chronological recall — zero missed cards this round!
              </div>
            ) : (
              <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
                {visibleEntries.map((entry) => {
                  const badgeClass = entry.isSeed
                    ? 'bg-[var(--sq-accent-gold)]/20 text-[var(--sq-ink-primary)] border-[var(--sq-accent-gold)]/50'
                    : entry.wasCorrect
                      ? 'bg-[var(--sq-accent-emerald)]/15 text-[var(--sq-accent-emerald)] border-[var(--sq-accent-emerald)]/35'
                      : 'bg-[var(--sq-accent-crimson)]/15 text-[var(--sq-accent-crimson)] border-[var(--sq-accent-crimson)]/35'

                  const statusLabel = entry.isSeed
                    ? 'Seed'
                    : entry.wasCorrect
                      ? 'Correct'
                      : 'Missed'

                  return (
                    <div
                      key={entry.card.id}
                      className="rounded-xl border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] p-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${badgeClass}`}
                        >
                          {entry.isSeed ? (
                            <Anchor className="h-3 w-3" aria-hidden="true" />
                          ) : entry.wasCorrect ? (
                            <Check className="h-3 w-3" aria-hidden="true" />
                          ) : (
                            <X className="h-3 w-3" aria-hidden="true" />
                          )}
                          <span>
                            {formatShortDate(entry.card.displayDate)} · {statusLabel}
                          </span>
                        </span>
                        <span className="text-[11px] font-medium text-[var(--sq-ink-muted)]">
                          {entry.card.category}
                        </span>
                      </div>
                      <p className="mt-1.5 text-sm font-semibold text-[var(--sq-ink-primary)]">
                        {entry.card.title}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-[var(--sq-ink-secondary)]">
                        {entry.card.explanation}
                      </p>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] px-5 py-3 sm:px-6">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] cursor-pointer rounded-xl px-3.5 py-2 text-xs sm:text-sm font-semibold text-[var(--sq-ink-secondary)] transition-colors hover:bg-[var(--sq-bg-elevated)] hover:text-[var(--sq-ink-primary)]"
            >
              Inspect Timeline
            </button>
            <button
              type="button"
              onClick={() => {
                onClose()
                openLeaderboard({
                  mode: uiMode === 'daily' ? 'daily' : 'chapter',
                  chapter: uiMode === 'chapter' ? chapter : 'all',
                })
              }}
              className="min-h-[44px] inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--sq-border-strong)] bg-[var(--sq-bg-canvas)] px-3 py-2 text-xs font-semibold text-[var(--sq-ink-primary)] hover:border-[var(--sq-accent-gold)]"
            >
              <Award className="h-4 w-4 text-[var(--sq-accent-gold)]" aria-hidden="true" />
              <span>Leaderboard</span>
            </button>
            {sessionMode === 'research' && (
              <Link
                href="/study"
                onClick={onClose}
                className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-[var(--sq-accent-emerald)] px-3.5 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90"
              >
                <span>Continue Study (Post-Test)</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            )}
          </div>

          {uiMode === 'chapter' && (
            <button
              type="button"
              onClick={onReplayChapter}
              className="min-h-[44px] inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--sq-accent-crimson)] px-4 py-2 text-xs sm:text-sm font-semibold text-white transition-opacity hover:opacity-90"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Replay Chapter {chapter}</span>
            </button>
          )}
        </div>
      </div>
    </Modal>
  )
}
