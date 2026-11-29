'use client'

import React, { useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { BookOpen, Calendar, Heart, MousePointerClick, X } from 'lucide-react'

interface HowToPlayModalProps {
  open: boolean
  onClose: () => void
}

export const HowToPlayModal: React.FC<HowToPlayModalProps> = ({
  open,
  onClose,
}) => {
  useEffect(() => {
    if (!open) return
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E293B]/45 p-4 backdrop-blur-[2px]"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="how-to-play-title"
            className="w-full max-w-lg rounded-2xl border border-[#DFD6C2] bg-[#FAF6EE] p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#9A7412]">
                  How to Play
                </p>
                <h2
                  id="how-to-play-title"
                  className="font-archival-serif mt-0.5 text-xl font-bold text-[#1E293B]"
                >
                  SocioQuest Timeline Rules
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close How to Play"
                className="cursor-pointer rounded-full p-1.5 text-[#64748B] transition-colors hover:bg-[#EAE2D0] hover:text-[#1E293B]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3.5 text-sm text-[#334155]">
              <div className="flex gap-3 rounded-xl border border-[#E6DFCE] bg-[#FFFDF8] p-3.5">
                <MousePointerClick className="mt-0.5 h-5 w-5 shrink-0 text-[#C59B27]" />
                <div>
                  <p className="font-semibold text-[#1E293B]">
                    1. Place the Mystery Event in Order
                  </p>
                  <p className="mt-0.5 text-[13px] leading-relaxed text-[#475569]">
                    Read the <span className="font-semibold text-[#1E293B]">?</span> card&apos;s
                    clue and place it onto the timeline by clicking{' '}
                    <span className="font-semibold">&lt; Earlier</span>, any{' '}
                    <span className="font-semibold">+</span> node, or{' '}
                    <span className="font-semibold">Later &gt;</span> — or by dragging the card directly onto a slot.
                  </p>
                </div>
              </div>

              <div className="flex gap-3 rounded-xl border border-[#E6DFCE] bg-[#FFFDF8] p-3.5">
                <Heart className="mt-0.5 h-5 w-5 shrink-0 text-[#B91C1C]" />
                <div>
                  <p className="font-semibold text-[#1E293B]">
                    2. Protect Your 3 Hearts
                  </p>
                  <p className="mt-0.5 text-[13px] leading-relaxed text-[#475569]">
                    Correct placements flip{' '}
                    <span className="font-semibold text-[#16A34A]">Emerald Green</span>{' '}
                    and reveal a historical takeaway. Mistakes cost{' '}
                    <span className="font-semibold text-[#B91C1C]">1 Heart</span> and slide
                    the card into its true chronological position so you learn the sequence.
                  </p>
                </div>
              </div>

              <div className="flex gap-3 rounded-xl border border-[#E6DFCE] bg-[#FFFDF8] p-3.5">
                <Calendar className="mt-0.5 h-5 w-5 shrink-0 text-[#1E293B]" />
                <div>
                  <p className="font-semibold text-[#1E293B]">
                    3. Daily Quest vs. Chapter Study
                  </p>
                  <p className="mt-0.5 text-[13px] leading-relaxed text-[#475569]">
                    <span className="font-semibold">Daily Quest</span> deals a seeded
                    9-card puzzle shared each day across 1869–1899 with streak tracking.{' '}
                    <span className="font-semibold">Chapter Study</span> lets you practice
                    each 12-card chapter from the Cavite Mutiny to the Malolos Republic.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 rounded-xl bg-[#F2EBD9]/75 px-3.5 py-2.5 text-xs text-[#475569]">
                <BookOpen className="h-4 w-4 shrink-0 text-[#9A7412]" />
                <span>
                  Capstone Study <span className="font-semibold">URDO-RF-2026-001</span> ·
                  First-Year Social Studies Philippine Revolution Timeline
                </span>
              </div>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer rounded-xl bg-[#1E293B] px-5 py-2 text-sm font-semibold text-[#FAF6EE] transition-colors hover:bg-[#334155]"
              >
                Start Playing
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
