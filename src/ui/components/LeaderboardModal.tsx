'use client'

import React, { useMemo } from 'react'
import { Award, BadgeCheck, Cloud, HardDrive, RefreshCw, Timer, Users, X } from 'lucide-react'
import { CHAPTERS, type ChapterId } from '../../data/cards.schema'
import { useAuthStore } from '../../state/authStore'
import {
  filterAndRankLeaderboard,
  useLeaderboardStore,
  type LeaderboardMode,
} from '../../state/leaderboardStore'
import { Modal } from './Modal'

const MODE_LABELS: Record<LeaderboardMode | 'all', string> = {
  all: 'All Modes',
  daily: 'Daily Quest',
  chapter: 'Chapters',
  'versus-ai': 'Vs AI',
  multiplayer: 'Multiplayer',
}

function formatMsShort(ms: number): string {
  if (ms < 1000) return `${ms}ms`
  return `${(ms / 1000).toFixed(1)}s`
}

export const LeaderboardModal: React.FC = () => {
  const {
    open,
    loading,
    backendKind,
    entries,
    modeFilter,
    chapterFilter,
    sectionFilter,
    closeModal,
    setModeFilter,
    setChapterFilter,
    setSectionFilter,
    refreshLeaderboard,
  } = useLeaderboardStore()
  const authUser = useAuthStore((s) => s.user)
  const authSection = authUser?.sectionCode

  const availableSections = useMemo(() => {
    const set = new Set<string>()
    if (authSection) {
      set.add(authSection.trim())
    }
    for (const entry of entries) {
      const s = entry.sectionCode?.trim()
      if (s) set.add(s)
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b))
  }, [authSection, entries])

  const ranked = filterAndRankLeaderboard(entries, {
    mode: modeFilter,
    chapter: chapterFilter,
    section: sectionFilter,
  })

  return (
    <Modal
      open={open}
      labelledBy="leaderboard-modal-title"
      maxWidthClass="max-w-2xl"
      onClose={closeModal}
    >
      <div className="flex max-h-[90dvh] flex-col">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--sq-accent-gold)]/20 text-[var(--sq-accent-gold)]">
              <Award className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sq-accent-gold)]">
                  Class &amp; Solo Rankings
                </p>
                <span className="inline-flex items-center gap-1 rounded-full border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-elevated)] px-2 py-0.5 text-[10px] font-semibold text-[var(--sq-ink-muted)]">
                  {backendKind === 'supabase' ? (
                    <>
                      <Cloud className="h-3 w-3 text-[var(--sq-accent-emerald)]" />
                      <span>Supabase Sync</span>
                    </>
                  ) : (
                    <>
                      <HardDrive className="h-3 w-3" />
                      <span>Offline Local</span>
                    </>
                  )}
                </span>
              </div>
              <h2
                id="leaderboard-modal-title"
                className="font-archival-serif text-lg sm:text-xl font-bold text-[var(--sq-ink-primary)]"
              >
                SocioQuest Leaderboard
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => void refreshLeaderboard()}
              aria-label="Refresh leaderboard"
              title="Refresh"
              className="min-h-[44px] min-w-[44px] inline-flex cursor-pointer items-center justify-center rounded-full text-[var(--sq-ink-muted)] hover:bg-[var(--sq-bg-elevated)] hover:text-[var(--sq-ink-primary)]"
            >
              <RefreshCw
                className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
              />
            </button>
            <button
              type="button"
              onClick={closeModal}
              aria-label="Close leaderboard"
              className="min-h-[44px] min-w-[44px] inline-flex cursor-pointer items-center justify-center rounded-full text-[var(--sq-ink-muted)] hover:bg-[var(--sq-bg-elevated)] hover:text-[var(--sq-ink-primary)]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="space-y-2 border-b border-[var(--sq-border-subtle)] bg-[var(--sq-bg-canvas)] px-5 py-3 sm:px-6">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter leaderboard by mode">
            {(Object.keys(MODE_LABELS) as Array<LeaderboardMode | 'all'>).map(
              (m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setModeFilter(m)}
                  className={`min-h-[36px] cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                    modeFilter === m
                      ? 'bg-[var(--sq-ink-primary)] text-[var(--sq-bg-canvas)]'
                      : 'border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] text-[var(--sq-ink-secondary)] hover:border-[var(--sq-accent-gold)]'
                  }`}
                >
                  {MODE_LABELS[m]}
                </button>
              )
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter leaderboard by chapter">
            <button
              type="button"
              onClick={() => setChapterFilter('all')}
              className={`min-h-[34px] cursor-pointer rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition-colors ${
                chapterFilter === 'all'
                  ? 'bg-[var(--sq-accent-crimson)] text-white'
                  : 'border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] text-[var(--sq-ink-secondary)]'
              }`}
            >
              All Chapters
            </button>
            {CHAPTERS.map((ch) => (
              <button
                key={ch.chapter}
                type="button"
                onClick={() => setChapterFilter(ch.chapter as ChapterId)}
                className={`min-h-[34px] cursor-pointer rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition-colors ${
                  chapterFilter === ch.chapter
                    ? 'bg-[var(--sq-accent-crimson)] text-white'
                    : 'border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] text-[var(--sq-ink-secondary)]'
                }`}
              >
                Ch.{ch.chapter}
              </button>
            ))}
          </div>

          {availableSections.length > 0 && (
            <div
              className="flex flex-wrap items-center gap-1.5"
              role="group"
              aria-label="Filter leaderboard by class league"
            >
              <span className="inline-flex items-center gap-1 text-[10.5px] font-bold uppercase tracking-wider text-[var(--sq-ink-muted)] mr-1">
                <Users className="h-3 w-3 text-[var(--sq-accent-gold)]" aria-hidden="true" />
                League:
              </span>
              <button
                type="button"
                onClick={() => setSectionFilter('all')}
                className={`min-h-[30px] cursor-pointer rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition-colors ${
                  sectionFilter === 'all'
                    ? 'bg-[var(--sq-accent-gold)] text-[var(--sq-accent-gold-ink)]'
                    : 'border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] text-[var(--sq-ink-secondary)]'
                }`}
              >
                Global
              </button>
              {availableSections.map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => setSectionFilter(sec)}
                  className={`min-h-[30px] cursor-pointer rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition-colors ${
                    sectionFilter.toLowerCase() === sec.toLowerCase()
                      ? 'bg-[var(--sq-accent-gold)] text-[var(--sq-accent-gold-ink)]'
                      : 'border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] text-[var(--sq-ink-secondary)]'
                  }`}
                >
                  {sec}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Rankings List */}
        <div className="flex-1 overflow-y-auto px-5 py-4 sm:px-6">
          {ranked.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--sq-border-strong)] bg-[var(--sq-bg-surface)] p-8 text-center">
              <p className="text-sm font-semibold text-[var(--sq-ink-primary)]">
                No rankings recorded for this filter yet.
              </p>
              <p className="mt-1 text-xs text-[var(--sq-ink-muted)]">
                Complete a Daily Quest, Chapter Study, Vs AI, or Multiplayer race to post your score!
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {ranked.map((entry, idx) => (
                <div
                  key={entry.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] px-4 py-3 text-xs"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                        idx === 0
                          ? 'bg-[var(--sq-accent-gold)] text-[var(--sq-accent-gold-ink)]'
                          : idx === 1
                            ? 'bg-[#94A3B8] text-white'
                            : idx === 2
                              ? 'bg-[#B45309] text-white'
                              : 'bg-[var(--sq-bg-elevated)] text-[var(--sq-ink-primary)]'
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-sm font-bold text-[var(--sq-ink-primary)]">
                          {entry.nickname}
                        </span>
                        {entry.isVerified && (
                          <span
                            title="Verified Student Account"
                            aria-label="Verified Student Account"
                            className="inline-flex shrink-0 items-center text-[var(--sq-accent-emerald)]"
                          >
                            <BadgeCheck className="h-4 w-4" />
                          </span>
                        )}
                        {entry.sectionCode && (
                          <span className="rounded-full bg-[var(--sq-bg-elevated)] px-2 py-0.5 text-[10px] font-semibold text-[var(--sq-ink-muted)]">
                            {entry.sectionCode}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[var(--sq-ink-muted)]">
                        {MODE_LABELS[entry.mode]}
                        {entry.chapter ? ` · Ch.${entry.chapter}` : ' · Quick Blitz'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 tabular-nums">
                    <div className="text-right">
                      <p className="text-sm font-bold text-[var(--sq-ink-primary)]">
                        {entry.score}/{entry.maxScore}
                      </p>
                      <p className="text-[11px] font-semibold text-[var(--sq-accent-emerald)]">
                        {entry.accuracyPct}% acc
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="inline-flex items-center gap-1 font-semibold text-[var(--sq-ink-secondary)]">
                        <Timer className="h-3 w-3" aria-hidden="true" />
                        {formatMsShort(entry.totalTimeMs)}
                      </p>
                      <p className="text-[10px] text-[var(--sq-ink-muted)]">
                        speed tiebreak
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] px-5 py-3 sm:px-6 text-[11px] text-[var(--sq-ink-muted)]">
          <span>Sorted by Score ↓ · Accuracy ↓ · Time ↑</span>
          <button
            type="button"
            onClick={closeModal}
            className="min-h-[40px] cursor-pointer rounded-xl bg-[var(--sq-ink-primary)] px-4 py-1.5 text-xs font-semibold text-[var(--sq-bg-canvas)]"
          >
            Close
          </button>
        </div>
      </div>
    </Modal>
  )
}
