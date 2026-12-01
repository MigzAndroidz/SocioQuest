'use client'

import dynamic from 'next/dynamic'
import { WideLogo } from '../../ui/components/BrandLogo'

const MultiplayerBoard = dynamic(
  () =>
    import('../../ui/screens/MultiplayerBoard').then(
      (mod) => mod.MultiplayerBoard
    ),
  {
    loading: () => (
      <div className="sq-parchment-canvas flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-xs font-semibold text-[var(--sq-ink-muted)]">
        <WideLogo className="max-h-[140px] max-w-[280px]" />
        Loading Multiplayer Race Lobby…
      </div>
    ),
  }
)

export default function MultiplayerPage() {
  return <MultiplayerBoard />
}
