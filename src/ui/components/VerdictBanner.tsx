'use client'

import React, { useEffect } from 'react'
import { Check, X } from 'lucide-react'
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
  const tone =
    type === 'both-missed' ? 'wrong' : type === 'both-correct' ? 'correct' : 'split'

  return (
    <div
      role="status"
      data-result={tone === 'split' ? 'split' : tone}
      className="sq-feedback-scene relative mx-auto max-w-2xl"
    >
      <div className={`sq-feedback-tilt sq-feedback-${tone}`}>
        <div className="sq-feedback-face p-4">
          <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--sq-accent-gold)]">
            {tone === 'wrong' ? (
              <X className="h-3.5 w-3.5 text-[var(--sq-result-wrong-ink)]" aria-hidden="true" />
            ) : tone === 'correct' ? (
              <Check className="h-3.5 w-3.5 text-[var(--sq-result-correct-ink)]" aria-hidden="true" />
            ) : (
              <>
                <Check className="h-3.5 w-3.5 text-[var(--sq-result-correct-ink)]" aria-hidden="true" />
                <X className="h-3.5 w-3.5 text-[var(--sq-result-wrong-ink)]" aria-hidden="true" />
              </>
            )}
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
          <span className="sq-placed-sheen" aria-hidden="true" />
        </div>
      </div>
    </div>
  )
}
