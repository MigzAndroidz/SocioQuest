'use client'

import { create } from 'zustand'
import {
  loadSoundMuted,
  saveSoundMuted,
  unlockAudioContext,
} from '../utils/soundEffects'

interface SoundStore {
  muted: boolean
  hydrated: boolean
  hydrateSound: () => void
  toggleMuted: () => void
}

export const useSoundStore = create<SoundStore>((set, get) => ({
  muted: false,
  hydrated: false,

  hydrateSound: () => {
    if (get().hydrated) return
    set({
      muted: loadSoundMuted(),
      hydrated: true,
    })
  },

  toggleMuted: () => {
    const nextMuted = !get().muted
    saveSoundMuted(nextMuted)
    set({ muted: nextMuted, hydrated: true })
    if (!nextMuted) {
      unlockAudioContext()
    }
  },
}))
