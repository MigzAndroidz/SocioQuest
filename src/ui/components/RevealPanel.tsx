'use client'

import React from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { AlertCircle, CheckCircle2, X } from 'lucide-react'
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
          initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
          transition={{ duration: reducedMotion ? 0 : 0.18 }}
          className="mx-auto mb-2 max-w-[480px] rounded-xl border border-[var(--sq-accent-emerald)]/40 bg-[var(--sq-bg-surface)] px-3.5 py-2 shadow-sm"
          role="status"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2">
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sq-accent-emerald)]"
                aria-hidden="true"
              />
              <div className="text-xs">
                <p className="font-bold text-[var(--sq-accent-emerald)]">
                  Correct (+1) · {card.displayDate}
                </p>
                <p className="mt-0.5 leading-relaxed text-[var(--sq-ink-secondary)]">
                  {card.explanation}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss feedback"
              className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center cursor-pointer rounded-full text-[var(--sq-ink-muted)] hover:bg-[var(--sq-bg-elevated)] hover:text-[var(--sq-ink-primary)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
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
}

export const HistoricalNotePanel: React.FC<HistoricalNotePanelProps> = ({
  card,
  isRoundEnding,
  onContinue,
}) => {
  const reducedMotion = useReducedMotion()

  return (
    <motion.div
      key={`note-${card.id}`}
      initial={reducedMotion ? false : { opacity: 0, y: 14, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.97 }}
      transition={{ duration: reducedMotion ? 0 : 0.18 }}
      className="mx-auto w-full max-w-[460px] rounded-2xl border border-[var(--sq-accent-crimson)]/40 bg-[var(--sq-bg-surface)] p-5 shadow-[0_12px_30px_rgba(185,28,28,0.14)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--sq-accent-crimson)]/15 px-2.5 py-0.5 text-[11px] font-bold text-[var(--sq-accent-crimson)]">
          <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
          Wrong (−1 ♥) · Moved to True Position
        </span>
        <span className="rounded-full bg-[var(--sq-ink-primary)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--sq-bg-canvas)]">
          {card.displayDate}
        </span>
      </div>

      <h3 className="mt-2.5 text-base font-bold text-[var(--sq-ink-primary)]">
        {card.title}
      </h3>
      <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--sq-ink-secondary)]">
        {card.explanation}
      </p>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--sq-border-subtle)] pt-3">
        <span className="text-[11px] font-medium text-[var(--sq-ink-muted)]">
          Card inserted into its accurate chronological slot.
        </span>
        <button
          type="button"
          onClick={onContinue}
          autoFocus
          className="min-h-[44px] shrink-0 cursor-pointer rounded-xl bg-[var(--sq-ink-primary)] px-5 py-2 text-xs font-semibold text-[var(--sq-bg-canvas)] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-accent-gold)]"
        >
          {isRoundEnding ? 'View Results' : 'Continue'}
        </button>
      </div>
    </motion.div>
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
          className="mx-auto mt-1 w-full max-w-xl px-4"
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
              className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center cursor-pointer rounded-full text-[var(--sq-ink-muted)] hover:bg-[var(--sq-bg-elevated)] hover:text-[var(--sq-ink-primary)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
