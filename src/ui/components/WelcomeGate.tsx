'use client'

import React, { useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { LogIn, UserRound } from 'lucide-react'
import { readGuestChoice, rememberGuestChoice } from '../../state/entryChoice'
import { useAuthStore } from '../../state/authStore'
import { ArchivalBackdrop } from './ArchivalBackdrop'
import { AuthModal } from './AuthModal'
import { HeroBrandLogo, WideLogo } from './BrandLogo'

interface WelcomeChoiceProps {
  cloudConfigured: boolean
  dialogRef?: React.Ref<HTMLDivElement>
  loginRef?: React.Ref<HTMLButtonElement>
  signUpRef?: React.Ref<HTMLButtonElement>
  onGuest: () => void
  onLogin: () => void
  onSignUp: () => void
}

export const WelcomeChoice: React.FC<WelcomeChoiceProps> = ({
  cloudConfigured,
  dialogRef,
  loginRef,
  signUpRef,
  onGuest,
  onLogin,
  onSignUp,
}) => {
  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-title"
      tabIndex={-1}
      className="sq-felt sq-focus-target relative box-border min-h-dvh w-full overflow-x-clip pt-[env(safe-area-inset-top)] outline-none"
    >
      <ArchivalBackdrop />
      <main className="relative z-10 mx-auto flex min-h-dvh w-full max-w-[var(--sq-menu-max)] flex-col justify-center sq-page-x py-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
        <HeroBrandLogo className="mb-4" />
        <h2
          id="welcome-title"
          className="font-archival-serif text-center text-xl font-bold text-[var(--sq-ink-primary)] sm:text-2xl"
        >
          Choose how to play
        </h2>
        <p
          id="welcome-description"
          className="mx-auto mt-2 max-w-sm text-center text-sm leading-relaxed text-[var(--sq-ink-secondary)]"
        >
          {cloudConfigured
            ? 'Start a guest game now, or sign in to keep your streak and class ranking.'
            : 'Sign-in is not available on this copy. You can play as a guest.'}
        </p>

        <div
          className="mx-auto mt-4 w-full max-w-sm space-y-3"
          role="group"
          aria-describedby="welcome-description"
        >
          <button
            type="button"
            onClick={onGuest}
            className="inline-flex min-h-[52px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-[var(--sq-accent-gold)]/85 bg-gradient-to-b from-[#991B1B] to-[#7F1D1D] px-4 py-3 font-archival-serif text-sm font-bold uppercase tracking-[0.08em] text-white shadow-[0_6px_18px_rgba(127,29,29,0.28)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-accent-gold)]"
          >
            <UserRound className="h-5 w-5 text-[var(--sq-accent-gold)]" aria-hidden="true" />
            Play as Guest
          </button>

          {cloudConfigured && (
            <>
              <button
                type="button"
                ref={loginRef}
                onClick={onLogin}
                className="inline-flex min-h-[52px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-[var(--sq-accent-gold)]/80 bg-[var(--sq-bg-surface)] px-4 py-3 font-archival-serif text-sm font-bold uppercase tracking-[0.08em] text-[var(--sq-ink-primary)] shadow-[var(--sq-shadow-card)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-accent-gold)]"
              >
                <LogIn className="h-5 w-5 text-[var(--sq-accent-gold)]" aria-hidden="true" />
                Log In
              </button>
              <button
                type="button"
                ref={signUpRef}
                onClick={onSignUp}
                className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center rounded-xl px-4 py-2 text-sm font-semibold text-[var(--sq-ink-secondary)] underline-offset-4 hover:text-[var(--sq-ink-primary)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-accent-gold)]"
              >
                Create Account
              </button>
            </>
          )}
        </div>
      </main>
    </div>
  )
}

export const WelcomeGate: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const pathname = usePathname()
  const isGradebook = pathname?.startsWith('/gradebook') ?? false
  const initAuth = useAuthStore((s) => s.initAuth)
  const user = useAuthStore((s) => s.user)
  const cloudConfigured = useAuthStore((s) => s.cloudConfigured)
  const authModalOpen = useAuthStore((s) => s.authModalOpen)
  const openAuthModal = useAuthStore((s) => s.openAuthModal)

  const [booted, setBooted] = useState(false)
  const [guest, setGuest] = useState(false)
  const dialogRef = useRef<HTMLDivElement>(null)
  const loginRef = useRef<HTMLButtonElement>(null)
  const returnFocus = useRef<HTMLElement | null>(null)

  useEffect(() => {
    let cancelled = false
    void initAuth().finally(() => {
      if (cancelled) return
      setGuest(readGuestChoice())
      setBooted(true)
    })
    return () => {
      cancelled = true
    }
  }, [initAuth])

  const showWelcome = booted && !isGradebook && !user && !guest

  useEffect(() => {
    if (!showWelcome || authModalOpen) return
    const target = returnFocus.current ?? dialogRef.current
    returnFocus.current = null
    target?.focus()
  }, [authModalOpen, showWelcome])

  if (isGradebook) return <>{children}</>

  if (!booted) {
    return (
      <div
        className="sq-felt relative flex min-h-dvh w-full items-center justify-center sq-page-x pt-[env(safe-area-inset-top)]"
        aria-busy="true"
      >
        <span className="sr-only">Loading SocioQuest</span>
        <ArchivalBackdrop />
        <WideLogo className="relative z-10 max-h-[120px] max-w-[240px]" />
      </div>
    )
  }

  if (!showWelcome) return <>{children}</>

  return (
    <>
      <WelcomeChoice
        cloudConfigured={cloudConfigured}
        dialogRef={dialogRef}
        loginRef={loginRef}
        onGuest={() => {
          rememberGuestChoice()
          setGuest(true)
        }}
        onLogin={() => {
          returnFocus.current = loginRef.current
          openAuthModal('signin')
        }}
        onSignUp={() => {
          returnFocus.current = loginRef.current
          openAuthModal('signup')
        }}
      />
      <AuthModal />
    </>
  )
}
