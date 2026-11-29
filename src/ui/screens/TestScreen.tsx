'use client'

import React, { useEffect, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock,
} from 'lucide-react'
import testsPayload from '../../data/tests.json'
import type { AssessmentItem } from '../../research/instruments'
import type { ResearchTestRecord } from '../../research/logger'
import { useResearchStore } from '../../state/researchStore'

interface TestScreenProps {
  testType: 'pre' | 'post'
  participantCode: string
  sectionCode?: string | null
  onComplete?: (record: ResearchTestRecord) => void
  onBack?: () => void
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const

export const TestScreen: React.FC<TestScreenProps> = ({
  testType,
  participantCode,
  sectionCode,
  onComplete,
  onBack,
}) => {
  const { submitTest } = useResearchStore()
  const items = (
    testType === 'pre' ? testsPayload.preTest : testsPayload.postTest
  ) as readonly AssessmentItem[]

  const [currentIndex, setCurrentIndex] = useState(0)
  const [answers, setAnswers] = useState<Record<string, number>>({})
  const [elapsedSec, setElapsedSec] = useState(0)
  const [validationError, setValidationError] = useState<string | null>(null)

  useEffect(() => {
    const id = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1)
    }, 1000)
    return () => window.clearInterval(id)
  }, [testType])

  const currentItem = items[currentIndex]
  const answeredCount = items.filter((item) => answers[item.id] !== undefined).length
  const unansweredIndices = items
    .map((item, idx) => (answers[item.id] === undefined ? idx + 1 : null))
    .filter((v): v is number => v !== null)

  const handleSelectOption = (itemId: string, optionIdx: number) => {
    setAnswers((prev) => ({ ...prev, [itemId]: optionIdx }))
    setValidationError(null)
  }

  const handleSubmit = () => {
    if (unansweredIndices.length > 0) {
      setValidationError(
        `Please answer all 10 items before submitting. Remaining: #${unansweredIndices.join(', #')}.`
      )
      return
    }
    const record = submitTest({
      testType,
      answers,
      durationSec: elapsedSec,
    })
    if (record) {
      onComplete?.(record)
    }
  }

  const mins = String(Math.floor(elapsedSec / 60)).padStart(2, '0')
  const secs = String(elapsedSec % 60).padStart(2, '0')

  return (
    <section
      aria-labelledby="test-screen-title"
      className="mx-auto w-full max-w-2xl rounded-2xl border border-[var(--sq-border-strong)] bg-[var(--sq-bg-surface)] p-5 sm:p-7 shadow-[var(--sq-shadow-mystery)]"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--sq-border-subtle)] pb-4">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.15em] text-[var(--sq-accent-gold)]">
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {testType === 'pre'
                ? 'Step 2 of 5 · Pre-Test Baseline'
                : 'Step 4 of 5 · Post-Test Assessment'}
            </span>
          </p>
          <h2
            id="test-screen-title"
            className="mt-1 font-archival-serif text-lg sm:text-xl font-bold text-[var(--sq-ink-primary)]"
          >
            {testType === 'pre'
              ? 'Philippine Revolution Knowledge Pre-Test'
              : 'Philippine Revolution Knowledge Post-Test'}
          </h2>
          <p className="mt-0.5 text-xs text-[var(--sq-ink-muted)]">
            Participant <span className="font-mono font-semibold">{participantCode}</span>
            {sectionCode ? ` · ${sectionCode}` : ''} · {answeredCount}/{items.length} answered
          </p>
        </div>

        <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-elevated)] px-3 py-1.5 text-xs font-semibold tabular-nums text-[var(--sq-ink-primary)]">
          <Clock className="h-3.5 w-3.5 text-[var(--sq-accent-gold)]" aria-hidden="true" />
          <span>
            {mins}:{secs}
          </span>
        </div>
      </div>

      {/* Question Navigator Pills */}
      <div
        className="mt-4 grid grid-cols-5 gap-1.5 sm:grid-cols-10"
        role="navigation"
        aria-label="Test item navigation"
      >
        {items.map((item, idx) => {
          const isCurrent = idx === currentIndex
          const isAnswered = answers[item.id] !== undefined
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setCurrentIndex(idx)}
              aria-current={isCurrent ? 'step' : undefined}
              aria-label={`Question ${idx + 1}${isAnswered ? ', answered' : ', unanswered'}`}
              className={`min-h-[38px] cursor-pointer rounded-lg border text-xs font-bold transition-colors ${
                isCurrent
                  ? 'border-[var(--sq-accent-crimson)] bg-[var(--sq-accent-crimson)] text-white'
                  : isAnswered
                    ? 'border-[var(--sq-accent-emerald)]/50 bg-[var(--sq-accent-emerald)]/12 text-[var(--sq-accent-emerald)]'
                    : 'border-[var(--sq-border-subtle)] bg-[var(--sq-bg-canvas)] text-[var(--sq-ink-secondary)] hover:border-[var(--sq-accent-gold)]'
              }`}
            >
              {idx + 1}
            </button>
          )
        })}
      </div>

      {/* Active Question */}
      {currentItem && (
        <div className="mt-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="rounded-full bg-[var(--sq-bg-elevated)] px-2.5 py-1 text-[11px] font-bold text-[var(--sq-accent-gold)]">
              Item {currentIndex + 1} of {items.length} · Chapter {currentItem.chapter}
            </span>
            <span className="text-[11px] font-medium text-[var(--sq-ink-muted)]">
              {currentItem.competency}
            </span>
          </div>

          <p className="text-sm sm:text-base font-semibold leading-relaxed text-[var(--sq-ink-primary)]">
            {currentItem.prompt}
          </p>

          <div className="space-y-2.5" role="radiogroup" aria-label={currentItem.prompt}>
            {currentItem.options.map((option, optIdx) => {
              const selected = answers[currentItem.id] === optIdx
              return (
                <button
                  key={`${currentItem.id}-opt-${optIdx}`}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => handleSelectOption(currentItem.id, optIdx)}
                  className={`flex min-h-[48px] w-full cursor-pointer items-start gap-3 rounded-xl border px-3.5 py-3 text-left text-xs sm:text-sm transition-all ${
                    selected
                      ? 'border-[var(--sq-accent-gold)] bg-[var(--sq-accent-gold)]/14 font-semibold text-[var(--sq-ink-primary)] shadow-xs'
                      : 'border-[var(--sq-border-subtle)] bg-[var(--sq-bg-canvas)] text-[var(--sq-ink-primary)] hover:border-[var(--sq-border-strong)] hover:bg-[var(--sq-bg-elevated)]'
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                      selected
                        ? 'bg-[var(--sq-accent-gold)] text-[var(--sq-accent-gold-ink)]'
                        : 'border border-[var(--sq-border-strong)] bg-[var(--sq-bg-surface)] text-[var(--sq-ink-secondary)]'
                    }`}
                  >
                    {OPTION_LETTERS[optIdx]}
                  </span>
                  <span className="min-w-0 flex-1 leading-relaxed">{option}</span>
                  {selected && (
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-[var(--sq-accent-emerald)]"
                      aria-hidden="true"
                    />
                  )}
                </button>
              )
            })}
          </div>
        </div>
      )}

      {validationError && (
        <p
          role="alert"
          className="mt-4 rounded-xl border border-[var(--sq-accent-crimson)]/40 bg-[var(--sq-accent-crimson)]/10 px-3.5 py-2.5 text-xs font-medium text-[var(--sq-accent-crimson)]"
        >
          {validationError}
        </p>
      )}

      {/* Footer Navigation */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--sq-border-subtle)] pt-4">
        <div className="flex items-center gap-2">
          {onBack && currentIndex === 0 && (
            <button
              type="button"
              onClick={onBack}
              className="min-h-[44px] cursor-pointer rounded-xl border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-canvas)] px-3.5 py-2 text-xs font-semibold text-[var(--sq-ink-secondary)] hover:text-[var(--sq-ink-primary)]"
            >
              Back
            </button>
          )}
          <button
            type="button"
            disabled={currentIndex === 0}
            onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
            className="min-h-[44px] inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-canvas)] px-3.5 py-2 text-xs font-semibold text-[var(--sq-ink-primary)] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Previous</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          {currentIndex < items.length - 1 ? (
            <button
              type="button"
              onClick={() =>
                setCurrentIndex((prev) => Math.min(items.length - 1, prev + 1))
              }
              className="min-h-[44px] inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--sq-ink-primary)] px-4 py-2 text-xs sm:text-sm font-semibold text-[var(--sq-bg-canvas)] hover:opacity-90"
            >
              <span>Next Item</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              className="min-h-[44px] inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--sq-accent-crimson)] px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-sm hover:opacity-90"
            >
              <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
              <span>
                Submit {testType === 'pre' ? 'Pre-Test' : 'Post-Test'} ({answeredCount}/
                {items.length})
              </span>
            </button>
          )}
        </div>
      </div>
    </section>
  )
}
