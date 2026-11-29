'use client'

import React, { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Anchor,
  Check,
  ClipboardCheck,
  Copy,
  Flame,
  RotateCcw,
  Share2,
  Trophy,
  X,
} from 'lucide-react'
import { CHAPTER_METADATA } from '../data/events'
import {
  buildEmojiGrid,
  buildResearchCode,
  buildShareText,
  formatDuration,
  formatShortDate,
  getWinRate,
  MAX_LIVES,
  type ChapterNumber,
  type DailyStats,
  type GameMode,
  type PlacedCard,
} from '../utils/gameEngine'

interface ResultModalProps {
  open: boolean
  mode: GameMode
  chapter: ChapterNumber
  dateKey: string
  timeline: readonly PlacedCard[]
  guessHistory: readonly boolean[]
  livesRemaining: number
  elapsedSeconds: number
  totalMysteryCards: number
  dailyStats: DailyStats
  onClose: () => void
  onReplayChapter: () => void
}

export const ResultModal: React.FC<ResultModalProps> = ({
  open,
  mode,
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

  useEffect(() => {
    if (!open) return
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [open, onClose])

  const score = guessHistory.filter(Boolean).length
  const totalAttempted = guessHistory.length
  const accuracy =
    totalMysteryCards > 0 ? Math.round((score / totalMysteryCards) * 100) : 0
  const isVictory = livesRemaining > 0 && totalAttempted === totalMysteryCards
  const emojiGrid = buildEmojiGrid(guessHistory)
  const chapterMeta = CHAPTER_METADATA.find((c) => c.chapter === chapter)

  const shareText = buildShareText({
    mode,
    chapter,
    dateKey,
    score,
    totalCards: totalMysteryCards,
    livesRemaining,
    elapsedSeconds,
    guessHistory,
  })

  const researchCode = buildResearchCode({
    mode,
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
      setTimeout(() => setCopiedShare(false), 2000)
    } catch {
      setCopiedShare(false)
    }
  }

  const handleCopyResearchCode = async () => {
    try {
      await navigator.clipboard.writeText(researchCode)
      setCopiedCode(true)
      setTimeout(() => setCopiedCode(false), 2200)
    } catch {
      setCopiedCode(false)
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E293B]/50 p-3 sm:p-4 backdrop-blur-[2px]"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="result-modal-title"
            className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#DFD6C2] bg-[#FAF6EE] shadow-2xl"
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-3 border-b border-[#E6DFCE] bg-[#FFFDF8] px-5 py-4 sm:px-6">
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                    isVictory
                      ? 'bg-[#16A34A]/15 text-[#16A34A]'
                      : 'bg-[#B91C1C]/12 text-[#B91C1C]'
                  }`}
                >
                  <Trophy className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#9A7412]">
                    {mode === 'daily'
                      ? `Daily Quest · ${dateKey}`
                      : `Chapter ${chapter} · ${chapterMeta?.title ?? ''}`}
                  </p>
                  <h2
                    id="result-modal-title"
                    className="font-archival-serif text-lg sm:text-xl font-bold text-[#1E293B]"
                  >
                    {isVictory ? 'Timeline Mastered!' : 'Out of Hearts — Archive Completed'}
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close results"
                className="cursor-pointer rounded-full p-1.5 text-[#64748B] transition-colors hover:bg-[#EFE8D6] hover:text-[#1E293B]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4 sm:px-6">
              {/* Metrics Row */}
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <div className="rounded-xl border border-[#E6DFCE] bg-[#FFFDF8] p-3 text-center">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                    Score
                  </p>
                  <p className="mt-0.5 text-xl font-bold text-[#1E293B]">
                    {score}/{totalMysteryCards}
                  </p>
                </div>
                <div className="rounded-xl border border-[#E6DFCE] bg-[#FFFDF8] p-3 text-center">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                    Accuracy
                  </p>
                  <p className="mt-0.5 text-xl font-bold text-[#16A34A]">
                    {accuracy}%
                  </p>
                </div>
                <div className="rounded-xl border border-[#E6DFCE] bg-[#FFFDF8] p-3 text-center">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                    Time
                  </p>
                  <p className="mt-0.5 text-xl font-bold tabular-nums text-[#1E293B]">
                    {formatDuration(elapsedSeconds)}
                  </p>
                </div>
                <div className="rounded-xl border border-[#E6DFCE] bg-[#FFFDF8] p-3 text-center">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                    Hearts
                  </p>
                  <p className="mt-0.5 text-xl font-bold text-[#B91C1C]">
                    {livesRemaining}/{MAX_LIVES}
                  </p>
                </div>
              </div>

              {/* Emoji Timeline Grid + Daily Stats */}
              <div className="flex flex-col gap-3 rounded-xl border border-[#E6DFCE] bg-[#FFFDF8] p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                    Placement Sequence
                  </p>
                  <p
                    className="mt-1 text-xl tracking-[0.14em]"
                    aria-label={`Sequence: ${emojiGrid}`}
                  >
                    {emojiGrid || '—'}
                  </p>
                </div>

                {mode === 'daily' && (
                  <div className="flex items-center gap-4 border-t border-[#EFE8D6] pt-3 sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
                    <div className="text-center">
                      <p className="text-base font-bold text-[#1E293B]">
                        {dailyStats.gamesPlayed}
                      </p>
                      <p className="text-[10.5px] font-medium text-[#64748B]">
                        Played
                      </p>
                    </div>
                    <div className="text-center">
                      <p className="text-base font-bold text-[#1E293B]">
                        {getWinRate(dailyStats)}%
                      </p>
                      <p className="text-[10.5px] font-medium text-[#64748B]">
                        Win Rate
                      </p>
                    </div>
                    <div className="text-center">
                      <p className="inline-flex items-center gap-0.5 text-base font-bold text-[#C59B27]">
                        <Flame className="h-4 w-4" />
                        {dailyStats.currentStreak}
                      </p>
                      <p className="text-[10.5px] font-medium text-[#64748B]">
                        Streak
                      </p>
                    </div>
                    <div className="text-center">
                      <p className="text-base font-bold text-[#1E293B]">
                        {dailyStats.maxStreak}
                      </p>
                      <p className="text-[10.5px] font-medium text-[#64748B]">
                        Best
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Share & Research Code Buttons */}
              <div className="space-y-2">
                <div className="flex flex-col gap-2.5 sm:flex-row">
                  <button
                    type="button"
                    onClick={handleCopyShare}
                    className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#1E293B] px-4 py-2.5 text-sm font-semibold text-[#FAF6EE] transition-colors hover:bg-[#334155]"
                  >
                    {copiedShare ? (
                      <>
                        <Check className="h-4 w-4 text-[#4ADE80]" />
                        <span>Copied Share Summary!</span>
                      </>
                    ) : (
                      <>
                        <Share2 className="h-4 w-4 text-[#C59B27]" />
                        <span>Share Result</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyResearchCode}
                    className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#C59B27] bg-[#C59B27]/15 px-4 py-2.5 text-sm font-semibold text-[#1E293B] transition-colors hover:bg-[#C59B27]/25"
                  >
                    {copiedCode ? (
                      <>
                        <ClipboardCheck className="h-4 w-4 text-[#16A34A]" />
                        <span>Copied Research Code!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4 text-[#9A7412]" />
                        <span>Copy Research Code</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Visible Research Code Preview for URDO-RF-2026-001 */}
                <div className="rounded-lg border border-dashed border-[#D6CEBA] bg-[#F4EEE0] px-3 py-2 text-center">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                    URDO-RF-2026-001 Survey Telemetry
                  </p>
                  <code className="mt-0.5 block select-all break-all font-mono text-[11.5px] font-medium text-[#1E293B]">
                    {researchCode}
                  </code>
                </div>
              </div>

              {/* Scrollable Timeline Review */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                    Timeline Review ({timeline.length} Events in Chronological Order)
                  </h3>
                </div>
                <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
                  {timeline.map((entry) => {
                    const badgeClass = entry.isAnchor
                      ? 'bg-[#C59B27]/20 text-[#85620A] border-[#C59B27]/45'
                      : entry.wasCorrect
                        ? 'bg-[#16A34A]/15 text-[#15803D] border-[#16A34A]/35'
                        : 'bg-[#B91C1C]/12 text-[#B91C1C] border-[#B91C1C]/30'

                    return (
                      <div
                        key={entry.event.id}
                        className="rounded-xl border border-[#E6DFCE] bg-[#FFFDF8] p-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${badgeClass}`}
                          >
                            {entry.isAnchor ? (
                              <Anchor className="h-3 w-3" />
                            ) : entry.wasCorrect ? (
                              <Check className="h-3 w-3" />
                            ) : (
                              <X className="h-3 w-3" />
                            )}
                            {formatShortDate(entry.event.displayDate)}
                          </span>
                          <span className="text-[11px] font-medium text-[#64748B]">
                            {entry.event.category}
                          </span>
                        </div>
                        <p className="mt-1.5 text-sm font-semibold text-[#1E293B]">
                          {entry.event.title}
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-[#475569]">
                          {entry.event.fact}
                        </p>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="flex items-center justify-between gap-2 border-t border-[#E6DFCE] bg-[#FFFDF8] px-5 py-3 sm:px-6">
              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold text-[#475569] transition-colors hover:bg-[#EFE8D6] hover:text-[#1E293B]"
              >
                Inspect Timeline
              </button>

              {mode === 'chapter' && (
                <button
                  type="button"
                  onClick={onReplayChapter}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#B91C1C] px-4 py-2 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-[#991B1B]"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Replay Chapter {chapter}</span>
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
