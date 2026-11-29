'use client'

import React from 'react'
import {
  BookOpen,
  Calendar,
  Heart,
  Keyboard,
  MousePointerClick,
  X,
} from 'lucide-react'
import { Modal } from './Modal'

interface HowToPlayModalProps {
  open: boolean
  onClose: () => void
}

export const HowToPlayModal: React.FC<HowToPlayModalProps> = ({
  open,
  onClose,
}) => {
  return (
    <Modal open={open} labelledBy="how-to-play-title" onClose={onClose}>
      <div className="p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--sq-accent-gold)]">
              How to Play
            </p>
            <h2
              id="how-to-play-title"
              className="font-archival-serif mt-0.5 text-xl font-bold text-[var(--sq-ink-primary)]"
            >
              SocioQuest Timeline Rules
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close How to Play"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center cursor-pointer rounded-full text-[var(--sq-ink-muted)] transition-colors hover:bg-[var(--sq-bg-elevated)] hover:text-[var(--sq-ink-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-accent-gold)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-3 text-sm text-[var(--sq-ink-secondary)]">
          <div className="flex gap-3 rounded-xl border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] p-3.5">
            <MousePointerClick className="mt-0.5 h-5 w-5 shrink-0 text-[var(--sq-accent-gold)]" />
            <div>
              <p className="font-semibold text-[var(--sq-ink-primary)]">
                1. Place the Mystery Event in Order
              </p>
              <p className="mt-0.5 text-[13px] leading-relaxed">
                Read the <span className="font-semibold text-[var(--sq-ink-primary)]">?</span> card&apos;s
                clue and place it onto the timeline by tapping{' '}
                <span className="font-semibold">&lt; Earlier</span>, any{' '}
                <span className="font-semibold">+</span> slot, or{' '}
                <span className="font-semibold">Later &gt;</span> — or drag the card directly onto a slot.
              </p>
            </div>
          </div>

          <div className="flex gap-3 rounded-xl border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] p-3.5">
            <Heart className="mt-0.5 h-5 w-5 shrink-0 text-[var(--sq-accent-crimson)]" />
            <div>
              <p className="font-semibold text-[var(--sq-ink-primary)]">
                2. Protect Your 3 Hearts
              </p>
              <p className="mt-0.5 text-[13px] leading-relaxed">
                Correct placements reveal{' '}
                <span className="font-semibold text-[var(--sq-accent-emerald)]">✓ Correct</span>{' '}
                with a historical explanation. Mistakes cost{' '}
                <span className="font-semibold text-[var(--sq-accent-crimson)]">1 Heart</span>{' '}
                and slide the card into its true chronological spot with a Historical Note.
              </p>
            </div>
          </div>

          <div className="flex gap-3 rounded-xl border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] p-3.5">
            <Keyboard className="mt-0.5 h-5 w-5 shrink-0 text-[var(--sq-ink-primary)]" />
            <div>
              <p className="font-semibold text-[var(--sq-ink-primary)]">
                3. Full Keyboard Support
              </p>
              <p className="mt-0.5 text-[13px] leading-relaxed">
                Press <kbd className="rounded border border-[var(--sq-border-strong)] px-1.5 py-0.5 text-[11px]">Space</kbd> or{' '}
                <kbd className="rounded border border-[var(--sq-border-strong)] px-1.5 py-0.5 text-[11px]">Enter</kbd> on the mystery card (or click{' '}
                <span className="font-semibold">Keyboard Place</span>), choose a slot with{' '}
                <kbd className="rounded border border-[var(--sq-border-strong)] px-1.5 py-0.5 text-[11px]">←</kbd>{' '}
                <kbd className="rounded border border-[var(--sq-border-strong)] px-1.5 py-0.5 text-[11px]">→</kbd>, and press{' '}
                <kbd className="rounded border border-[var(--sq-border-strong)] px-1.5 py-0.5 text-[11px]">Enter</kbd> to confirm.
              </p>
            </div>
          </div>

          <div className="flex gap-3 rounded-xl border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] p-3.5">
            <Calendar className="mt-0.5 h-5 w-5 shrink-0 text-[var(--sq-accent-gold)]" />
            <div>
              <p className="font-semibold text-[var(--sq-ink-primary)]">
                4. Daily Quest &amp; Chapter Study
              </p>
              <p className="mt-0.5 text-[13px] leading-relaxed">
                <span className="font-semibold text-[var(--sq-ink-primary)]">Daily Quest</span>{' '}
                deals a seeded 9-card puzzle across 1869–1901.{' '}
                <span className="font-semibold text-[var(--sq-ink-primary)]">Chapter Study</span>{' '}
                lets you filter Chapters 1–4 by difficulty tier (1–3) and review missed events.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 rounded-xl bg-[var(--sq-bg-elevated)] px-3.5 py-2.5 text-xs text-[var(--sq-ink-secondary)]">
            <BookOpen className="h-4 w-4 shrink-0 text-[var(--sq-accent-gold)]" />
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
            className="min-h-[44px] cursor-pointer rounded-xl bg-[var(--sq-ink-primary)] px-5 py-2 text-sm font-semibold text-[var(--sq-bg-canvas)] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-accent-gold)]"
          >
            Start Playing
          </button>
        </div>
      </div>
    </Modal>
  )
}
