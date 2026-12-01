import fs from 'node:fs'
import path from 'node:path'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
  }),
}))

vi.mock('next/link', () => ({
  default: ({
    href,
    children,
    ...rest
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) =>
    React.createElement('a', { href, ...rest }, children),
}))

vi.mock('next/dynamic', () => ({
  default: () => () => null,
}))

vi.mock('framer-motion', () => {
  const passthrough =
    (tag: string) =>
    ({
      children,
      layout: _layout,
      initial: _initial,
      animate: _animate,
      exit: _exit,
      transition: _transition,
      ...rest
    }: Record<string, unknown> & { children?: React.ReactNode }) =>
      React.createElement(tag, rest, children)

  return {
    AnimatePresence: ({ children }: { children?: React.ReactNode }) =>
      React.createElement(React.Fragment, null, children),
    motion: {
      div: passthrough('div'),
      span: passthrough('span'),
    },
    useReducedMotion: () => true,
  }
})

vi.mock('zustand', async (importOriginal) => {
  const actual = await importOriginal<typeof import('zustand')>()
  return {
    ...actual,
    create: ((stateCreator: unknown) => {
      const store = (actual.create as (fn: unknown) => {
        (): unknown
        (sel: (s: unknown) => unknown): unknown
        getState: () => unknown
        setState: (...args: unknown[]) => void
        subscribe: (...args: unknown[]) => () => void
        getInitialState: () => unknown
      })(stateCreator)
      const useHook = (selector?: (s: unknown) => unknown) => {
        const state = store.getState()
        return selector ? selector(state) : state
      }
      return Object.assign(useHook, store, {
        getInitialState: () => store.getState(),
      })
    }) as typeof actual.create,
  }
})

import { isGoogleOAuthEnabled } from '../lib/supabaseAuth'
import { useAuthStore } from '../state/authStore'
import { AuthModal } from '../ui/components/AuthModal'

describe('Task 1 — Google OAuth gate & touch callout suppression', () => {
  const origEnv = process.env.NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH

  beforeEach(() => {
    delete process.env.NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH
    vi.spyOn(useAuthStore, 'getInitialState').mockImplementation(() =>
      useAuthStore.getState()
    )
    useAuthStore.setState({
      authModalOpen: true,
      cloudConfigured: true,
      loading: false,
      authError: null,
      authNotice: null,
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
    if (origEnv === undefined) {
      delete process.env.NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH
    } else {
      process.env.NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH = origEnv
    }
  })

  it('disables Google OAuth by default and enables it only when explicitly configured', () => {
    expect(isGoogleOAuthEnabled()).toBe(false)
    process.env.NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH = 'true'
    expect(isGoogleOAuthEnabled()).toBe(true)
  })

  it('hides Continue with Google and its divider when Google OAuth is disabled', () => {
    const htmlDisabled = renderToStaticMarkup(React.createElement(AuthModal))
    expect(htmlDisabled).not.toContain('Continue with Google')
    expect(htmlDisabled).not.toContain('or with email')

    process.env.NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH = 'true'
    const htmlEnabled = renderToStaticMarkup(React.createElement(AuthModal))
    expect(htmlEnabled).toContain('Continue with Google')
    expect(htmlEnabled).toContain('or with email')
  })

  it('defines .sq-no-callout with -webkit-touch-callout: none and user-select: none', () => {
    const baseCss = fs.readFileSync(
      path.resolve(process.cwd(), 'src/ui/styles/base.css'),
      'utf8'
    )
    expect(baseCss).toContain('.sq-no-callout')
    expect(baseCss).toContain('-webkit-touch-callout: none')
    expect(baseCss).toContain('user-select: none')
  })
})
