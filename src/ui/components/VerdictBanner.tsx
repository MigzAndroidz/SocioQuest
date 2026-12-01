'use client'

import React, { useEffect } from 'react'
import type { DuelVerdictType } from '../../engine'

interface VerdictBannerProps {
  type: DuelVerdictType
  fasterPlayerName?: string
  player1Name?: string
  player2Name?: string
  displayDate?: string
  cardTitle?: string
  onComplete?: () => void
}

function headlineFor(
  type: DuelVerdictType,
  fasterPlayerName: string,
  player1Name: string,
  player2Name: string
): string {
  if (type === 'both-correct') {
    return `Both Correct! ${fasterPlayerName} +50 Speed Bonus ⚡`
  }
  if (type === 'player1-only') return `${player1Name} Only!`
  if (type === 'player2-only') return `${player2Name} Only!`
  return 'Both Missed'
}

/**
 * Archival parchment verdict. The completion timer lives in an effect so an
 * optional callback still typechecks, and cleanup prevents a second fire
 * when the banner leaves the screen.
 */
export const VerdictBanner: React.FC<VerdictBannerProps> = ({
  type,
  fasterPlayerName = 'Player 1',
  player1Name = 'Player 1',
  player2Name = 'Player 2',
  displayDate,
  cardTitle,
  onComplete,
}) => {
  useEffect(() => {
    const id = setTimeout(() => onComplete?.(), 1800)
    return () => clearTimeout(id)
  }, [onComplete])

  const headline = headlineFor(type, fasterPlayerName, player1Name, player2Name)

  return (
    <div
      role="status"
      className="relative mx-auto max-w-2xl overflow-hidden rounded-2xl border-2 border-[var(--sq-accent-gold)] bg-[var(--sq-bg-elevated)] p-4 shadow-[var(--sq-shadow-mystery)]"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'radial-gradient(circle at 12% 0%, color-mix(in srgb, var(--sq-accent-gold) 28%, transparent), transparent 46%), radial-gradient(circle at 100% 100%, color-mix(in srgb, var(--sq-ink-muted) 16%, transparent), transparent 42%)',
        }}
      />
      <div className="relative">
        <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--sq-accent-gold)]">
          {displayDate ? `Verdict · ${displayDate}` : 'Verdict'}
        </p>
        <h3 className="font-archival-serif mt-1 text-lg font-bold text-[var(--sq-ink-primary)] sm:text-xl">
          {headline}
        </h3>
        {cardTitle && (
          <p className="mt-1 text-sm font-semibold text-[var(--sq-ink-primary)]">
            {cardTitle}
          </p>
        )}
      </div>
    </div>
  )
}
