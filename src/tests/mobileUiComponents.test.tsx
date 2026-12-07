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

import { createGame } from '../engine'
import { isGoogleOAuthEnabled } from '../lib/supabaseAuth'
import { useAuthStore } from '../state/authStore'
import { useGameStore } from '../state/gameStore'
import { useMultiplayerStore } from '../state/multiplayerStore'
import { useVersusAiStore } from '../state/versusAiStore'
import type { HistoricalCard } from '../engine'
import { AuthModal } from '../ui/components/AuthModal'
import { BrandLogo, HeroBrandLogo } from '../ui/components/BrandLogo'
import {
  DraggableMysteryCard,
  PlacedTimelineCard,
} from '../ui/components/Card'
import { formatCardStatusBadge } from '../ui/components/cardBadgeHelpers'
import { Hand } from '../ui/components/Hand'
import { HeaderUtilityMenu } from '../ui/components/HeaderUtilityMenu'
import { MysteryStage } from '../ui/components/MysteryStage'
import {
  CorrectFeedbackToast,
  HistoricalNotePanel,
} from '../ui/components/RevealPanel'
import { SharedMysteryCard } from '../ui/components/SharedMysteryCard'
import { Slot } from '../ui/components/Slot'
import { MainMenu } from '../ui/screens/MainMenu'
import { MultiplayerBoard } from '../ui/screens/MultiplayerBoard'
import { ChapterDropdownMenu, SoloBoard } from '../ui/screens/SoloBoard'
import { VsAiBoard } from '../ui/screens/VsAiBoard'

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
    expect(htmlDisabled).toContain('sq-cover-panel')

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

const SAMPLE_UPRISING_CARD: HistoricalCard = {
  id: 'ch1-02',
  chapter: 1,
  title: 'The Cavite Arsenal Mutiny',
  blurb: 'Soldiers and arsenal workers rose up in Cavite.',
  category: 'Uprising & Conflict',
  isoDate: '1872-01-20',
  sortKey: 18720120,
  year: 1872,
  displayDate: 'January 20, 1872',
  explanation: 'Sparked harsh reprisals that implicated Gomburza.',
  verified: true,
  difficulty: 1,
}

const SAMPLE_POLICY_CARD: HistoricalCard = {
  ...SAMPLE_UPRISING_CARD,
  id: 'ch1-01',
  title: 'Liberal Governor-General Reforms',
  category: 'Colonial Policy',
  isoDate: '1869-06-23',
  sortKey: 18690623,
  year: 1869,
  displayDate: 'June 23, 1869',
}

describe('Task 2 — Timeline card sizing, non-truncating badges & touch select-none', () => {
  it('formats concise non-truncating category + status badges', () => {
    expect(formatCardStatusBadge('Uprising & Conflict', false, true)).toBe(
      'Uprising · OK'
    )
    expect(formatCardStatusBadge('Colonial Policy', false, false)).toBe(
      'Policy · MISS'
    )
    expect(formatCardStatusBadge('Propaganda & Literature', false, true)).toBe(
      'Literature · OK'
    )
    expect(formatCardStatusBadge('Katipunan & Republic', true, true)).toBe(
      'Katipunan · SEED'
    )
  })

  it('widens placed timeline cards to min-w-[168px], removes category truncation, and applies select-none sq-no-callout', () => {
    const htmlOk = renderToStaticMarkup(
      React.createElement(PlacedTimelineCard, {
        entry: {
          card: SAMPLE_UPRISING_CARD,
          isSeed: false,
          placedByPlayerId: 'player-1',
          wasCorrect: true,
          placedOrder: 1,
        },
      })
    )
    expect(htmlOk).toContain('min-w-[168px]')
    expect(htmlOk).toContain('select-none')
    expect(htmlOk).toContain('sq-no-callout')
    expect(htmlOk).toContain('sq-placed-correct')
    expect(htmlOk).toContain('sq-placed-face')
    expect(htmlOk).toContain('sq-placed-sheen')
    expect(htmlOk).toContain('data-result="correct"')
    expect(htmlOk).toContain('Uprising · OK')
    expect(htmlOk).not.toContain('truncate')
    expect(htmlOk).not.toContain('sq-placed-fresh')

    const htmlMissCompact = renderToStaticMarkup(
      React.createElement(PlacedTimelineCard, {
        entry: {
          card: SAMPLE_POLICY_CARD,
          isSeed: false,
          placedByPlayerId: 'player-1',
          wasCorrect: false,
          placedOrder: 2,
        },
        isCompacted: true,
        ownerLabel: 'Alexandria',
      })
    )
    expect(htmlMissCompact).toContain('min-w-[168px]')
    expect(htmlMissCompact).toContain('sq-placed-wrong')
    expect(htmlMissCompact).toContain('data-result="wrong"')
    expect(htmlMissCompact).toContain('Policy · MISS')
    expect(htmlMissCompact).toContain('max-w-[44px] truncate')
    expect(htmlMissCompact).not.toContain('-1 ♥')

    const htmlFresh = renderToStaticMarkup(
      React.createElement(PlacedTimelineCard, {
        entry: {
          card: SAMPLE_POLICY_CARD,
          isSeed: false,
          placedByPlayerId: 'player-1',
          wasCorrect: false,
          placedOrder: 2,
        },
        isNewlyPlaced: true,
        missedToastText: '+1 card',
      })
    )
    expect(htmlFresh).toContain('sq-placed-fresh')
    expect(htmlFresh).toContain('sq-placed-wrong')
    expect(htmlFresh).toContain('+1 card')
    expect(htmlFresh).not.toContain('♥')
  })

  it('applies select-none and sq-no-callout to mystery cards, placement slots, and hand cards', () => {
    const mysteryHtml = renderToStaticMarkup(
      React.createElement(DraggableMysteryCard, { card: SAMPLE_UPRISING_CARD })
    )
    expect(mysteryHtml).toContain('select-none')
    expect(mysteryHtml).toContain('sq-no-callout')
    expect(mysteryHtml).toContain('sq-drag-handle')
    expect(mysteryHtml).toContain('sq-scroll-y')
    expect(mysteryHtml).toContain('sq-mystery-face')
    expect(mysteryHtml).not.toContain('touch-action:none')
    expect(mysteryHtml).not.toContain('touch-action: none')
    expect(mysteryHtml).not.toContain('Tap < Earlier')
    expect(mysteryHtml).not.toContain('Drag to a slot')

    const keyboardHtml = renderToStaticMarkup(
      React.createElement(DraggableMysteryCard, {
        card: SAMPLE_UPRISING_CARD,
        onToggleKeyboardPicker: () => {},
      })
    )
    expect(keyboardHtml).toContain('sr-only')
    expect(keyboardHtml).toContain('Keyboard Place')
    expect(keyboardHtml).toContain('Place with the keyboard')
    expect(keyboardHtml).not.toContain('Tap < Earlier')

    const sharedHtml = renderToStaticMarkup(
      React.createElement(SharedMysteryCard, { card: SAMPLE_UPRISING_CARD })
    )
    expect(sharedHtml).toContain('select-none')
    expect(sharedHtml).toContain('sq-no-callout')
    expect(sharedHtml).toContain('sq-mystery-face')
    expect(sharedHtml).not.toContain('Place this event on the timeline')
    expect(sharedHtml).not.toContain('Tap < Earlier')

    const slotBetweenHtml = renderToStaticMarkup(
      React.createElement(Slot, {
        slotIndex: 1,
        variant: 'between',
        label: 'Between cards',
        onSelect: () => {},
      })
    )
    expect(slotBetweenHtml).toContain('select-none')
    expect(slotBetweenHtml).toContain('sq-no-callout')
    expect(slotBetweenHtml).toContain('h-12 w-12')
    expect(slotBetweenHtml).not.toContain('scale-110')
    expect(slotBetweenHtml).not.toContain('hover:scale')

    const slotEarlierHtml = renderToStaticMarkup(
      React.createElement(Slot, {
        slotIndex: 0,
        variant: 'earlier',
        label: 'Earlier',
        onSelect: () => {},
      })
    )
    expect(slotEarlierHtml).toContain('select-none')
    expect(slotEarlierHtml).toContain('sq-no-callout')

    const handHtml = renderToStaticMarkup(
      React.createElement(Hand, {
        cards: [SAMPLE_UPRISING_CARD],
        selectedCardId: SAMPLE_UPRISING_CARD.id,
        onSelectCard: () => {},
      })
    )
    expect(handHtml).toContain('select-none')
    expect(handHtml).toContain('sq-no-callout')
  })
})

describe('Task 3 — Compact round feedback & safe-area Continue button', () => {
  it('compacts HistoricalNotePanel and anchors Continue above env(safe-area-inset-bottom)', () => {
    const html = renderToStaticMarkup(
      React.createElement(HistoricalNotePanel, {
        card: SAMPLE_UPRISING_CARD,
        isRoundEnding: false,
        onContinue: () => {},
      })
    )
    expect(html).toContain('p-3.5')
    expect(html).toContain('sticky')
    expect(html).toContain('env(safe-area-inset-bottom)')
    expect(html).toContain('Continue')
    expect(html).toContain('w-full sm:w-auto')
    expect(html).toContain('sq-feedback-wrong')
    expect(html).toContain('sq-placed-sheen')
    expect(html).toContain('Wrong (−1 ♥) · Placed in Order')
    expect(html).toContain('data-result="wrong"')

    const cardPenalty = renderToStaticMarkup(
      React.createElement(HistoricalNotePanel, {
        card: SAMPLE_UPRISING_CARD,
        isRoundEnding: false,
        onContinue: () => {},
        penaltyLabel: '+1 card',
      })
    )
    expect(cardPenalty).toContain('Wrong (+1 card) · Placed in Order')
    expect(cardPenalty).not.toContain('♥')
  })

  it('compacts CorrectFeedbackToast and standardizes MysteryStage safe-area padding', () => {
    const toastHtml = renderToStaticMarkup(
      React.createElement(CorrectFeedbackToast, {
        card: SAMPLE_UPRISING_CARD,
        onDismiss: () => {},
      })
    )
    expect(toastHtml).toContain('py-1.5')
    expect(toastHtml).toContain('Correct (+1)')
    expect(toastHtml).toContain('sq-feedback-correct')
    expect(toastHtml).toContain('data-result="correct"')

    const stageHtml = renderToStaticMarkup(
      React.createElement(MysteryStage, {
        uiMode: 'daily',
        chapter: 1,
        dateKey: '2026-12-01',
        activeCard: SAMPLE_UPRISING_CARD,
        correctToastCard: null,
        pendingNote: null,
        roundFinished: false,
        keyboardActive: false,
        onToggleKeyboardPicker: () => {},
        onDismissCorrectToast: () => {},
        onDismissPendingNote: () => {},
        onOpenResults: () => {},
        onReplayChapter: () => {},
      })
    )
    expect(stageHtml).toContain('sq-page-x')
    expect(stageHtml).toContain('pt-4')
    expect(stageHtml).toContain('pb-[calc(1.5rem+env(safe-area-inset-bottom))]')
  })
})

describe('Task 4 — Official SocioQuest logo & MainMenu spacing/subtitles', () => {
  it('renders the wide master logo on the hero and the square mark in the header', () => {
    const heroHtml = renderToStaticMarkup(React.createElement(HeroBrandLogo))
    expect(heroHtml).toContain('/assets/branding/socioquest-logo-master.jpg')
    expect(heroHtml).toContain('alt="SocioQuest"')
    expect(heroHtml).toContain('PHILIPPINE HISTORY TIMELINE DUEL')

    const headerLogoHtml = renderToStaticMarkup(React.createElement(BrandLogo))
    expect(headerLogoHtml).toContain('/icons/icon-192.png')
    expect(headerLogoHtml).toContain('SOCIO')
    expect(headerLogoHtml).toContain('QUEST')

    const root = process.cwd()
    for (const relative of [
      'public/assets/branding/socioquest-logo-master.jpg',
      'public/favicon.ico',
      'public/icons/favicon-32x32.png',
      'public/icons/icon-192.png',
      'public/icons/icon-512.png',
      'public/icons/icon-maskable-512.png',
      'public/apple-touch-icon.png',
      'public/og-image.png',
      'src/app/favicon.ico',
      'android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png',
      'android/app/src/main/res/mipmap-xxxhdpi/ic_launcher_round.png',
      'android/app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml',
    ]) {
      expect(fs.existsSync(path.resolve(root, relative)), relative).toBe(true)
    }

    const manifest = fs.readFileSync(path.resolve(root, 'src/app/manifest.ts'), 'utf8')
    expect(manifest).toContain('/icons/icon-192.png')
    expect(manifest).toContain('/icons/icon-maskable-512.png')
    expect(manifest).not.toContain('archival-seal.svg')
    expect(fs.existsSync(path.resolve(root, 'public/assets/branding/archival-seal.svg'))).toBe(false)
    expect(fs.existsSync(path.resolve(root, 'public/images/socioquest-logo.png'))).toBe(false)
  })

  it('uses standardized mobile padding, p-4 menu cards, the official hero logo, and unclipped chapter subtitles on MainMenu', () => {
    const html = renderToStaticMarkup(React.createElement(MainMenu))
    expect(html).not.toContain('/images/socioquest-logo.png')
    expect(html).not.toContain('/assets/branding/socioquest-logo-master.jpg')
    expect(html).toContain('/assets/branding/cover/welcome-1920.avif')
    expect(html).toContain('>Socio<')
    expect(html).toContain('>Quest<')
    expect(html).toContain('Philippine History Timeline Duel')
    expect(html).toContain('sq-page-x pt-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))]')
    expect(html).toContain('p-4')
    expect(html).toContain(
      'Liberal Reforms, Arsenal Uprising, and Bagumbayan Martyrdom'
    )
  })
})

describe('Task 5 — Gameplay 2-row header, Chapters dropdown width & Vs AI compression', () => {
  it('consolidates SoloBoard header into 2 rows with Sign In next to Home/Menu and constrains Chapters dropdown width', () => {
    const soloGame = createGame({ mode: 'solo-chapter', chapter: 1, seed: 'solo-ui' })
    useGameStore.setState({
      initialized: true,
      uiMode: 'chapter',
      chapter: 1,
      game: soloGame,
      pendingNote: null,
      correctToastCard: null,
      inspectedCard: null,
      roundFinished: false,
    })

    const html = renderToStaticMarkup(React.createElement(SoloBoard))
    expect(html).toContain('data-testid="gameplay-header-row-1"')
    expect(html).toContain('data-testid="gameplay-header-row-2"')

    const row1Start = html.indexOf('data-testid="gameplay-header-row-1"')
    const row2Start = html.indexOf('data-testid="gameplay-header-row-2"')
    const row1Html = html.slice(row1Start, row2Start)
    expect(row1Html).toContain('Home / Menu')
    expect(row1Html).toContain('Sign In')

    const dropdownHtml = renderToStaticMarkup(
      React.createElement(ChapterDropdownMenu, {
        uiMode: 'chapter',
        chapter: 1,
        onSelectChapter: () => {},
      })
    )
    expect(dropdownHtml).toContain('w-[calc(100vw-2rem)]')
    expect(dropdownHtml).toContain('max-w-sm')
    expect(dropdownHtml).toContain('left-1/2 -translate-x-1/2')

    expect(row1Html).toContain('sm:hidden">Home</span>')
    expect(html).not.toContain('lg:flex-row')
  })

  it('renders HeaderUtilityMenu with mobile popover trigger and desktop inline actions', () => {
    const utilHtml = renderToStaticMarkup(
      React.createElement(HeaderUtilityMenu, {
        theme: 'light',
        onToggleTheme: () => {},
        onOpenLeaderboard: () => {},
        onOpenHowToPlay: () => {},
      })
    )
    expect(utilHtml).toContain('aria-label="More options"')
    expect(utilHtml).toContain('aria-label="Open Leaderboard"')
    expect(utilHtml).toContain('aria-label="How to Play"')
  })

  it('places VsAiBoard scorecards side-by-side (grid-cols-2 gap-2), collapses selectors once match starts, and standardizes padding', () => {
    const initialVsAi = createGame({
      mode: 'versus-ai',
      chapter: 1,
      aiSkill: 'medium',
      seed: 'vsai-pre',
      nowMs: 1000,
    })
    useVersusAiStore.setState({
      initialized: true,
      aiSkill: 'medium',
      chapterFilter: 1,
      game: initialVsAi,
      selectedCardId: initialVsAi.players[0]?.hand[0]?.id ?? null,
      aiThinking: false,
      lastFeedback: null,
    })

    const preMoveHtml = renderToStaticMarkup(React.createElement(VsAiBoard))
    expect(preMoveHtml).toContain('data-testid="gameplay-header-row-1"')
    expect(preMoveHtml).toContain('data-testid="gameplay-header-row-2"')
    expect(preMoveHtml).toContain('grid-cols-2 gap-2')
    expect(preMoveHtml).toContain('aria-label="AI Difficulty"')
    expect(preMoveHtml).toContain('sq-page-x pt-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))]')

    // After first move starts the match
    useVersusAiStore.setState({
      game: {
        ...initialVsAi,
        turnNumber: 2,
        timeline: [
          ...initialVsAi.timeline,
          {
            card: SAMPLE_UPRISING_CARD,
            isSeed: false,
            wasCorrect: true,
            placedByPlayerId: 'player-1',
            placedOrder: 1,
          },
        ],
      },
    })

    const startedHtml = renderToStaticMarkup(React.createElement(VsAiBoard))
    expect(startedHtml).toContain('data-testid="vsai-config-summary"')
    const summaryStart = startedHtml.indexOf('data-testid="vsai-config-summary"')
    const summaryHtml = startedHtml.slice(summaryStart, summaryStart + 1200)
    expect(summaryHtml).toContain('min-h-[44px]')
    expect(startedHtml).not.toContain('aria-label="AI Difficulty"')
  })

  it('labels a heart loss on Solo and a drawn card on Vs AI', () => {
    const soloGame = createGame({ mode: 'solo-chapter', chapter: 1, seed: 'penalty-label' })
    useGameStore.setState({
      initialized: true,
      uiMode: 'chapter',
      chapter: 1,
      game: {
        ...soloGame,
        timeline: [
          ...soloGame.timeline,
          {
            card: SAMPLE_POLICY_CARD,
            isSeed: false,
            wasCorrect: false,
            placedByPlayerId: 'player-1',
            placedOrder: 1,
          },
        ],
      },
      pendingNote: { card: SAMPLE_POLICY_CARD, isRoundEnding: false },
      correctToastCard: null,
    })
    const soloHtml = renderToStaticMarkup(React.createElement(SoloBoard))
    expect(soloHtml).toContain('sq-placed-wrong')
    expect(soloHtml).toContain('sq-feedback-wrong')
    expect(soloHtml).toContain('-1 ♥')
    expect(soloHtml).toContain('Wrong (−1 ♥) · Placed in Order')

    const vsGame = createGame({
      mode: 'versus-ai',
      chapter: 1,
      aiSkill: 'medium',
      seed: 'penalty-vs',
      nowMs: 1000,
    })
    useVersusAiStore.setState({
      initialized: true,
      aiSkill: 'medium',
      chapterFilter: 1,
      aiThinking: false,
      inspectedCard: null,
      newlyPlacedCardId: SAMPLE_POLICY_CARD.id,
      lastFeedback: {
        moveNumber: 1,
        playerId: 'player-1',
        playerName: 'You',
        card: SAMPLE_POLICY_CARD,
        isCorrect: false,
        drewPenalty: true,
        responseTimeMs: 900,
      },
      game: {
        ...vsGame,
        turnNumber: 2,
        timeline: [
          ...vsGame.timeline,
          {
            card: SAMPLE_POLICY_CARD,
            isSeed: false,
            wasCorrect: false,
            placedByPlayerId: 'player-1',
            placedOrder: 1,
          },
        ],
      },
    })
    const vsHtml = renderToStaticMarkup(React.createElement(VsAiBoard))
    expect(vsHtml).toContain('sq-placed-wrong')
    expect(vsHtml).toContain('sq-feedback-wrong')
    expect(vsHtml).toContain('+1 card')
    expect(vsHtml).toContain('missed (+1 penalty card)')
    expect(vsHtml).not.toContain('♥')
  })

  it('consolidates MultiplayerBoard header into 2 rows with standardized mobile padding', () => {
    useMultiplayerStore.setState({
      phase: 'lobby',
      roomCode: null,
      game: null,
    })
    const html = renderToStaticMarkup(React.createElement(MultiplayerBoard))
    expect(html).toContain('data-testid="gameplay-header-row-1"')
    expect(html).toContain('data-testid="gameplay-header-row-2"')
    expect(html).toContain('sq-page-x pt-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))]')
  })
})
