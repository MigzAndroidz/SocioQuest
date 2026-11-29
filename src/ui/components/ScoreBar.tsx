'use client'

import React from 'react'
import { formatDuration } from '../../state/soloPersistence'

interface ScoreBarProps {
  placedCount: number
  totalCount: number
  correctCount: number
  elapsedSeconds: number
}

export const ScoreBar: React.FC<ScoreBarProps> = ({
  placedCount,
  totalCount,
  correctCount,
  elapsedSeconds,
}) => {
  return (
    <div className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] px-2.5 sm:px-3 py-1 text-xs font-semibold tabular-nums text-[var(--sq-ink-primary)] shadow-2xs">
      <span aria-label={`${placedCount} of ${totalCount} cards placed`}>
        {placedCount} / {totalCount}
      </span>
      <span className="hidden sm:inline text-[var(--sq-border-strong)]">·</span>
      <span
        className="hidden sm:inline text-[var(--sq-accent-emerald)]"
        aria-label={`${correctCount} correct placements`}
      >
        {correctCount} ok
      </span>
      <span className="hidden md:inline text-[var(--sq-border-strong)]">·</span>
      <span className="hidden md:inline text-[var(--sq-ink-muted)]">
        {formatDuration(elapsedSeconds)}
      </span>
    </div>
  )
}
