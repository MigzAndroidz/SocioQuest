'use client'

import React, { useEffect, useState } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Award,
  BookOpen,
  Bot,
  Calendar,
  ChevronRight,
  HelpCircle,
  Moon,
  Sun,
  Users,
} from 'lucide-react'
import { CHAPTERS, type ChapterId } from '../../data/cards.schema'
import { useLeaderboardStore } from '../../state/leaderboardStore'
import { useThemeStore } from '../../state/themeStore'
import { ArchivalBackdrop } from '../components/ArchivalBackdrop'
import { HeroBrandLogo } from '../components/BrandLogo'
import { ProfileMenu } from '../components/ProfileMenu'
import { SoundToggleButton } from '../components/SoundToggleButton'

const HowToPlayModal = dynamic(
  () => import('../components/HowToPlayModal').then((mod) => mod.HowToPlayModal),
  { ssr: false }
)

const LeaderboardModal = dynamic(
  () =>
    import('../components/LeaderboardModal').then((mod) => mod.LeaderboardModal),
  { ssr: false }
)

export const MainMenu: React.FC = () => {
  const router = useRouter()
  const { theme, hydrateTheme, toggleTheme } = useThemeStore()
  const openLeaderboard = useLeaderboardStore((s) => s.openModal)
  const hydrateLeaderboard = useLeaderboardStore((s) => s.hydrateLocal)

  const [selectedChapter, setSelectedChapter] = useState<ChapterId>(1)
  const [showHowToPlay, setShowHowToPlay] = useState(false)

  useEffect(() => {
    hydrateTheme()
    hydrateLeaderboard()
  }, [hydrateLeaderboard, hydrateTheme])

  const selectedChapterMeta = CHAPTERS.find(
    (c) => c.chapter === selectedChapter
  )

  const handleLaunchChapter = () => {
    router.push(`/play?chapter=${selectedChapter}`)
  }

  return (
    <div className="sq-felt relative box-border min-h-dvh w-full max-w-full overflow-x-clip pt-[env(safe-area-inset-top)]">
      <ArchivalBackdrop />

      <div className="relative z-10 flex min-h-dvh flex-col justify-between sq-page-x pt-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:py-6">
        {/* Top-Right HUD */}
        <header className="mx-auto flex w-full max-w-6xl items-center justify-end gap-2">
          <div className="flex max-w-full flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => openLeaderboard({ mode: 'all', chapter: 'all' })}
              aria-label="Open Leaderboard"
              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[var(--sq-border-strong)] bg-[var(--sq-bg-surface)] text-xs font-semibold text-[var(--sq-ink-primary)] shadow-2xs transition-colors hover:border-[var(--sq-accent-gold)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-accent-gold)] sm:w-auto sm:px-3.5"
            >
              <Award
                className="h-4 w-4 text-[var(--sq-accent-gold)]"
                aria-hidden="true"
              />
              <span className="hidden sm:inline">Leaderboard</span>
            </button>

            <SoundToggleButton />

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                theme === 'dark'
                  ? 'Switch to light parchment theme'
                  : 'Switch to dark archival theme'
              }
              title={
                theme === 'dark'
                  ? 'Light Parchment Theme'
                  : 'Dark Archival Theme'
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
              onClick={() => setShowHowToPlay(true)}
              aria-label="How to Play"
              title="How to Play"
              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] text-[var(--sq-ink-secondary)] shadow-2xs transition-colors hover:border-[var(--sq-accent-gold)] hover:text-[var(--sq-ink-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-accent-gold)]"
            >
              <HelpCircle className="h-4 w-4" />
            </button>

            <ProfileMenu
              onSelectChapter={(ch) => router.push(`/play?chapter=${ch}`)}
            />
          </div>
        </header>

        {/* Center Hero Logo & Tactile Mode Buttons */}
        <main className="mx-auto flex w-full max-w-[var(--sq-menu-max)] flex-1 flex-col items-center justify-center py-5 sm:py-8">
          <HeroBrandLogo className="mb-5 w-full sm:mb-6" />

          {/* Four Ornate Tactile Mode Buttons */}
          <nav
            aria-label="Game Modes"
            className="w-full space-y-3"
          >
            {/* 1. Play Daily Quest */}
            <Link
              href="/play?mode=daily"
              className="group relative flex min-h-[58px] w-full items-center justify-between gap-3 rounded-xl border-2 border-[var(--sq-accent-gold)]/85 bg-gradient-to-b from-[#991B1B] to-[#7F1D1D] p-4 text-white shadow-[0_6px_18px_rgba(127,29,29,0.28)] transition-all hover:-translate-y-0.5 hover:border-[var(--sq-accent-gold)] hover:shadow-[0_10px_24px_rgba(127,29,29,0.34)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-accent-gold)]"
            >
              <span className="flex items-center gap-3">
                <Calendar
                  className="h-5 w-5 shrink-0 text-[var(--sq-accent-gold)]"
                  aria-hidden="true"
                />
                <span className="font-archival-serif text-sm sm:text-base font-bold uppercase tracking-[0.08em]">
                  Play Daily Quest
                </span>
              </span>
              <ChevronRight
                className="h-4 w-4 shrink-0 text-[var(--sq-accent-gold)] transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>

            {/* 2. Chapter Study with Inline Selector */}
            <div className="rounded-xl border-2 border-[var(--sq-accent-gold)]/80 bg-[var(--sq-bg-surface)] p-4 shadow-[var(--sq-shadow-card)]">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-archival-serif text-xs font-bold uppercase tracking-[0.1em] text-[var(--sq-accent-crimson)]">
                  <BookOpen className="h-3.5 w-3.5 text-[var(--sq-accent-gold)]" aria-hidden="true" />
                  <span>Chapter Study</span>
                </span>
                <span className="text-[11px] font-medium text-[var(--sq-ink-muted)]">
                  {selectedChapterMeta?.eraSpan}
                </span>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <select
                  aria-label="Select Chapter for Study"
                  value={selectedChapter}
                  onChange={(e) =>
                    setSelectedChapter(Number(e.target.value) as ChapterId)
                  }
                  className="min-h-[48px] flex-1 min-w-0 cursor-pointer rounded-lg border border-[var(--sq-border-strong)] bg-[var(--sq-bg-canvas)] px-3 py-2 text-xs sm:text-sm font-semibold text-[var(--sq-ink-primary)] focus:border-[var(--sq-accent-gold)] focus:outline-none"
                >
                  {CHAPTERS.map((ch) => (
                    <option key={ch.chapter} value={ch.chapter}>
                      Chapter {ch.chapter}: {ch.title}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={handleLaunchChapter}
                  className="min-h-[48px] w-full shrink-0 cursor-pointer inline-flex items-center justify-center gap-1 rounded-lg bg-[#7F1D1D] px-4 py-2 font-archival-serif text-xs font-bold uppercase tracking-wider text-white shadow-xs transition-colors hover:bg-[#991B1B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-accent-gold)] sm:w-auto"
                >
                  <span>Play</span>
                  <ChevronRight className="h-3.5 w-3.5 text-[var(--sq-accent-gold)]" aria-hidden="true" />
                </button>
              </div>

              {selectedChapterMeta?.subtitle && (
                <p className="mt-2.5 text-xs leading-relaxed text-[var(--sq-ink-secondary)]">
                  {selectedChapterMeta.subtitle}
                </p>
              )}
            </div>

            {/* 3. Vs AI Mode */}
            <Link
              href="/vs-ai"
              className="group relative flex min-h-[58px] w-full items-center justify-between gap-3 rounded-xl border-2 border-[var(--sq-accent-gold)]/85 bg-gradient-to-b from-[#991B1B] to-[#7F1D1D] p-4 text-white shadow-[0_6px_18px_rgba(127,29,29,0.28)] transition-all hover:-translate-y-0.5 hover:border-[var(--sq-accent-gold)] hover:shadow-[0_10px_24px_rgba(127,29,29,0.34)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-accent-gold)]"
            >
              <span className="flex items-center gap-3">
                <Bot
                  className="h-5 w-5 shrink-0 text-[var(--sq-accent-gold)]"
                  aria-hidden="true"
                />
                <span className="font-archival-serif text-sm sm:text-base font-bold uppercase tracking-[0.08em]">
                  Vs AI Mode
                </span>
              </span>
              <ChevronRight
                className="h-4 w-4 shrink-0 text-[var(--sq-accent-gold)] transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>

            {/* 4. Multiplayer */}
            <Link
              href="/multiplayer"
              className="group relative flex min-h-[58px] w-full items-center justify-between gap-3 rounded-xl border-2 border-[var(--sq-accent-gold)]/85 bg-gradient-to-b from-[#991B1B] to-[#7F1D1D] p-4 text-white shadow-[0_6px_18px_rgba(127,29,29,0.28)] transition-all hover:-translate-y-0.5 hover:border-[var(--sq-accent-gold)] hover:shadow-[0_10px_24px_rgba(127,29,29,0.34)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-accent-gold)]"
            >
              <span className="flex items-center gap-3">
                <Users
                  className="h-5 w-5 shrink-0 text-[var(--sq-accent-gold)]"
                  aria-hidden="true"
                />
                <span className="font-archival-serif text-sm sm:text-base font-bold uppercase tracking-[0.08em]">
                  Multiplayer
                </span>
              </span>
              <ChevronRight
                className="h-4 w-4 shrink-0 text-[var(--sq-accent-gold)] transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </nav>
        </main>

        <div className="h-2" aria-hidden="true" />
      </div>

      <HowToPlayModal
        open={showHowToPlay}
        onClose={() => setShowHowToPlay(false)}
      />

      <LeaderboardModal />
    </div>
  )
}
