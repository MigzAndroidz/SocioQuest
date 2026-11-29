'use client'

import React, { useEffect } from 'react'
import { Volume2, VolumeX } from 'lucide-react'
import { useSoundStore } from '../../state/soundStore'

export const SoundToggleButton: React.FC = () => {
  const { muted, hydrateSound, toggleMuted } = useSoundStore()

  useEffect(() => {
    hydrateSound()
  }, [hydrateSound])

  return (
    <button
      type="button"
      onClick={toggleMuted}
      aria-pressed={!muted}
      aria-label={muted ? 'Unmute tabletop sound effects' : 'Mute tabletop sound effects'}
      title={muted ? 'Unmute Sound Effects' : 'Mute Sound Effects'}
      className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[var(--sq-border-subtle)] bg-[var(--sq-bg-surface)] text-[var(--sq-ink-secondary)] shadow-2xs transition-colors hover:border-[var(--sq-accent-gold)] hover:text-[var(--sq-ink-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sq-accent-gold)]"
    >
      {muted ? (
        <VolumeX className="h-4 w-4 text-[var(--sq-ink-muted)]" aria-hidden="true" />
      ) : (
        <Volume2 className="h-4 w-4 text-[var(--sq-accent-gold)]" aria-hidden="true" />
      )}
    </button>
  )
}
