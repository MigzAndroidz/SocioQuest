'use client'

import React, { useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { readGuestChoice, rememberGuestChoice } from '../../state/entryChoice'
import { useAuthStore } from '../../state/authStore'
import { AuthModal } from './AuthModal'

const COVER_WIDTHS = [640, 960, 1280, 1920] as const

function coverSrc(width: number, ext: 'avif' | 'webp') {
  return `/assets/branding/cover/welcome-${width}.${ext}`
}

function coverSrcSet(ext: 'avif' | 'webp') {
  return COVER_WIDTHS.map((width) => `${coverSrc(width, ext)} ${width}w`).join(', ')
}

/**
 * Full-bleed welcome painting. Formats are pre-encoded because
 * `images.unoptimized` skips the Next.js image optimizer, so a
 * `<picture>` srcset is what actually ships AVIF and WebP.
 * The painting is decorative; the wordmark is live text.
 */
const WelcomeCoverArt: React.FC = () => (
  <div className="sq-welcome__art" aria-hidden="true">
    <picture>
      <source type="image/avif" sizes="100vw" srcSet={coverSrcSet('avif')} />
      <source type="image/webp" sizes="100vw" srcSet={coverSrcSet('webp')} />
      <img
        alt=""
        width={1920}
        height={988}
        sizes="100vw"
        src={coverSrc(1280, 'webp')}
        srcSet={coverSrcSet('webp')}
        fetchPriority="high"
        decoding="async"
        className="sq-welcome__img"
      />
    </picture>
    <div className="sq-welcome__veil" />
  </div>
)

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
      className="sq-welcome sq-focus-target"
    >
      <WelcomeCoverArt />
      <main className="sq-welcome__main sq-page-x pt-[var(--sq-safe-top)] pb-[var(--sq-safe-bottom)]">
        <div className="sq-welcome__copy">
          <h1 className="sq-welcome__wordmark">
            <span className="sq-welcome__socio">Socio</span>
            <span className="sq-welcome__quest">Quest</span>
          </h1>
          <p className="sq-welcome__subtitle">Philippine History Timeline Duel</p>
          <h2 id="welcome-title" className="sq-welcome__choice">
            Choose how to play
          </h2>
          <span className="sq-welcome__rule" aria-hidden="true" />
          <p id="welcome-description" className="sq-welcome__lead">
            {cloudConfigured
              ? 'Start a guest game now, or sign in to keep your streak and class ranking.'
              : 'Sign-in is not available on this copy. You can play as a guest.'}
          </p>

          <div
            className="sq-welcome__actions"
            role="group"
            aria-describedby="welcome-description"
          >
            <button
              type="button"
              onClick={onGuest}
              className="sq-welcome__guest min-h-[52px]"
            >
              Play as Guest
            </button>

            {cloudConfigured && (
              <button
                type="button"
                ref={loginRef}
                onClick={onLogin}
                className="sq-welcome__login min-h-[52px]"
              >
                Log In
              </button>
            )}
          </div>

          {cloudConfigured && (
            <button
              type="button"
              ref={signUpRef}
              onClick={onSignUp}
              className="sq-welcome__create min-h-[44px]"
            >
              Create Account
            </button>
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
      <div className="sq-welcome" aria-busy="true">
        <span className="sr-only">Loading SocioQuest</span>
        <WelcomeCoverArt />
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
