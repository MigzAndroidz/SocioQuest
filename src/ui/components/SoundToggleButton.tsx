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
      className="sq-header-btn sq-header-icon cursor-pointer text-[var(--sq-ink-secondary)]"
    >
      {muted ? (
        <VolumeX className="h-4 w-4 text-[var(--sq-ink-muted)]" aria-hidden="true" />
      ) : (
        <Volume2 className="h-4 w-4 text-[var(--sq-accent-gold)]" aria-hidden="true" />
      )}
    </button>
  )
}
