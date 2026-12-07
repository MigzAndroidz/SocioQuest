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
    expect(html).toContain('>Socio<')
    expect(html).toContain('>Quest<')
    expect(html).toContain('Philippine History Timeline Duel')
    expect(html).toContain('sq-page-x')
    expect(html).toContain('pt-[var(--sq-safe-top)]')
    expect(html).toContain('pb-[var(--sq-safe-bottom)]')
    expect(html).toContain('aria-hidden="true"')
    expect(html.toLowerCase()).toContain('fetchpriority="high"')
    expect(html).toContain('type="image/avif"')
    expect(html).toContain('type="image/webp"')
    expect(html).toContain('/assets/branding/cover/welcome-640.avif 640w')
    expect(html).toContain('/assets/branding/cover/welcome-1920.webp 1920w')
    expect(html).not.toContain('socioquest-logo-master.jpg')
    const coverCss = fs.readFileSync(
      path.resolve(process.cwd(), 'src/ui/styles/base.css'),
      'utf8'
    )
    expect(coverCss).toContain('object-position: 44% center')
    expect(html).not.toContain('Supabase')

    const root = process.cwd()
    for (const width of [640, 960, 1280, 1920]) {
      for (const ext of ['avif', 'webp']) {
        const relative = `public/assets/branding/cover/welcome-${width}.${ext}`
        const file = path.resolve(root, relative)
        expect(fs.existsSync(file), relative).toBe(true)
        expect(fs.statSync(file).size, relative).toBeLessThan(200_000)
      }
    }
    const og = fs.readFileSync(path.resolve(root, 'public/og-image.png'))
    expect(og.readUInt32BE(16)).toBe(1200)
    expect(og.readUInt32BE(20)).toBe(630)
  })

  it('versions the service worker and claims clients so a deploy cannot keep the old shell', () => {
    const worker = fs.readFileSync(path.resolve(process.cwd(), 'public/sw.js'), 'utf8')
    expect(worker).toContain("const CACHE_NAME = 'socioquest-shell-v4'")
    expect(worker).toContain('self.skipWaiting()')
    expect(worker).toContain('self.clients.claim()')
    expect(worker).toContain("url.pathname === '/sw.js'")
    expect(worker).not.toContain('socioquest-shell-v3')

    const shell = fs.readFileSync(
      path.resolve(process.cwd(), 'src/ui/components/AppShellProviders.tsx'),
      'utf8'
    )
    expect(shell).toContain("addEventListener('controllerchange'")
    expect(shell).toContain('window.location.reload()')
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
