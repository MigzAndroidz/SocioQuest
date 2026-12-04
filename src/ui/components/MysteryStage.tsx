'use client'

import React from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { RotateCcw, Trophy } from 'lucide-react'
import type { ChapterId, HistoricalCard } from '../../engine'
import type { PendingRevealNote } from '../../state/gameStore'
import { DraggableMysteryCard } from './Card'
import { CorrectFeedbackToast, HistoricalNotePanel } from './RevealPanel'

interface MysteryStageProps {
  uiMode: 'daily' | 'chapter'
  chapter: ChapterId
  dateKey: string
  activeCard: HistoricalCard | null
  correctToastCard: HistoricalCard | null
  pendingNote: PendingRevealNote | null
  roundFinished: boolean
  keyboardActive: boolean
  onToggleKeyboardPicker: () => void
  onDismissCorrectToast: () => void
  onDismissPendingNote: () => void
  onOpenResults: () => void
  onReplayChapter: () => void
}

export const MysteryStage: React.FC<MysteryStageProps> = ({
  uiMode,
  chapter,
  dateKey,
  activeCard,
  correctToastCard,
  pendingNote,
  roundFinished,
  keyboardActive,
  onToggleKeyboardPicker,
  onDismissCorrectToast,
  onDismissPendingNote,
  onOpenResults,
  onReplayChapter,
}) => {
  const reducedMotion = useReducedMotion()

  return (
    <section
      aria-label="Active Mystery Event Stage"
      className="sq-play-tray relative z-20 mx-auto w-full min-w-0 max-w-3xl sq-page-x pt-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:pb-4"
    >
      <CorrectFeedbackToast
        card={pendingNote ? null : correctToastCard}
        onDismiss={onDismissCorrectToast}
      />

      <AnimatePresence mode="wait">
        {pendingNote ? (
          <HistoricalNotePanel
            card={pendingNote.card}
            isRoundEnding={pendingNote.isRoundEnding}
            onContinue={onDismissPendingNote}
          />
        ) : roundFinished ? (
          <motion.div
            key="round-finished-banner"
            initial={reducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="mx-auto flex max-w-[460px] flex-col items-center gap-3 rounded-2xl border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] px-5 py-4 text-center shadow-sm"
          >
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--sq-accent-gold)]">
                {uiMode === 'daily'
                  ? `Daily Quest Complete · ${dateKey}`
                  : `Chapter ${chapter} Complete`}
              </p>
              <p className="mt-0.5 text-sm text-[var(--sq-ink-secondary)]">
                Click any card on the timeline above to review its date and historical explanation.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={onOpenResults}
                className="min-h-[44px] inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--sq-ink-primary)] px-4 py-2 text-xs font-semibold text-[var(--sq-bg-canvas)] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-accent-gold)]"
              >
                <Trophy
                  className="h-3.5 w-3.5 text-[var(--sq-accent-gold)]"
                  aria-hidden="true"
                />
                <span>Match Summary</span>
              </button>
              {uiMode === 'chapter' && (
                <button
                  type="button"
                  onClick={onReplayChapter}
                  className="min-h-[44px] inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--sq-border-strong)] bg-[var(--sq-bg-canvas)] px-4 py-2 text-xs font-semibold text-[var(--sq-ink-primary)] transition-colors hover:border-[var(--sq-accent-gold)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-accent-gold)]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Replay Chapter</span>
                </button>
              )}
            </div>
          </motion.div>
        ) : activeCard ? (
          <DraggableMysteryCard
            card={activeCard}
            keyboardActive={keyboardActive}
            onToggleKeyboardPicker={onToggleKeyboardPicker}
          />
        ) : null}
      </AnimatePresence>
    </section>
  )
}
