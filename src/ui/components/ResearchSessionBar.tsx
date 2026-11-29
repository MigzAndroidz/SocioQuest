'use client'

import React, { useEffect } from 'react'
import Link from 'next/link'
import { ArrowRight, CheckCircle2, CloudOff, FlaskConical } from 'lucide-react'
import { useResearchStore } from '../../state/researchStore'

/**
 * Unobtrusive session banner rendered when an anonymous Research Participant
 * is actively logging moves, offering one-click return to /study (Post-Test & Survey).
 */
export const ResearchSessionBar: React.FC = () => {
  const {
    initialized,
    sessionMode,
    participantCode,
    sectionCode,
    participantMovesCount,
    queueStats,
    syncStatus,
    hydrateSession,
  } = useResearchStore()

  useEffect(() => {
    if (!initialized) {
      hydrateSession()
    }
  }, [hydrateSession, initialized])

  if (!initialized || sessionMode !== 'research' || !participantCode) {
    return null
  }

  return (
    <div className="border-b border-[var(--sq-border-subtle)] bg-[var(--sq-bg-elevated)]/85 px-3 py-1.5 text-xs sm:px-6">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-[var(--sq-ink-primary)]">
          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--sq-accent-crimson)]/15 px-2.5 py-0.5 text-[11px] font-bold text-[var(--sq-accent-crimson)]">
            <FlaskConical className="h-3 w-3" aria-hidden="true" />
            <span>Study Session</span>
          </span>
          <span className="font-mono font-bold">{participantCode}</span>
          {sectionCode && (
            <span className="text-[11px] text-[var(--sq-ink-muted)]">
              ({sectionCode})
            </span>
          )}
          <span className="text-[11px] text-[var(--sq-ink-secondary)]">
            · {participantMovesCount} moves logged
          </span>
          <span className="inline-flex items-center gap-1 text-[11px] text-[var(--sq-ink-muted)]">
            {queueStats.pendingCount > 0 || syncStatus === 'offline' ? (
              <>
                <CloudOff className="h-3 w-3 text-[var(--sq-accent-gold)]" aria-hidden="true" />
                <span>{queueStats.pendingCount} offline queued</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="h-3 w-3 text-[var(--sq-accent-emerald)]" aria-hidden="true" />
                <span>Saved</span>
              </>
            )}
          </span>
        </div>

        <Link
          href="/study"
          className="inline-flex min-h-[34px] items-center gap-1 rounded-full bg-[var(--sq-accent-emerald)] px-3 py-1 text-[11px] font-bold text-white shadow-2xs transition-opacity hover:opacity-90"
        >
          <span>Continue Study Flow (Post-Test & Survey)</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </div>
  )
}
