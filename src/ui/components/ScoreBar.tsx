'use client'

import React from 'react'
import { Flame } from 'lucide-react'
import { formatDuration } from '../../state/soloPersistence'

interface ScoreBarProps {
  placedCount: number
  totalCount: number
  correctCount: number
  elapsedSeconds: number
  streak?: number
}

export const ScoreBar: React.FC<ScoreBarProps> = ({
  placedCount,
  totalCount,
  correctCount,
  elapsedSeconds,
  streak = 0,
}) => {
  const hotStreak = streak >= 2

  return (
    <div
      className={`sq-chip inline-flex h-11 min-h-[44px] items-center gap-1 sm:gap-2 rounded-full border px-2 sm:px-3 text-[11px] sm:text-xs font-semibold whitespace-nowrap tabular-nums transition-colors duration-200 ${
        hotStreak
          ? 'border-[var(--sq-accent-emerald)]/70 bg-[var(--sq-bg-surface)] text-[var(--sq-ink-primary)] ring-1 ring-[var(--sq-accent-emerald)]/35 shadow-[0_0_16px_rgba(22,163,74,0.28)]'
          : 'border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] text-[var(--sq-ink-primary)] shadow-2xs'
      }`}
    >
      <span aria-label={`${placedCount} of ${totalCount} cards placed`}>
        {placedCount}/{totalCount}
      </span>
      <span className="hidden sm:inline text-[var(--sq-border-strong)]">·</span>
      <span
        className="hidden sm:inline text-[var(--sq-accent-emerald)]"
        aria-label={`${correctCount} correct placements`}
      >
        {correctCount} ok
      </span>
      {hotStreak && (
        <>
          <span className="hidden sm:inline text-[var(--sq-border-strong)]">·</span>
          <span
            aria-label={`${streak} in a row streak`}
            className="hidden sm:inline-flex items-center gap-0.5 rounded-full bg-[var(--sq-accent-emerald)]/15 px-1.5 py-0.5 text-[10.5px] font-bold text-[var(--sq-accent-emerald)]"
          >
            <Flame className="h-3 w-3" aria-hidden="true" />
            <span>{streak}x</span>
          </span>
        </>
      )}
      <span className="hidden md:inline text-[var(--sq-border-strong)]">·</span>
      <span className="hidden md:inline text-[var(--sq-ink-muted)]">
        {formatDuration(elapsedSeconds)}
      </span>
    </div>
  )
}
