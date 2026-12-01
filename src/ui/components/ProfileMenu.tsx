'use client'

import React, { useEffect, useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import { useRouter } from 'next/navigation'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  Award,
  BadgeCheck,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  LogIn,
  LogOut,
  UserCircle2,
} from 'lucide-react'
import { CHAPTERS, type ChapterId } from '../../data/cards.schema'
import { useAuthStore } from '../../state/authStore'
import { useLeaderboardStore } from '../../state/leaderboardStore'

const AuthModal = dynamic(
  () => import('./AuthModal').then((mod) => mod.AuthModal),
  { ssr: false }
)

const ProfileStatsModal = dynamic(
  () => import('./ProfileStatsModal').then((mod) => mod.ProfileStatsModal),
  { ssr: false }
)

interface ProfileMenuProps {
  onSelectChapter?: (chapter: ChapterId) => void
}

export const ProfileMenu: React.FC<ProfileMenuProps> = ({
  onSelectChapter,
}) => {
  const router = useRouter()
  const reducedMotion = useReducedMotion()
  const {
    initialized,
    user,
    progress,
    initAuth,
    openAuthModal,
    openProfileModal,
    logout,
  } = useAuthStore()
  const openLeaderboard = useLeaderboardStore((s) => s.openModal)

  const [menuOpen, setMenuOpen] = useState(false)
  const [archiveOpen, setArchiveOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!initialized) {
      void initAuth()
    }
  }, [initAuth, initialized])

  useEffect(() => {
    if (!menuOpen) return
    const handleOutside = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false)
        setArchiveOpen(false)
      }
    }
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false)
        setArchiveOpen(false)
      }
    }
    window.addEventListener('pointerdown', handleOutside)
    window.addEventListener('keydown', handleEsc)
    return () => {
      window.removeEventListener('pointerdown', handleOutside)
      window.removeEventListener('keydown', handleEsc)
    }
  }, [menuOpen])

  const handleChapterJump = (chapter: ChapterId) => {
    setMenuOpen(false)
    setArchiveOpen(false)
    if (onSelectChapter) {
      onSelectChapter(chapter)
    } else {
      router.push(`/play?chapter=${chapter}`)
    }
  }

  return (
    <>
      <div className="relative" ref={menuRef}>
        {!user ? (
          <button
            type="button"
            onClick={() => openAuthModal('signin')}
            aria-label="Sign in to save progress and verified leaderboard badge"
            className="inline-flex h-11 cursor-pointer items-center gap-1 rounded-full border border-[var(--sq-border-strong)] bg-[var(--sq-bg-surface)] px-2 sm:px-3.5 text-[11px] sm:text-xs font-semibold whitespace-nowrap text-[var(--sq-ink-primary)] shadow-2xs transition-colors hover:border-[var(--sq-accent-gold)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-accent-gold)]"
          >
            <LogIn
              className="h-3.5 w-3.5 text-[var(--sq-accent-gold)]"
              aria-hidden="true"
            />
            <span>Sign In</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            aria-label={`Account menu for ${user.displayName}`}
            title={`${user.displayName} (${user.email})`}
            className="relative inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-[var(--sq-ink-primary)] text-xs font-extrabold tracking-tight text-[var(--sq-bg-canvas)] ring-2 ring-[var(--sq-accent-gold)]/70 shadow-xs transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-accent-gold)]"
          >
            <span>{user.initials}</span>
          </button>
        )}

        <AnimatePresence>
          {menuOpen && user && (
            <motion.div
              role="menu"
              aria-label="Account Profile Menu"
              initial={reducedMotion ? false : { opacity: 0, y: -6, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4, scale: 0.97 }}
              transition={{ duration: 0.14 }}
              className="absolute right-0 top-[calc(100%+8px)] z-50 w-[min(18rem,calc(100vw-2.5rem))] rounded-2xl border border-[var(--sq-border-strong)] bg-[var(--sq-bg-surface)] p-2 shadow-xl"
            >
              {/* Player Header */}
              <div className="rounded-xl bg-[var(--sq-bg-elevated)]/80 px-3 py-2.5">
                <div className="flex items-center gap-1.5">
                  <p className="truncate text-sm font-bold text-[var(--sq-ink-primary)]">
                    {user.displayName}
                  </p>
                  {user.isVerified && (
                    <BadgeCheck
                      className="h-4 w-4 shrink-0 text-[var(--sq-accent-emerald)]"
                      aria-label="Verified Account"
                    />
                  )}
                </div>
                <p className="truncate text-[11px] text-[var(--sq-ink-muted)]">
                  {user.email}
                </p>
                {user.sectionCode && (
                  <span className="mt-1 inline-block rounded-full border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] px-2 py-0.5 text-[10px] font-bold text-[var(--sq-accent-gold)]">
                    Section {user.sectionCode}
                  </span>
                )}
              </div>

              <div className="my-1.5 border-t border-[var(--sq-border-subtle)]" />

              {/* Menu Actions */}
              <div className="space-y-0.5 text-xs">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false)
                    openProfileModal()
                  }}
                  className="flex min-h-[44px] w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left font-semibold text-[var(--sq-ink-primary)] transition-colors hover:bg-[var(--sq-bg-elevated)]"
                >
                  <UserCircle2 className="h-4 w-4 text-[var(--sq-accent-gold)]" />
                  <span>Profile &amp; Stats</span>
                </button>

                <div>
                  <button
                    type="button"
                    role="menuitem"
                    aria-expanded={archiveOpen}
                    onClick={() => setArchiveOpen((prev) => !prev)}
                    className="flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2 text-left font-semibold text-[var(--sq-ink-primary)] transition-colors hover:bg-[var(--sq-bg-elevated)]"
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <BookOpen className="h-4 w-4 text-[var(--sq-accent-crimson)]" />
                      <span>Chapter Archive</span>
                    </span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 text-[var(--sq-ink-muted)] transition-transform ${
                        archiveOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {archiveOpen && (
                    <div className="mt-1 space-y-1 rounded-xl border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-canvas)] p-1.5">
                      {CHAPTERS.map((ch) => {
                        const mastery =
                          progress.chapterMastery[ch.chapter as ChapterId]
                        const done = Boolean(mastery?.completed)
                        return (
                          <button
                            key={ch.chapter}
                            type="button"
                            onClick={() =>
                              handleChapterJump(ch.chapter as ChapterId)
                            }
                            className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-[11px] transition-colors hover:bg-[var(--sq-bg-elevated)]"
                          >
                            <span className="truncate font-semibold text-[var(--sq-ink-primary)]">
                              Ch.{ch.chapter}: {ch.title}
                            </span>
                            {done && (
                              <CheckCircle2
                                className="h-3.5 w-3.5 shrink-0 text-[var(--sq-accent-emerald)]"
                                aria-label="Completed"
                              />
                            )}
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false)
                    openLeaderboard({
                      mode: 'all',
                      chapter: 'all',
                      section: user.sectionCode ?? 'all',
                    })
                  }}
                  className="flex min-h-[44px] w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left font-semibold text-[var(--sq-ink-primary)] transition-colors hover:bg-[var(--sq-bg-elevated)]"
                >
                  <Award className="h-4 w-4 text-[var(--sq-accent-gold)]" />
                  <span>Class Leagues / Leaderboard</span>
                </button>
              </div>

              <div className="my-1.5 border-t border-[var(--sq-border-subtle)]" />

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false)
                  void logout()
                }}
                className="flex min-h-[44px] w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-[var(--sq-accent-crimson)] transition-colors hover:bg-[var(--sq-accent-crimson)]/10"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign Out</span>
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <AuthModal />
      <ProfileStatsModal onSelectChapter={onSelectChapter} />
    </>
  )
}
