'use client'

const SOUND_MUTED_KEY = 'socioquest_sound_muted_v1'

let sharedAudioCtx: AudioContext | null = null

function getAudioContextClass(): typeof AudioContext | null {
  if (typeof window === 'undefined') return null
  const win = window as unknown as {
    AudioContext?: typeof AudioContext
    webkitAudioContext?: typeof AudioContext
  }
  return win.AudioContext ?? win.webkitAudioContext ?? null
}

function getOrCreateAudioContext(): AudioContext | null {
  const Ctor = getAudioContextClass()
  if (!Ctor) return null
  if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
    try {
      sharedAudioCtx = new Ctor()
    } catch {
      return null
    }
  }
  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume().catch(() => {
      // Ignore resume blocked before user gesture
    })
  }
  return sharedAudioCtx
}

export function loadSoundMuted(): boolean {
  if (typeof window === 'undefined') return false
  try {
    return window.localStorage.getItem(SOUND_MUTED_KEY) === '1'
  } catch {
    return false
  }
}

export function saveSoundMuted(muted: boolean): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(SOUND_MUTED_KEY, muted ? '1' : '0')
  } catch {
    // Ignore storage quota errors
  }
}

export function unlockAudioContext(): void {
  if (loadSoundMuted()) return
  getOrCreateAudioContext()
}

/**
 * Soft filtered-noise paper slide cue when staging a new mystery card.
 */
export function playPaperSlide(): void {
  if (loadSoundMuted()) return
  const ctx = getOrCreateAudioContext()
  if (!ctx) return

  try {
    const duration = 0.14
    const sampleCount = Math.floor(ctx.sampleRate * duration)
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate)
    const channel = buffer.getChannelData(0)
    for (let i = 0; i < sampleCount; i += 1) {
      const env = Math.sin((i / sampleCount) * Math.PI)
      channel[i] = (Math.random() * 2 - 1) * env * 0.28
    }

    const noise = ctx.createBufferSource()
    noise.buffer = buffer

    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(1400, ctx.currentTime)
    filter.frequency.exponentialRampToValueAtTime(2400, ctx.currentTime + duration)
    filter.Q.value = 1.6

    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.08, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration)

    noise.connect(filter)
    filter.connect(gain)
    gain.connect(ctx.destination)
    noise.start()
  } catch {
    // Ignore Web Audio failures
  }
}

/**
 * Warm tabletop wooden tap when placing a card onto the timeline.
 */
export function playWoodTap(): void {
  if (loadSoundMuted()) return
  const ctx = getOrCreateAudioContext()
  if (!ctx) return

  try {
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()

    osc.type = 'triangle'
    osc.frequency.setValueAtTime(240, now)
    osc.frequency.exponentialRampToValueAtTime(115, now + 0.065)

    gain.gain.setValueAtTime(0.16, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075)

    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.08)
  } catch {
    // Ignore Web Audio failures
  }
}

/**
 * Gentle ascending chime on correct placement (pitch lifts slightly with streak).
 */
export function playSuccessChime(streak: number = 1): void {
  if (loadSoundMuted()) return
  const ctx = getOrCreateAudioContext()
  if (!ctx) return

  try {
    const now = ctx.currentTime
    const semitoneBoost = Math.min(4, Math.max(0, streak - 1))
    const baseHz = 523.25 * Math.pow(2, semitoneBoost / 12) // C5 ascending
    const notes = [baseHz, baseHz * 1.25] // Major third interval

    notes.forEach((freq, idx) => {
      const start = now + idx * 0.075
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()

      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, start)

      gain.gain.setValueAtTime(0.001, start)
      gain.gain.linearRampToValueAtTime(0.11, start + 0.015)
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.24)

      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(start)
      osc.stop(start + 0.26)
    })
  } catch {
    // Ignore Web Audio failures
  }
}

/**
 * Low muted thud on incorrect placement.
 */
export function playWrongThud(): void {
  if (loadSoundMuted()) return
  const ctx = getOrCreateAudioContext()
  if (!ctx) return

  try {
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()

    osc.type = 'sine'
    osc.frequency.setValueAtTime(155, now)
    osc.frequency.exponentialRampToValueAtTime(72, now + 0.18)

    gain.gain.setValueAtTime(0.18, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.21)

    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.22)
  } catch {
    // Ignore Web Audio failures
  }
}
