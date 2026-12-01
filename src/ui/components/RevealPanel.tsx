'use client'

import React from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { CheckCircle2, X } from 'lucide-react'
import type { HistoricalCard } from '../../engine'

interface CorrectToastProps {
  card: HistoricalCard | null
  onDismiss: () => void
}

export const CorrectFeedbackToast: React.FC<CorrectToastProps> = ({
  card,
  onDismiss,
}) => {
  const reducedMotion = useReducedMotion()

  return (
    <AnimatePresence>
      {card && (
        <motion.div
          key={`toast-${card.id}`}
          data-result="correct"
          role="status"
          initial={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reducedMotion ? 0 : 0.2 }}
          className="sq-feedback-scene mx-auto mb-1.5 max-w-[460px]"
        >
          <div className="sq-feedback-tilt sq-feedback-correct">
            <div className="sq-feedback-face px-3 py-1.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-start gap-2 min-w-0">
                  <CheckCircle2
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--sq-result-correct-ink)]"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 text-[11.5px] leading-snug">
                    <p className="font-bold text-[var(--sq-result-correct-ink)]">
                      Correct (+1) · {card.displayDate}
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-[var(--sq-ink-secondary)]">
                      {card.explanation}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onDismiss}
                  aria-label="Dismiss feedback"
                  className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center cursor-pointer rounded-full text-[var(--sq-ink-secondary)] hover:bg-[var(--sq-bg-elevated)] hover:text-[var(--sq-ink-primary)]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <span className="sq-placed-sheen" aria-hidden="true" />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

interface HistoricalNotePanelProps {
  card: HistoricalCard
  isRoundEnding: boolean
  onContinue: () => void
  /**
   * Consequence shown beside Wrong. Solo and Chapter spend a heart.
   * Modes that draw a card should pass "+1 card" instead.
   */
  penaltyLabel?: string
}

export const HistoricalNotePanel: React.FC<HistoricalNotePanelProps> = ({
  card,
  isRoundEnding,
  onContinue,
  penaltyLabel = '−1 ♥',
}) => {
  return (
    <div
      className="sq-feedback-scene mx-auto w-full max-w-[460px]"
      data-result="wrong"
    >
      <div className="sq-feedback-tilt sq-feedback-wrong">
        <div className="sq-feedback-face p-3.5 sm:p-4">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--sq-result-wrong-fill)] px-2 py-0.5 text-[10.5px] font-bold text-[var(--sq-result-on-fill)]">
              <X className="h-3 w-3 shrink-0" aria-hidden="true" />
              Wrong ({penaltyLabel}) · Placed in Order
            </span>
            <span className="rounded-full bg-[var(--sq-ink-primary)] px-2.5 py-0.5 text-[10.5px] font-bold text-[var(--sq-bg-canvas)]">
              {card.displayDate}
            </span>
          </div>

          <h3 className="mt-2 text-sm font-bold leading-snug text-[var(--sq-ink-primary)] sm:text-base">
            {card.title}
          </h3>
          <p className="mt-1 text-xs leading-snug text-[var(--sq-ink-secondary)] sm:text-[13px]">
            {card.explanation}
          </p>

          <div className="sticky bottom-[max(0.5rem,env(safe-area-inset-bottom))] z-10 mt-3 flex flex-col gap-2 border-t border-[var(--sq-border-subtle)] pt-2.5 pb-0.5 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-[11px] font-medium text-[var(--sq-ink-secondary)]">
              Moved to true chronological slot.
            </span>
            <button
              type="button"
              onClick={onContinue}
              autoFocus
              className="min-h-[44px] w-full sm:w-auto shrink-0 cursor-pointer rounded-xl bg-[var(--sq-ink-primary)] px-5 py-2 text-xs font-semibold text-[var(--sq-bg-canvas)] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-accent-gold)]"
            >
              {isRoundEnding ? 'View Results' : 'Continue'}
            </button>
          </div>
          <span className="sq-placed-sheen" aria-hidden="true" />
        </div>
      </div>
    </div>
  )
}

interface InspectedCardBannerProps {
  card: HistoricalCard | null
  onClose: () => void
}

export const InspectedCardBanner: React.FC<InspectedCardBannerProps> = ({
  card,
  onClose,
}) => {
  const reducedMotion = useReducedMotion()

  return (
    <AnimatePresence>
      {card && (
        <motion.div
          initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          className="mx-auto mt-2 w-full min-w-0 max-w-xl sq-page-x"
        >
          <div className="flex items-start justify-between gap-3 rounded-xl border border-[var(--sq-border-strong)] bg-[var(--sq-bg-surface)] px-4 py-2.5 text-xs shadow-sm">
            <div>
              <p className="font-bold text-[var(--sq-ink-primary)]">
                {card.displayDate} · {card.title}
              </p>
              <p className="mt-0.5 leading-relaxed text-[var(--sq-ink-secondary)]">
                {card.explanation}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close historical explanation"
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center cursor-pointer rounded-full text-[var(--sq-ink-muted)] hover:bg-[var(--sq-bg-elevated)] hover:text-[var(--sq-ink-primary)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
