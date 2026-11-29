import { beforeEach, describe, expect, it } from 'vitest'
import { useSoundStore } from '../state/soundStore'
import {
  loadSoundMuted,
  playPaperSlide,
  playSuccessChime,
  playWoodTap,
  playWrongThud,
  saveSoundMuted,
  unlockAudioContext,
} from '../utils/soundEffects'

describe('Phase 7 — Web Audio Sound Effects & Mute Store', () => {
  beforeEach(() => {
    useSoundStore.setState({ muted: false, hydrated: false })
  })

  it('safely executes sound synthesis helpers without throwing when AudioContext is unavailable', () => {
    expect(() => unlockAudioContext()).not.toThrow()
    expect(() => playPaperSlide()).not.toThrow()
    expect(() => playWoodTap()).not.toThrow()
    expect(() => playSuccessChime(3)).not.toThrow()
    expect(() => playWrongThud()).not.toThrow()
  })

  it('persists mute state cleanly in store and localStorage fallback', () => {
    saveSoundMuted(false)
    expect(loadSoundMuted()).toBe(false)

    useSoundStore.getState().hydrateSound()
    expect(useSoundStore.getState().muted).toBe(false)

    useSoundStore.getState().toggleMuted()
    expect(useSoundStore.getState().muted).toBe(true)

    useSoundStore.getState().toggleMuted()
    expect(useSoundStore.getState().muted).toBe(false)
  })
})
