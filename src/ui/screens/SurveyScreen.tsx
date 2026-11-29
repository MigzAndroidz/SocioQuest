'use client'

import React, { useMemo, useState } from 'react'
import { CheckCircle2, ClipboardList, Send } from 'lucide-react'
import {
  POST_PLAY_INSTRUMENTS,
  type InstrumentDefinition,
  type LikertScore,
} from '../../research/instruments'
import type { ResearchSurveyRecord } from '../../research/logger'
import { useResearchStore } from '../../state/researchStore'

interface SurveyScreenProps {
  instruments?: readonly InstrumentDefinition[]
  participantCode: string
  sectionCode?: string | null
  onComplete?: (record: ResearchSurveyRecord) => void
  onBack?: () => void
}

const LIKERT_VALUES: readonly LikertScore[] = [1, 2, 3, 4, 5]

export const SurveyScreen: React.FC<SurveyScreenProps> = ({
  instruments = POST_PLAY_INSTRUMENTS,
  participantCode,
  sectionCode,
  onComplete,
  onBack,
}) => {
  const { submitSurvey, errorMessage, clearError } = useResearchStore()
  const [responses, setResponses] = useState<Record<string, LikertScore>>({})
  const [localError, setLocalError] = useState<string | null>(null)

  const allItems = useMemo(
    () => instruments.flatMap((inst) => inst.items),
    [instruments]
  )
  const answeredCount = allItems.filter(
    (item) => responses[item.id] !== undefined
  ).length

  const handleSelect = (itemId: string, value: LikertScore) => {
    setResponses((prev) => ({ ...prev, [itemId]: value }))
    setLocalError(null)
    clearError()
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const missingCount = allItems.length - answeredCount
    if (missingCount > 0) {
      setLocalError(
        `Please rate all ${allItems.length} statements (${missingCount} remaining).`
      )
      return
    }
    const record = submitSurvey({ responses })
    if (record) {
      onComplete?.(record)
    }
  }

  const displayedError = localError || errorMessage

  return (
    <section
      aria-labelledby="survey-screen-title"
      className="mx-auto w-full max-w-3xl rounded-2xl border border-[var(--sq-border-strong)] bg-[var(--sq-bg-surface)] p-5 sm:p-7 shadow-[var(--sq-shadow-mystery)]"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--sq-border-subtle)] pb-4">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.15em] text-[var(--sq-accent-gold)]">
            <ClipboardList className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Step 5 of 5 · Post-Play Evaluation</span>
          </p>
          <h2
            id="survey-screen-title"
            className="mt-1 font-archival-serif text-lg sm:text-xl font-bold text-[var(--sq-ink-primary)]"
          >
            Usability & Continuance Intention Questionnaire
          </h2>
          <p className="mt-0.5 text-xs text-[var(--sq-ink-muted)]">
            Participant <span className="font-mono font-semibold">{participantCode}</span>
            {sectionCode ? ` · ${sectionCode}` : ''} · 1 = Strongly Disagree to 5 = Strongly Agree
          </p>
        </div>

        <span className="rounded-full border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-elevated)] px-3 py-1.5 text-xs font-bold tabular-nums text-[var(--sq-ink-primary)]">
          {answeredCount}/{allItems.length} rated
        </span>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-6">
        {instruments.map((instrument, instIdx) => (
          <div
            key={instrument.id}
            className="space-y-3 rounded-xl border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-canvas)] p-4"
          >
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--sq-accent-crimson)]">
                Part {instIdx + 1} · {instrument.items.length} Items
              </p>
              <h3 className="font-archival-serif text-base font-bold text-[var(--sq-ink-primary)]">
                {instrument.title}
              </h3>
              <p className="mt-0.5 text-xs text-[var(--sq-ink-secondary)]">
                {instrument.instructions}
              </p>
            </div>

            <div className="space-y-3">
              {instrument.items.map((item, itemIdx) => {
                const selected = responses[item.id]
                return (
                  <div
                    key={item.id}
                    className="rounded-xl border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] p-3.5"
                  >
                    <p className="text-xs sm:text-sm font-medium leading-relaxed text-[var(--sq-ink-primary)]">
                      <span className="mr-1.5 font-bold text-[var(--sq-accent-gold)]">
                        {itemIdx + 1}.
                      </span>
                      {item.prompt}
                    </p>

                    <div
                      className="mt-2.5 grid grid-cols-5 gap-1.5"
                      role="radiogroup"
                      aria-label={item.prompt}
                    >
                      {LIKERT_VALUES.map((val) => {
                        const isPicked = selected === val
                        return (
                          <button
                            key={`${item.id}-${val}`}
                            type="button"
                            role="radio"
                            aria-checked={isPicked}
                            aria-label={`${instrument.scaleLabels[val - 1]}`}
                            onClick={() => handleSelect(item.id, val)}
                            className={`min-h-[44px] cursor-pointer rounded-lg border text-xs sm:text-sm font-bold transition-colors ${
                              isPicked
                                ? 'border-[var(--sq-accent-crimson)] bg-[var(--sq-accent-crimson)] text-white shadow-xs'
                                : 'border-[var(--sq-border-subtle)] bg-[var(--sq-bg-canvas)] text-[var(--sq-ink-secondary)] hover:border-[var(--sq-accent-gold)] hover:text-[var(--sq-ink-primary)]'
                            }`}
                          >
                            {val}
                          </button>
                        )
                      })}
                    </div>
                    <div className="mt-1 flex justify-between text-[10px] font-medium text-[var(--sq-ink-muted)]">
                      <span>Strongly Disagree</span>
                      <span>Neutral</span>
                      <span>Strongly Agree</span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        ))}

        {displayedError && (
          <p
            role="alert"
            className="rounded-xl border border-[var(--sq-accent-crimson)]/40 bg-[var(--sq-accent-crimson)]/10 px-3.5 py-2.5 text-xs font-medium text-[var(--sq-accent-crimson)]"
          >
            {displayedError}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--sq-border-subtle)] pt-4">
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              className="min-h-[44px] cursor-pointer rounded-xl border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-canvas)] px-3.5 py-2 text-xs font-semibold text-[var(--sq-ink-secondary)] hover:text-[var(--sq-ink-primary)]"
            >
              Back to Study Flow
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs text-[var(--sq-ink-muted)]">
              <CheckCircle2 className="h-4 w-4 text-[var(--sq-accent-emerald)]" />
              Saved locally even without internet.
            </span>
          )}

          <button
            type="submit"
            className="min-h-[46px] inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[var(--sq-accent-crimson)] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-90"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            <span>Submit Survey ({answeredCount}/{allItems.length})</span>
          </button>
        </div>
      </form>
    </section>
  )
}
