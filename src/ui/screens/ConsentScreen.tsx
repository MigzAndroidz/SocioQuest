'use client'

import React, { useState } from 'react'
import {
  CheckCircle2,
  Compass,
  Play,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react'
import { CONSENT_DISCLOSURE } from '../../research/instruments'
import { useResearchStore } from '../../state/researchStore'

interface ConsentScreenProps {
  variant?: 'page' | 'modal'
  onConsentAccepted?: (opts: { startFullStudy: boolean }) => void
  onEnterDemoMode?: () => void
}

export const ConsentScreen: React.FC<ConsentScreenProps> = ({
  variant = 'page',
  onConsentAccepted,
  onEnterDemoMode,
}) => {
  const { acceptConsent, enterDemoMode, errorMessage, clearError } =
    useResearchStore()

  const [participantInput, setParticipantInput] = useState('')
  const [sectionInput, setSectionInput] = useState('')
  const [agreed, setAgreed] = useState(false)
  const [localError, setLocalError] = useState<string | null>(null)

  const handleSubmit = (startFullStudy: boolean) => {
    setLocalError(null)
    clearError()

    if (!agreed) {
      setLocalError(
        'Please confirm voluntary RA 10173 consent before starting a research session.'
      )
      return
    }

    const ok = acceptConsent({
      participantCode: participantInput,
      sectionCode: sectionInput || undefined,
      initialStep: startFullStudy ? 'pre-test' : 'play',
    })

    if (ok) {
      onConsentAccepted?.({ startFullStudy })
    }
  }

  const handleQuickDemo = () => {
    enterDemoMode()
    onEnterDemoMode?.()
  }

  const displayedError = localError || errorMessage

  return (
    <section
      aria-labelledby="consent-screen-title"
      className={`w-full ${
        variant === 'page'
          ? 'mx-auto max-w-2xl rounded-2xl border border-[var(--sq-border-strong)] bg-[var(--sq-bg-surface)] p-5 sm:p-7 shadow-[var(--sq-shadow-mystery)]'
          : 'flex max-h-[90dvh] flex-col overflow-y-auto p-5 sm:p-6'
      }`}
    >
      {/* Header + Quick Demo Bypass */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--sq-border-subtle)] pb-4">
        <div className="min-w-0 flex-1">
          <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.15em] text-[var(--sq-accent-gold)]">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{CONSENT_DISCLOSURE.studyCode} · RA 10173 Privacy Notice</span>
          </p>
          <h2
            id="consent-screen-title"
            className="mt-1 font-archival-serif text-lg sm:text-xl font-bold text-[var(--sq-ink-primary)]"
          >
            Informed Consent & Participant Session
          </h2>
        </div>

        <button
          type="button"
          onClick={handleQuickDemo}
          className="min-h-[44px] inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--sq-border-strong)] bg-[var(--sq-bg-elevated)] px-3.5 py-2 text-xs font-bold text-[var(--sq-ink-primary)] transition-colors hover:border-[var(--sq-accent-gold)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-accent-gold)]"
        >
          <Play
            className="h-3.5 w-3.5 text-[var(--sq-accent-gold)]"
            aria-hidden="true"
          />
          <span>Quick Demo / Practice Mode</span>
        </button>
      </div>

      {/* Plain-language RA 10173 Disclosure */}
      <div className="mt-4 space-y-3">
        <div className="rounded-xl border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-elevated)] p-3.5 sm:p-4">
          <p className="text-xs font-semibold leading-relaxed text-[var(--sq-ink-primary)]">
            {CONSENT_DISCLOSURE.title}
          </p>
          <p className="mt-1 text-[11px] font-bold uppercase tracking-wider text-[var(--sq-accent-crimson)]">
            {CONSENT_DISCLOSURE.legalBasis}
          </p>
          <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-[var(--sq-ink-secondary)]">
            {CONSENT_DISCLOSURE.summaryPoints.map((point) => (
              <li key={point} className="flex items-start gap-2">
                <CheckCircle2
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--sq-accent-emerald)]"
                  aria-hidden="true"
                />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </div>

        {displayedError && (
          <div
            role="alert"
            className="rounded-xl border border-[var(--sq-accent-crimson)]/45 bg-[var(--sq-accent-crimson)]/10 px-3.5 py-2.5 text-xs font-medium text-[var(--sq-accent-crimson)]"
          >
            {displayedError}
          </div>
        )}

        {/* Strictly Anonymous Code Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault()
            handleSubmit(true)
          }}
          className="space-y-3.5"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor={`sq-participant-${variant}`}
                className="block text-[11px] font-bold uppercase tracking-wider text-[var(--sq-ink-secondary)]"
              >
                Anonymous Participant Code *
              </label>
              <input
                id={`sq-participant-${variant}`}
                type="text"
                value={participantInput}
                onChange={(e) => {
                  setParticipantInput(e.target.value.toUpperCase())
                  if (displayedError) {
                    setLocalError(null)
                    clearError()
                  }
                }}
                maxLength={32}
                placeholder="e.g. BSED1A-01"
                autoComplete="off"
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--sq-border-strong)] bg-[var(--sq-bg-canvas)] px-3 py-2 font-mono text-sm font-semibold text-[var(--sq-ink-primary)] placeholder:font-sans placeholder:font-normal placeholder:text-[var(--sq-ink-muted)] focus:border-[var(--sq-accent-gold)] focus:outline-none"
              />
              <p className="mt-1 text-[11px] text-[var(--sq-ink-muted)]">
                Assigned by your instructor. Never enter your name, email, or student ID.
              </p>
            </div>

            <div>
              <label
                htmlFor={`sq-section-${variant}`}
                className="block text-[11px] font-bold uppercase tracking-wider text-[var(--sq-ink-secondary)]"
              >
                Section Code (Optional)
              </label>
              <input
                id={`sq-section-${variant}`}
                type="text"
                value={sectionInput}
                onChange={(e) => setSectionInput(e.target.value.toUpperCase())}
                maxLength={24}
                placeholder="e.g. BSED-SS-1A"
                autoComplete="off"
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--sq-border-strong)] bg-[var(--sq-bg-canvas)] px-3 py-2 font-mono text-sm text-[var(--sq-ink-primary)] placeholder:font-sans placeholder:text-[var(--sq-ink-muted)] focus:border-[var(--sq-accent-gold)] focus:outline-none"
              />
              <p className="mt-1 text-[11px] text-[var(--sq-ink-muted)]">
                Used only for optional section-level gradebook & cohort summaries.
              </p>
            </div>
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-canvas)] px-3.5 py-3">
            <input
              type="checkbox"
              checked={agreed}
              onChange={(e) => {
                setAgreed(e.target.checked)
                setLocalError(null)
              }}
              className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer accent-[var(--sq-accent-crimson)]"
            />
            <span className="text-xs leading-relaxed text-[var(--sq-ink-primary)]">
              I understand that SocioQuest collects <strong>zero personal identifiers</strong> and
              uses only my anonymous Participant Code under RA 10173. I voluntarily consent to
              participate in this study.
            </span>
          </label>

          <div className="flex flex-col gap-2.5 sm:flex-row">
            <button
              type="submit"
              className="min-h-[46px] flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--sq-accent-crimson)] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-accent-gold)]"
            >
              <Compass className="h-4 w-4" aria-hidden="true" />
              <span>Start Guided Study (Pre-Test → Play)</span>
            </button>

            {variant === 'modal' && (
              <button
                type="button"
                onClick={() => handleSubmit(false)}
                className="min-h-[46px] inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--sq-border-strong)] bg-[var(--sq-bg-canvas)] px-4 py-2.5 text-xs sm:text-sm font-semibold text-[var(--sq-ink-primary)] transition-colors hover:border-[var(--sq-accent-gold)]"
              >
                <UserCheck
                  className="h-4 w-4 text-[var(--sq-accent-emerald)]"
                  aria-hidden="true"
                />
                <span>Play Now With Code</span>
              </button>
            )}
          </div>
        </form>

        <p className="flex items-center gap-1.5 text-[11px] text-[var(--sq-ink-muted)]">
          <Sparkles className="h-3.5 w-3.5 shrink-0 text-[var(--sq-accent-gold)]" />
          <span>
            Panelists & casual visitors: click{' '}
            <strong>Quick Demo / Practice Mode</strong> above to explore immediately without
            logging research telemetry.
          </span>
        </p>
      </div>
    </section>
  )
}
