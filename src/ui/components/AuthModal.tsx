'use client'

import React, { useState } from 'react'
import {
  CheckCircle2,
  Cloud,
  HardDrive,
  Lock,
  Mail,
  Sparkles,
  User,
  Users,
  X,
} from 'lucide-react'
import { isGoogleOAuthEnabled } from '../../lib/supabaseAuth'
import { useAuthStore } from '../../state/authStore'
import { useGameStore } from '../../state/gameStore'
import { Modal } from './Modal'

export const AuthModal: React.FC = () => {
  const {
    authModalOpen,
    loading,
    cloudConfigured,
    authError,
    authNotice,
    closeAuthModal,
    clearAuthMessages,
    loginWithGoogle,
    loginWithEmail,
    registerWithEmail,
    loginOfflineStudent,
  } = useAuthStore()

  const syncDailyStatsFromStorage = useGameStore(
    (s) => s.syncDailyStatsFromStorage
  )

  const googleEnabled = isGoogleOAuthEnabled()

  const [tab, setTab] = useState<'signin' | 'signup'>('signin')
  const [displayName, setDisplayName] = useState('')
  const [sectionCode, setSectionCode] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!cloudConfigured) {
      const ok = await loginOfflineStudent({
        displayName: displayName || email.split('@')[0] || 'Student',
        email,
        sectionCode,
      })
      if (ok) syncDailyStatsFromStorage()
      return
    }

    if (tab === 'signin') {
      const ok = await loginWithEmail(email, password)
      if (ok) syncDailyStatsFromStorage()
    } else {
      const ok = await registerWithEmail({
        email,
        password,
        displayName,
        sectionCode,
      })
      if (ok) syncDailyStatsFromStorage()
    }
  }

  return (
    <Modal
      open={authModalOpen}
      labelledBy="auth-modal-title"
      maxWidthClass="max-w-md"
      onClose={closeAuthModal}
    >
      <div className="flex flex-col">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] px-5 py-4 sm:px-6">
          <div>
            <div className="flex items-center gap-2">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sq-accent-gold)]">
                Optional Account
              </p>
              <span className="inline-flex items-center gap-1 rounded-full border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-elevated)] px-2 py-0.5 text-[10px] font-semibold text-[var(--sq-ink-muted)]">
                {cloudConfigured ? (
                  <>
                    <Cloud className="h-3 w-3 text-[var(--sq-accent-emerald)]" />
                    <span>Supabase Cloud</span>
                  </>
                ) : (
                  <>
                    <HardDrive className="h-3 w-3" />
                    <span>Offline Mode</span>
                  </>
                )}
              </span>
            </div>
            <h2
              id="auth-modal-title"
              className="font-archival-serif mt-0.5 text-lg sm:text-xl font-bold text-[var(--sq-ink-primary)]"
            >
              Sign In to SocioQuest
            </h2>
          </div>

          <button
            type="button"
            onClick={closeAuthModal}
            aria-label="Close sign in dialog"
            className="min-h-[44px] min-w-[44px] inline-flex cursor-pointer items-center justify-center rounded-full text-[var(--sq-ink-muted)] hover:bg-[var(--sq-bg-elevated)] hover:text-[var(--sq-ink-primary)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-4 px-5 py-5 sm:px-6">
          <div className="flex items-start gap-2.5 rounded-xl border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-elevated)]/70 px-3.5 py-2.5 text-xs text-[var(--sq-ink-secondary)]">
            <Sparkles
              className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sq-accent-gold)]"
              aria-hidden="true"
            />
            <p className="leading-relaxed">
              Your guest streak and match history will merge automatically when you sign in, earning a{' '}
              <strong className="text-[var(--sq-ink-primary)]">verified badge</strong>{' '}
              on Class Leagues.
            </p>
          </div>

          {googleEnabled && (
            <>
              {/* Google OAuth Button */}
              <button
                type="button"
                disabled={loading}
                onClick={() => void loginWithGoogle()}
                className="min-h-[44px] flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl border border-[var(--sq-border-strong)] bg-[var(--sq-bg-surface)] px-4 py-2.5 text-sm font-semibold text-[var(--sq-ink-primary)] shadow-2xs transition-colors hover:border-[var(--sq-accent-gold)] disabled:opacity-50"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                  />
                </svg>
                <span>Continue with Google</span>
              </button>

              <div className="relative flex items-center py-0.5">
                <div className="flex-grow border-t border-[var(--sq-border-subtle)]" />
                <span className="mx-3 shrink-0 text-[10.5px] font-bold uppercase tracking-wider text-[var(--sq-ink-muted)]">
                  {cloudConfigured ? 'or with email' : 'or local student profile'}
                </span>
                <div className="flex-grow border-t border-[var(--sq-border-subtle)]" />
              </div>
            </>
          )}

          {cloudConfigured && (
            <div
              className="grid grid-cols-2 rounded-xl border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-elevated)] p-0.5 text-xs font-semibold"
              role="tablist"
            >
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'signin'}
                onClick={() => {
                  setTab('signin')
                  clearAuthMessages()
                }}
                className={`min-h-[44px] cursor-pointer rounded-lg transition-colors ${
                  tab === 'signin'
                    ? 'bg-[var(--sq-bg-surface)] text-[var(--sq-ink-primary)] shadow-2xs'
                    : 'text-[var(--sq-ink-muted)] hover:text-[var(--sq-ink-primary)]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'signup'}
                onClick={() => {
                  setTab('signup')
                  clearAuthMessages()
                }}
                className={`min-h-[44px] cursor-pointer rounded-lg transition-colors ${
                  tab === 'signup'
                    ? 'bg-[var(--sq-bg-surface)] text-[var(--sq-ink-primary)] shadow-2xs'
                    : 'text-[var(--sq-ink-muted)] hover:text-[var(--sq-ink-primary)]'
                }`}
              >
                Create Account
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3 text-xs">
            {(tab === 'signup' || !cloudConfigured) && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="auth-display-name"
                    className="block font-semibold text-[var(--sq-ink-secondary)]"
                  >
                    Display Name
                  </label>
                  <div className="relative mt-1">
                    <User
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--sq-ink-muted)]"
                      aria-hidden="true"
                    />
                    <input
                      id="auth-display-name"
                      type="text"
                      maxLength={60}
                      required
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="e.g., Maria Clara"
                      className="min-h-[42px] w-full rounded-xl border border-[var(--sq-border-strong)] bg-[var(--sq-bg-canvas)] pl-9 pr-3 py-2 text-sm text-[var(--sq-ink-primary)] focus:border-[var(--sq-accent-gold)] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="auth-section"
                    className="block font-semibold text-[var(--sq-ink-secondary)]"
                  >
                    Class Section (Optional)
                  </label>
                  <div className="relative mt-1">
                    <Users
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--sq-ink-muted)]"
                      aria-hidden="true"
                    />
                    <input
                      id="auth-section"
                      type="text"
                      maxLength={20}
                      value={sectionCode}
                      onChange={(e) => setSectionCode(e.target.value)}
                      placeholder="e.g., BSED-1A"
                      className="min-h-[42px] w-full rounded-xl border border-[var(--sq-border-strong)] bg-[var(--sq-bg-canvas)] pl-9 pr-3 py-2 text-sm text-[var(--sq-ink-primary)] focus:border-[var(--sq-accent-gold)] focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="block font-semibold text-[var(--sq-ink-secondary)]"
              >
                Email Address{!cloudConfigured && ' (Optional offline)'}
              </label>
              <div className="relative mt-1">
                <Mail
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--sq-ink-muted)]"
                  aria-hidden="true"
                />
                <input
                  id="auth-email"
                  type="email"
                  required={cloudConfigured}
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@university.edu.ph"
                  className="min-h-[42px] w-full rounded-xl border border-[var(--sq-border-strong)] bg-[var(--sq-bg-canvas)] pl-9 pr-3 py-2 text-sm text-[var(--sq-ink-primary)] focus:border-[var(--sq-accent-gold)] focus:outline-none"
                />
              </div>
            </div>

            {cloudConfigured && (
              <div>
                <label
                  htmlFor="auth-password"
                  className="block font-semibold text-[var(--sq-ink-secondary)]"
                >
                  Password
                </label>
                <div className="relative mt-1">
                  <Lock
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--sq-ink-muted)]"
                    aria-hidden="true"
                  />
                  <input
                    id="auth-password"
                    type="password"
                    required
                    minLength={6}
                    autoComplete={
                      tab === 'signin' ? 'current-password' : 'new-password'
                    }
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="min-h-[42px] w-full rounded-xl border border-[var(--sq-border-strong)] bg-[var(--sq-bg-canvas)] pl-9 pr-3 py-2 text-sm text-[var(--sq-ink-primary)] focus:border-[var(--sq-accent-gold)] focus:outline-none"
                  />
                </div>
              </div>
            )}

            {authError && (
              <p
                role="alert"
                className="rounded-lg border border-[var(--sq-accent-crimson)]/35 bg-[var(--sq-accent-crimson)]/10 px-3 py-2 text-xs font-medium text-[var(--sq-accent-crimson)]"
              >
                {authError}
              </p>
            )}

            {authNotice && (
              <p
                role="status"
                className="flex items-center gap-1.5 rounded-lg border border-[var(--sq-accent-emerald)]/35 bg-[var(--sq-accent-emerald)]/10 px-3 py-2 text-xs font-medium text-[var(--sq-accent-emerald)]"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{authNotice}</span>
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="min-h-[46px] mt-1 w-full cursor-pointer rounded-xl bg-[var(--sq-ink-primary)] px-4 py-2.5 text-sm font-semibold text-[var(--sq-bg-canvas)] transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {loading
                ? 'Connecting…'
                : !cloudConfigured
                  ? 'Save Local Student Profile & Merge Progress'
                  : tab === 'signin'
                    ? 'Sign In & Sync Progress'
                    : 'Create Account & Sync Progress'}
            </button>
          </form>

          <div className="pt-1 text-center">
            <button
              type="button"
              onClick={closeAuthModal}
              className="cursor-pointer text-xs font-semibold text-[var(--sq-ink-muted)] hover:text-[var(--sq-ink-primary)]"
            >
              Continue playing as Guest
            </button>
          </div>
        </div>
      </div>
    </Modal>
  )
}
