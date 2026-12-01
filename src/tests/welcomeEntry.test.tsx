import fs from 'node:fs'
import path from 'node:path'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('next/navigation', () => ({
  usePathname: () => '/',
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}))
import { readGuestChoice, rememberGuestChoice } from '../state/entryChoice'
import { useAuthStore } from '../state/authStore'
import { WelcomeChoice } from '../ui/components/WelcomeGate'

describe('Welcome entry and hidden sync status', () => {
  beforeEach(() => {
    const memory = new Map<string, string>()
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => memory.get(key) ?? null,
      setItem: (key: string, value: string) => {
        memory.set(key, value)
      },
    })
  })

  it('remembers a guest choice and skips a fresh browser', () => {
    expect(readGuestChoice()).toBe(false)
    rememberGuestChoice()
    expect(readGuestChoice()).toBe(true)
  })

  it('offers guest, log in, and create account when accounts are available', () => {
    const html = renderToStaticMarkup(
      React.createElement(WelcomeChoice, {
        cloudConfigured: true,
        onGuest: () => {},
        onLogin: () => {},
        onSignUp: () => {},
      })
    )
    expect(html).toContain('Play as Guest')
    expect(html).toContain('Log In')
    expect(html).toContain('Create Account')
    expect(html).toContain('min-h-[52px]')
    expect(html).toContain('min-h-[44px]')
    expect(html).toContain('Choose how to play')
    expect(html).not.toContain('Supabase')
  })

  it('offers only guest play when cloud accounts are not configured', () => {
    const html = renderToStaticMarkup(
      React.createElement(WelcomeChoice, {
        cloudConfigured: false,
        onGuest: () => {},
        onLogin: () => {},
        onSignUp: () => {},
      })
    )
    expect(html).toContain('Play as Guest')
    expect(html).toContain('Sign-in is not available')
    expect(html).not.toContain('Log In')
    expect(html).not.toContain('Create Account')
    expect(html).not.toContain('Supabase')
  })

  it('opens the sign-in or sign-up tab from the requested intent', () => {
    useAuthStore.setState({ authModalOpen: false, authIntent: 'signin' })
    useAuthStore.getState().openAuthModal('signup')
    expect(useAuthStore.getState().authModalOpen).toBe(true)
    expect(useAuthStore.getState().authIntent).toBe('signup')

    useAuthStore.getState().openAuthModal()
    expect(useAuthStore.getState().authIntent).toBe('signin')
  })

  it('hides backend sync status from player-facing headers', () => {
    const leaderboard = fs.readFileSync(
      path.resolve(process.cwd(), 'src/ui/components/LeaderboardModal.tsx'),
      'utf8'
    )
    const auth = fs.readFileSync(
      path.resolve(process.cwd(), 'src/ui/components/AuthModal.tsx'),
      'utf8'
    )
    const multiplayer = fs.readFileSync(
      path.resolve(process.cwd(), 'src/ui/screens/MultiplayerBoard.tsx'),
      'utf8'
    )
    expect(leaderboard).toContain('SocioQuest Leaderboard')
    expect(leaderboard).not.toContain('Supabase Sync')
    expect(leaderboard).not.toContain('Offline Local')
    expect(auth).not.toContain('Supabase Cloud')
    expect(auth).not.toContain('Offline Mode')
    expect(multiplayer).not.toContain('Supabase Realtime')
  })
})
