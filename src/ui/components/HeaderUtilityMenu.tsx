'use client'

import React, { useEffect, useRef, useState } from 'react'
import {
  Award,
  HelpCircle,
  Moon,
  SlidersHorizontal,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { useSoundStore } from '../../state/soundStore'
import { SoundToggleButton } from './SoundToggleButton'

interface HeaderUtilityMenuProps {
  theme: 'light' | 'dark'
  onToggleTheme: () => void
  onOpenLeaderboard: () => void
  onOpenHowToPlay: () => void
}

/**
 * Responsive utility actions (Leaderboard, Sound, Theme, Help).
 * Renders inline on sm+ screens and collapses into a single 44px popover
 * trigger on mobile so gameplay headers stay within 2 rows.
 */
export const HeaderUtilityMenu: React.FC<HeaderUtilityMenuProps> = ({
  theme,
  onToggleTheme,
  onOpenLeaderboard,
  onOpenHowToPlay,
}) => {
  const [open, setOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement | null>(null)
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const { muted, hydrateSound, toggleMuted } = useSoundStore()

  useEffect(() => {
    hydrateSound()
  }, [hydrateSound])

  useEffect(() => {
    if (!open) return
    const handleOutside = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        triggerRef.current?.focus()
      }
    }
    window.addEventListener('pointerdown', handleOutside)
    window.addEventListener('keydown', handleEsc)
    return () => {
      window.removeEventListener('pointerdown', handleOutside)
      window.removeEventListener('keydown', handleEsc)
    }
  }, [open])

  return (
    <>
      {/* Desktop / Tablet inline utility buttons */}
      <div className="hidden sm:inline-flex items-center gap-1.5">
        <button
          type="button"
          onClick={onOpenLeaderboard}
          aria-label="Open Leaderboard"
          title="Leaderboard"
          className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] text-[var(--sq-accent-gold)] shadow-2xs transition-colors hover:border-[var(--sq-accent-gold)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-accent-gold)]"
        >
          <Award className="h-4 w-4" aria-hidden="true" />
        </button>

        <SoundToggleButton />

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={
            theme === 'dark'
              ? 'Switch to light parchment theme'
              : 'Switch to dark archival theme'
          }
          title={
            theme === 'dark' ? 'Light Parchment Theme' : 'Dark Archival Theme'
          }
          className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] text-[var(--sq-ink-secondary)] shadow-2xs transition-colors hover:border-[var(--sq-accent-gold)] hover:text-[var(--sq-ink-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-accent-gold)]"
        >
          {theme === 'dark' ? (
            <Sun className="h-4 w-4 text-[var(--sq-accent-gold)]" />
          ) : (
            <Moon className="h-4 w-4" />
          )}
        </button>

        <button
          type="button"
          onClick={onOpenHowToPlay}
          aria-label="How to Play"
          title="How to Play"
          className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] text-[var(--sq-ink-secondary)] shadow-2xs transition-colors hover:border-[var(--sq-accent-gold)] hover:text-[var(--sq-ink-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-accent-gold)]"
        >
          <HelpCircle className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Mobile compact quick-actions trigger */}
      <div className="relative sm:hidden" ref={menuRef}>
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          aria-haspopup="menu"
          aria-label="More options"
          className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] text-[var(--sq-ink-secondary)] shadow-2xs transition-colors hover:border-[var(--sq-accent-gold)] hover:text-[var(--sq-ink-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-accent-gold)]"
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
        </button>

        {open && (
          <div
            role="menu"
            aria-label="Game options"
            className="absolute right-0 top-[calc(100%+8px)] z-50 w-52 space-y-1 rounded-2xl border border-[var(--sq-border-strong)] bg-[var(--sq-bg-surface)] p-1.5 text-xs shadow-xl"
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false)
                onOpenLeaderboard()
              }}
              className="flex min-h-[44px] w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left font-semibold text-[var(--sq-ink-primary)] hover:bg-[var(--sq-bg-elevated)]"
            >
              <Award className="h-4 w-4 text-[var(--sq-accent-gold)]" aria-hidden="true" />
              <span>Leaderboard</span>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={toggleMuted}
              className="flex min-h-[44px] w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left font-semibold text-[var(--sq-ink-primary)] hover:bg-[var(--sq-bg-elevated)]"
            >
              {muted ? (
                <VolumeX className="h-4 w-4 text-[var(--sq-ink-muted)]" aria-hidden="true" />
              ) : (
                <Volume2 className="h-4 w-4 text-[var(--sq-accent-gold)]" aria-hidden="true" />
              )}
              <span>{muted ? 'Unmute Sound' : 'Mute Sound'}</span>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onToggleTheme()
                setOpen(false)
              }}
              className="flex min-h-[44px] w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left font-semibold text-[var(--sq-ink-primary)] hover:bg-[var(--sq-bg-elevated)]"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4 text-[var(--sq-accent-gold)]" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{theme === 'dark' ? 'Light Parchment' : 'Dark Archival'}</span>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false)
                onOpenHowToPlay()
              }}
              className="flex min-h-[44px] w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left font-semibold text-[var(--sq-ink-primary)] hover:bg-[var(--sq-bg-elevated)]"
            >
              <HelpCircle className="h-4 w-4" aria-hidden="true" />
              <span>How to Play</span>
            </button>
          </div>
        )}
      </div>
    </>
  )
}
